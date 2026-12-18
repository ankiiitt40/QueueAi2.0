import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import User from '../models/User.js';
import { redisConnection } from '../config/redis.js';

let io;
const channel = 'queueai:updates';
export const initSocket = async server => {
  io = server;
  io.use(async (socket, next) => {
    try {
      const { userId, exp } = jwt.verify(socket.handshake.auth.token, config.jwtSecret, { algorithms: ['HS256'] });
      if (!exp || !userId || !await User.exists({ _id: userId })) throw Error();
      socket.data.userId = String(userId);
      socket.data.exp = exp;
      next();
    } catch { next(new Error('Unauthorized')); }
  });
  io.on('connection', socket => {
    socket.join(socket.data.userId);
    const timer = setInterval(() => {
      if (Date.now() >= socket.data.exp * 1000) socket.disconnect(true);
    }, 15000);
    socket.once('disconnect', () => clearInterval(timer));
  });
  const sub = redisConnection.duplicate();
  sub.on('message', (_, raw) => {
    try {
      const { user, event, data } = JSON.parse(raw);
      io.to(user).emit(event, data);
    } catch { /* discard malformed events */ }
  });
  await sub.subscribe(channel);
  return sub;
};
export const getIo = () => io;
export function notifyUser(userId, event, data) {
  if (!userId) return;
  const user = String(userId);
  if (io) io.to(user).emit(event, data);
  else redisConnection.publish(channel, JSON.stringify({ user, event, data })).catch(() => {});
}
