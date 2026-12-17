const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const { NotFoundError, ConflictError, ForbiddenError } = require('../utils/errors');
const cache = require('./cache.service');
const kafkaProducer = require('./kafka.producer');
const socketService = require('./socket.service');

const VALID_TRANSITIONS = {
  open: ['in_progress'],
  in_progress: ['resolved'],
  resolved: ['closed'],
  closed: [],
};

function sanitize(t) {
  return {
    id: t._id,
    number: t.number,
    title: t.title,
    description: t.description,
    priority: t.priority,
    status: t.status,
    assignee: t.assignee,
    createdBy: t.createdBy,
    tenantId: t.tenantId,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
  };
}

async function nextNumber(tenantId) {
  const last = await Ticket.findOne({ tenantId })
    .sort({ number: -1 })
    .setOptions({ tenantContext: { tenantId } });
  return last ? last.number + 1 : 1;
}

async function createTicket(user, data) {
  const number = await nextNumber(user.tenantId);
  const ticket = await Ticket.create({
    tenantId: user.tenantId,
    number,
    title: data.title,
    description: data.description || '',
    priority: data.priority || 'medium',
    assignee: data.assignee || null,
    createdBy: user.id,
  });
  await cache.invalidateTenantTickets(user.tenantId);

  const event = await kafkaProducer.emit(null, ticket._id, {
    type: 'ticket.created',
    tenantId: user.tenantId,
    payload: { title: ticket.title, priority: ticket.priority, createdBy: user.id },
  });

  socketService.emitToTenant(user.tenantId, 'ticket:created', {
    ticket: sanitize(ticket),
    eventId: event.eventId,
  });

  return ticket;
}

async function listTickets(user, query) {
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.assignee) filter.assignee = query.assignee;
  if (user.role === 'customer') filter.createdBy = user.id;

  const page = parseInt(query.page || '1', 10);
  const limit = Math.min(parseInt(query.limit || '20', 10), 100);
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Ticket.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .setOptions({ tenantContext: { tenantId: user.tenantId } }),
    Ticket.countDocuments(filter).setOptions({ tenantContext: { tenantId: user.tenantId } }),
  ]);

  return { items: items.map(sanitize), total, page, limit };
}

async function getTicket(user, id) {
  const ticket = await Ticket.findOne({ _id: id }).setOptions({
    tenantContext: { tenantId: user.tenantId },
  });
  if (!ticket) throw new NotFoundError('Ticket not found');
  if (user.role === 'customer' && String(ticket.createdBy) !== String(user.id)) {
    throw new NotFoundError('Ticket not found');
  }
  return sanitize(ticket);
}

async function updateStatus(user, id, newStatus) {
  const ticket = await Ticket.findOne({ _id: id }).setOptions({
    tenantContext: { tenantId: user.tenantId },
  });
  if (!ticket) throw new NotFoundError('Ticket not found');
  if (user.role === 'customer') throw new ForbiddenError('Customers cannot change status');

  const allowed = VALID_TRANSITIONS[ticket.status] || [];
  if (!allowed.includes(newStatus)) {
    throw new ConflictError(`Invalid transition from ${ticket.status} to ${newStatus}`);
  }

  const oldStatus = ticket.status;
  ticket.status = newStatus;
  await ticket.save({ tenantContext: { tenantId: user.tenantId } });
  await cache.invalidateTenantTickets(user.tenantId);

  const event = await kafkaProducer.emit(null, ticket._id, {
    type: 'ticket.status_changed',
    tenantId: user.tenantId,
    payload: { from: oldStatus, to: newStatus, changedBy: user.id },
  });

  socketService.emitToTenant(user.tenantId, 'ticket:updated', {
    ticket: sanitize(ticket),
    eventId: event.eventId,
  });

  return sanitize(ticket);
}

async function getStats(user) {
  const pipeline = [
    { $match: { tenantId: require('mongoose').Types.ObjectId.createFromHexString(String(user.tenantId)) } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ];
  const rows = await Ticket.aggregate(pipeline);
  const stats = { open: 0, in_progress: 0, resolved: 0, closed: 0 };
  rows.forEach((r) => {
    stats[r._id] = r.count;
  });
  return stats;
}

module.exports = {
  createTicket,
  listTickets,
  getTicket,
  updateStatus,
  getStats,
  sanitize,
};