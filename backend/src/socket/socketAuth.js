import jwt from 'jsonwebtoken';

export const socketAuth = (socket, next) => {
    const token = socket.handshake.auth?.token;

    if (!token) {
        return next(new Error('Missing auth token'));
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.data.user = decoded; // { accountId, profileId, email }
        next();
    } catch {
        next(new Error('Invalid or expired token'));
    }
};
