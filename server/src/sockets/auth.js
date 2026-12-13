
export const socketAuth = (socket, next) => {
    const userId = socket.request.session?.userId;

    if (!userId) {
        return next(new Error('unauthorized'));
    }

    socket.data.userId = userId;
    next();
};