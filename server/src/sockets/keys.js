
// source files for redis keys
export const QUEUE_KEY = 'mm:queue';
export const MATCH_TTL = 60 * 60; // match duration
export const matchKey = (matchId) => `match:${matchId}`; // hash w/ match info
export const activeKey = (userId) => `mm:active:${userId}`; // matches userId to matchId
export const roomName = (matchId) => `room:${matchId}`; // socket room