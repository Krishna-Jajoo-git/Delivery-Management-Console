const { Server } = require('socket.io');
const { env } = require('./env');
const { verifyToken } = require('../utils/jwt');
const { findUserById } = require('../services/userService');
const { findRiderByUserId } = require('../services/orderService');

let io = null;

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

function emitSync({ riderId = null } = {}) {
  if (!io) return;
  io.to('admins').emit('sync:update');
  if (riderId) {
    io.to(`rider:${riderId}`).emit('sync:update');
  }
}

module.exports = { initSocket, emitSync };
