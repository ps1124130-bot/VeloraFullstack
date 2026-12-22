import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from './env.js';
import { User } from '../models/index.js';
import { setSocketIO } from '../services/notificationService.js';
import { AUTH_COOKIE_NAME, parseCookies } from '../utils/cookies.js';

export const initSocketIO = (httpServer) => {
  const allowedOrigins = [
    env.clientUrl,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
    'http://localhost:4173',
  ];

  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers?.cookie);
      const token = socket.handshake.auth?.token || cookies[AUTH_COOKIE_NAME];
      if (!token) {
        return next(new Error('Authentication token required'));
      }
      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.id);
      if (!user || !user.active) {
        return next(new Error('Unauthorized'));
      }
      socket.user = user;
      return next();
    } catch {
      return next(new Error('Invalid socket token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);

    if (socket.user.role === 'admin') {
      socket.join('admins');
    }

    socket.on('conversation:join', (conversationKey) => {
      if (conversationKey && typeof conversationKey === 'string') {
        if (socket.user.role === 'admin' || conversationKey.includes(userId)) {
          socket.join(`conv:${conversationKey}`);
        }
      }
    });

    socket.on('disconnect', () => {});
  });

  setSocketIO(io);
  return io;
};
