import { Server } from 'socket.io';
import { verifyAccessToken } from '../utils/jwt.js';
import { env } from '../config/env.js';

let io = null;

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl,
      methods: ['GET', 'POST', 'PATCH'],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Unauthorized'));
      const decoded = verifyAccessToken(token);
      socket.userId = decoded.sub;
      socket.userRole = decoded.role;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);
    socket.join(`role:${socket.userRole}`);

    socket.on('shipment:subscribe', (shipmentId) => {
      if (shipmentId) socket.join(`shipment:${shipmentId}`);
    });

    socket.on('shipment:unsubscribe', (shipmentId) => {
      if (shipmentId) socket.leave(`shipment:${shipmentId}`);
    });
  });

  return io;
}

export function emitToUser(userId, event, payload) {
  if (io && userId) {
    io.to(`user:${userId.toString()}`).emit(event, payload);
  }
}

export function emitToRole(role, event, payload) {
  if (io && role) {
    io.to(`role:${role}`).emit(event, payload);
  }
}

export function emitShipmentUpdate(shipment, eventPayload) {
  if (!io || !shipment) return;
  io.to(`shipment:${shipment._id.toString()}`).emit('shipment:updated', eventPayload);
  emitToUser(shipment.farmerId, 'shipment:updated', eventPayload);
  emitToUser(shipment.retailerId, 'shipment:updated', eventPayload);
  emitToUser(shipment.transporterId, 'shipment:updated', eventPayload);
  emitToRole('admin', 'shipment:updated', eventPayload);
}
