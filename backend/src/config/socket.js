const { Server } = require('socket.io');
const { env } = require('./env');
const { verifyToken } = require('../utils/jwt');
const { findUserById } = require('../services/userService');
const { findRiderByUserId } = require('../services/orderService');

let io = null;

/**
 * Attaches Socket.IO to the HTTP server, authenticates connections with JWT,
 * and subscribes admins/riders to their respective broadcast rooms.
 */
function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: env.corsOrigin,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error('Authentication required'));
      }
      const decoded = verifyToken(token);
      const user = await findUserById(decoded.sub);
      if (!user) {
        return next(new Error('Invalid token'));
      }
      socket.user = user;
      return next();
    } catch {
      return next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', async (socket) => {
    try {
      if (socket.user.role === 'admin') {
        socket.join('admins');
      } else if (socket.user.role === 'rider') {
        const rider = await findRiderByUserId(socket.user.id);
        if (rider) {
          socket.join(`rider:${rider.id}`);
        }
      }
    } catch (err) {
      console.error('Socket room join error:', err.message);
    }
  });

  return io;
}

/**
 * Pushes a `sync:update` event to all connected admins and any affected riders.
 * Safe no-op when called outside an initialized server (e.g. scripts/tests).
 */
function emitSync({ riderId = null, riderIds = [] } = {}) {
  if (!io) return;
  io.to('admins').emit('sync:update');
  const targets = riderId ? [riderId, ...riderIds] : riderIds;
  for (const id of new Set(targets)) {
    if (id) io.to(`rider:${id}`).emit('sync:update');
  }
}

module.exports = { initSocket, emitSync };
