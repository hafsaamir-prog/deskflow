const jwt = require('jsonwebtoken');
const env = require('../config/env');
const socketService = require('../services/socket.service');
const logger = require('../utils/logger');

// Per-tenant presence tracking
const presence = new Map(); // tenantId -> Set of { socketId, userId, role, email }

function initSockets(io) {
  socketService.setIO(io);

  // Handshake authentication
  io.use((socket, next) => {
    const token =
      (socket.handshake.auth && socket.handshake.auth.token) ||
      (socket.handshake.headers && socket.handshake.headers.authorization?.replace('Bearer ', ''));

    if (!token) return next(new Error('Missing token'));

    try {
      const payload = jwt.verify(token, env.jwtAccessSecret);
      socket.user = {
        id: payload.sub,
        tenantId: String(payload.tenantId),
        role: payload.role,
        email: payload.email,
      };
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const { tenantId, role, id, email } = socket.user;
    socket.join(`tenant:${tenantId}`);

    // Presence
    if (!presence.has(tenantId)) presence.set(tenantId, new Map());
    presence.get(tenantId).set(socket.id, { socketId: socket.id, userId: id, role, email });

    broadcastAgents(io, tenantId);

    logger.info({ msg: 'socket connected', socketId: socket.id, tenantId, role });

    // Join ticket room
    socket.on('ticket:join', (ticketId, ack) => {
      if (!ticketId) return ack && ack({ ok: false, error: 'ticketId required' });
      socket.join(`ticket:${ticketId}`);
      if (ack) ack({ ok: true, room: `ticket:${ticketId}` });
    });

    socket.on('ticket:leave', (ticketId) => {
      if (ticketId) socket.leave(`ticket:${ticketId}`);
    });

    // Typing indicator
    socket.on('ticket:typing', ({ ticketId, isTyping }) => {
      if (!ticketId) return;
      socket.to(`ticket:${ticketId}`).emit('ticket:typing', {
        ticketId,
        userId: id,
        isTyping: !!isTyping,
      });
    });

    // Snapshot re-sync (after reconnect)
    socket.on('sync:snapshot', async (ack) => {
      try {
        const Ticket = require('../models/Ticket');
        const tickets = await Ticket.find({})
          .setOptions({ tenantContext: { tenantId } })
          .limit(50)
          .sort({ createdAt: -1 });
        const agents = Array.from(presence.get(tenantId)?.values() || []).filter(
          (p) => p.role === 'agent'
        );
        if (typeof ack === 'function') {
          ack({
            ok: true,
            tenantId,
            rooms: [`tenant:${tenantId}`],
            tickets: tickets.map((t) => ({
              id: t._id,
              number: t.number,
              title: t.title,
              status: t.status,
              priority: t.priority,
            })),
            onlineAgents: agents,
            timestamp: new Date().toISOString(),
          });
        }
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message });
      }
    });

    socket.on('disconnect', () => {
      const map = presence.get(tenantId);
      if (map) {
        map.delete(socket.id);
        if (map.size === 0) presence.delete(tenantId);
      }
      broadcastAgents(io, tenantId);
      logger.info({ msg: 'socket disconnected', socketId: socket.id, tenantId });
    });
  });
}

function broadcastAgents(io, tenantId) {
  const map = presence.get(tenantId);
  const agents = map
    ? Array.from(map.values()).filter((p) => p.role === 'agent')
    : [];
  io.to(`tenant:${tenantId}`).emit('presence:agents', agents);
}

module.exports = { initSockets };