import session from 'express-session';
import { RedisStore } from 'connect-redis';
import { redisConnection } from './redisConnection.js';

let _sessionMiddleware = undefined;

const sessionMiddleware = async () => {
    if (!_sessionMiddleware) {
        const client = await redisConnection();

        _sessionMiddleware = session({
            store: new RedisStore({client, prefix: 'sess:'}),
            name: 'sid',
            secret: process.env.SESSION_SECRET || 'change-me',
            resave: false,
            saveUninitialized: false,
            cookie: {
                httpOnly: true,
                sameSite: 'lax',
                secure: false,
                maxAge: 1000 * 60 * 60 * 24
            }
        });
    }

    return _sessionMiddleware;
}

export { sessionMiddleware };