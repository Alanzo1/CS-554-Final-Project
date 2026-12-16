import { redisConnection } from "../cache/redisConnection.js";
import { getRandomProblem } from "../db/problems.js";
import { getUsernames } from "../db/users.js";

// redis keys used by matchmaking
export const QUEUE_KEY = 'mm:queue';
const MATCH_TTL = 60 * 60; // matches expire after an hour
const matchKey = (matchId) => `match:${matchId}`; // hash with match info
const activeKey = (userId) => `mm:active:${userId}`; // userId -> current matchId
const roomName = (matchId) => `room:${matchId}`; // socket room

// acknowledgment callback if the client passes one
const reply = (ack, data) => {
    if (typeof ack === 'function') ack(data);
};

// clear stuff from previous server run
export const resetQueue = async () => {
    const client = await redisConnection();
    await client.del(QUEUE_KEY);
};

const isQueued = async (client, userId) => (await client.zScore(QUEUE_KEY, userId)) !== null;

const POP_PAIR = `
if redis.call('ZCARD', KEYS[1]) < 2 then
    return {}
end
return redis.call('ZPOPMIN', KEYS[1], 2)
`;

export const tryPair = async () => {
    const client = await redisConnection();
    const res = await client.eval(POP_PAIR, { keys: [QUEUE_KEY] });
    // ZPOPMIN returns [member, score, member, score]
    if (!res || res.length < 4) return null;
    return [res[0], res[2]];
};

const requeue = async (userIds) => {
    if (userIds.length === 0) return;
    const client = await redisConnection();
    await client.zAdd(QUEUE_KEY, userIds.map((id) => ({ score: Date.now(), value: id })));
}

const startMatch = async (io, [userA, userB]) => {
    try {
        const [socketsA, socketsB] = await Promise.all([
            io.in(`user:${userA}`).fetchSockets(),
            io.in(`user:${userB}`).fetchSockets()
        ]);

        if (socketsA.length === 0 || socketsB.length === 0) {
            console.log('pair dropped: a player went offline');
            await requeue([userA, userB].filter((_, i) => [socketsA, socketsB][i]));
            return;
        }

        const problem = await getRandomProblem();
        const names = await getUsernames([userA, userB]);
        const matchId = crypto.randomUUID();
        const startedAt = Date.now();

        // save match and mark both players busy in match
        const client = await redisConnection();
        await client.multi()
            .hSet(matchKey(matchId), {
                playerA: userA,
                playerB: userB,
                problemSlug: problem.slug,
                status: 'active',
                startedAt: String(startedAt)
            })
            .expire(matchKey(matchId), MATCH_TTL)
            .setEx(activeKey(userA), MATCH_TTL, matchId)
            .setEx(activeKey(userB), MATCH_TTL, matchId)
            .exec();

        // every open tab of the players joins the room
        io.in(`user:${userA}`).socketsJoin(roomName(matchId));
        io.in(`user:${userB}`).socketsJoin(roomName(matchId));

        // each player gets the opponents name
        const info = {matchId, problem: {slug: problem.slug, title: problem.title}, startedAt};
        io.to(`user:${userA}`).emit('match:found', {...info, opponent: {id: userB, username: names[userB]}});
        io.to(`user:${userB}`).emit('match:found', {...info, opponent: {id: userA, username: names[userA]}});

        console.log(`match ${matchId}: ${names[userA]} vs ${names[userB]} on ${problem.slug}`);
    } catch (e) {
        console.error('startMatch failed, requeueing players:', e);
        await requeue([userA, userB]);
    }
};

export const registerMatchmaking = (io, socket) => {
    const {userId} = socket.data;

    (async () => {
        try {
            const client = await redisConnection();
            const matchId = await client.get(activeKey(userId));
            if (matchId) socket.join(roomName(matchId));
        } catch (e) {
            console.error('rejoin match room failed:', e);
        }
    })();

    // client emits a queue:join
    socket.on('queue:join', async (ack) => {
        try {
            const client = await redisConnection();

            if (await client.exists(activeKey(userId))) {
                return reply(ack, { ok: false, error: 'Already in a match' });
            }
            if (await isQueued(client, userId)) {
                return reply(ack, {ok: false, error: 'Already in queue'});
            }

            await client.zAdd(QUEUE_KEY, { score: Date.now(), value: userId });
            console.log(`queue:join ${userId} (queue size ${await client.zCard(QUEUE_KEY)})`);
            reply(ack, { ok: true, status: 'queued' });

            const pair = await tryPair();
            if (pair) await startMatch(io, pair);
        } catch (e) {
            console.error('queue:join failed:', e);
            reply(ack, { ok: false, error: 'Could not join queue' });
        }
    });

    // client emits a queue:leave
    socket.on('queue:leave', async (ack) => {
        try {
            const client = await redisConnection();
            await client.zRem(QUEUE_KEY, userId);
            console.log(`queue:leave ${userId}`);
            reply(ack, { ok: true, status: 'idle' });
        } catch (e) {
            console.error('queue:leave failed:', e);
            reply(ack, { ok: false, error: 'Could not leave queue' });
        }
    });

    // user disconnection while in queue
    socket.on('disconnect', async () => {
        try {
            // only drop is last open tab
            const stillConnected = await io.in(`user:${userId}`).fetchSockets();
            if (stillConnected.length === 0) {
                const client = await redisConnection();
                const removed = await client.zRem(QUEUE_KEY, userId);
                if (removed) console.log(`removed ${userId} from queue (disconnected)`);
            }
        } catch (e) {
            console.error('queue cleanup on disconnect failed:', e);
        }
    });
};