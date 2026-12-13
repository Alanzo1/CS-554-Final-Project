// redis keys used by matchmaking
export const QUEUE_KEY = 'mm:queue';

// acknowledgment callback if the client passes one
const reply = (ack, data) => {
    if (typeof ack === 'function') ack(data);
};

export const registerMatchmaking = (io, socket) => {
    const {userId} = socket.data;

    // client emits a queue:join
    socket.on('queue:join', async (ack) => {
        console.log(`queue:join from ${userId}`);
        // TODO: add user to the redis queue then try to pair
        reply(ack, {ok: true, status: 'queued'});
    });

    // client emits a queue:leave
    socket.on('queue:leave', async (ack) => {
        console.log(`queue:leave from ${userId}`);
        // TODO: remove user from redis queue
        reply(ack, {ok: true, status: 'idle'});
    });

    socket.on('disconnect', async () => {
        // TODO: remove user from queue if they are waiting and disconnect
    })
}