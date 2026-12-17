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

const MATCH_KEY = 'currentMatch';

export const getSavedMatch = () => {
    try {
        return JSON.parse(sessionStorage.getItem(MATCH_KEY));
    } catch {
        return null;
    }
};

const saveMatch = (match) => {
    try { sessionStorage.setItem(MATCH_KEY, JSON.stringify(match)); } catch { }
}


export const clearSavedMatch = () => {
    try { sessionStorage.removeItem(MATCH_KEY); } catch { }
};

socket.on('match:found', saveMatch);
socket.on('match:over', clearSavedMatch);