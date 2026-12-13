import {io} from 'socket.io-client';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:4000';

// one shared socket for the whole app
export const socket = io(SERVER_URL, {
    autoConnect: false,
    withCredentials: true // send sid cookies cross-origin
});

socket.on('connect', () => console.log('socket connected', socket.id));
socket.on('connect_error', (e) => console.log('socket connect error:', e.message));
socket.on('disconnect', (reason) => console.log('socket disconnected:', reason));

export const connectSocket = () => {
    if (!socket.connected) socket.connect();
};

export const reconnectSocket = () => {
    socket.disconnect();
    socket.connect();
};

export const disconnectSocket = () => {
    socket.disconnect();
};