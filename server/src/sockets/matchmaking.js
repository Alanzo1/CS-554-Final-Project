import { redisConnection } from "../cache/redisConnection.js";
import { getRandomProblem } from "../db/problems.js";

// redis keys used by matchmaking
export const QUEUE_KEY = 'mm:queue';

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

const startMatch = async (io, [userA, userB]) => {
    try {
        const problem = await getRandomProblem();
        console.log(`match: ${userA} vs ${userB} on ${problem.slug}`);
    } catch (e) {
        console.error('startMatch failed, requeueing players:', e);
        const client = await redisConnection();
        await client.zAdd(QUEUE_KEY, [
            {score: Date.now(), value: userA},
            {score: Date.now(), value: userB}
        ]);
    }
};

export const registerMatchmaking = (io, socket) => {
    const {userId} = socket.data;

    // client emits a queue:join
    socket.on('queue:join', async (ack) => {
        try {
            const client = await redisConnection();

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