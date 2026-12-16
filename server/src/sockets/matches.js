import { redisConnection } from "../cache/redisConnection.js";
import { updateElo, getUsernames } from "../db/users.js";
import { matchKey, activeKey, roomName } from "./keys.js";

const isMongoId = (id) => /^[0-9a-f]{24}$/i.test(id);

export const getMatch = async (matchId) => {
    const client = await redisConnection();
    const match = await client.hGetAll(matchKey(matchId));
    return Object.keys(match).length > 0 ? match : null;
};

// end match with winnerId as the winner
export const finishMatch = async (isObjectType, matchId, winnerId, reason = 'solved') => {
    const match = await getMatch(matchId);
    if (!match) return { finished: false };

    const { userA, userB } = match;
    if (winnerId !== userA && winnerId !== userB) return { finished: false };
    const loserId = winnerId === userA ? userB : userA;

    // takes care of ties 
    const client = await redisConnection();
    const first = await client.hSetNX(matchKey(matchId), 'winner', winnerId);
    if (!first) return { finished: false };

    // mark match finished and free both players from match
    await client.multi()
        .hSet(matchKey(matchId), { status: 'finished', reason, finishedAt: String(Date.now()) })
        .del([activeKey(userA), activeKey(userB)])
        .exec();

    // dev-login users skipped
    let eloChange = 0;
    if (isMongoId(winnerId) && isMongoId(loserId)) {
        try {
            eloChange = await updateElo(winnerId, loserId);
        } catch (e) {
            console.error('updateElo failed', e.message);
        }
    }

    const names = await getUsernames([winnerId, loserId]);
    const room = roomName(matchId);
    io.to(room).emit('match:over', {
        matchId,
        reason,
        eloChange,
        winner: { id: winnerId, username: names[winnerId] },
        loser: { id: loserId, username: names[loserId] }
    });
    io.in(room).socketsLeave(room);

    console.log(`match ${match.Id} over: ${names[winnerId]} beat ${names[loserId]} (${reason}), +${eloChange})`);
    return { finished: true, eloChange };
}