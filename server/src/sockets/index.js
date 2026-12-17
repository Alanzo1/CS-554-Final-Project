import {socketAuth} from './auth.js';
import {registerMatchmaking} from './matchmaking.js';
import { registerMatch } from './matches.js';

// socket.io setup lives here
export const registerSockets = (io) => {
    io.use(socketAuth);

    io.on('connection', (socket) => {
        const {userId} = socket.data;
        console.log(`socket connected ${socket.id} (user ${userId})`);
        
        // personal room ; reach a user on any of their tabs
        socket.join(`user:${userId}`);
        registerMatchmaking(io, socket);
        registerMatch(io, socket);

        socket.on('disconnect', () => {
            console.log(`socket disconnected ${socket.id} (user ${userId})`);
        });
    });
};