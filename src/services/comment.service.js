const Comment = require('../models/Comment');
const Ticket = require('../models/Ticket');
const { NotFoundError } = require('../utils/errors');
const cache = require('./cache.service');
const kafkaProducer = require('./kafka.producer');
const socketService = require('./socket.service');

async function addComment(user, ticketId, body) {
  const ticket = await Ticket.findOne({ _id: ticketId }).setOptions({
    tenantContext: { tenantId: user.tenantId },
  });
  if (!ticket) throw new NotFoundError('Ticket not found');
  if (user.role === 'customer' && String(ticket.createdBy) !== String(user.id)) {
    throw new NotFoundError('Ticket not found');
  }

  const comment = await Comment.create({
    tenantId: user.tenantId,
    ticketId: ticket._id,
    authorId: user.id,
    body,
  });

  await cache.invalidateTenantTickets(user.tenantId);

  const event = await kafkaProducer.emit(null, ticket._id, {
    type: 'comment.added',
    tenantId: user.tenantId,
    payload: {
      commentId: comment._id,
      authorId: user.id,
      body,
    },
  });

  socketService.emitToTenant(user.tenantId, 'comment:added', {
    ticketId: ticket._id,
    comment: {
      id: comment._id,
      authorId: comment.authorId,
      body: comment.body,
      createdAt: comment.createdAt,
    },
    eventId: event.eventId,
  });

  return comment;
}

async function listComments(user, ticketId) {
  const ticket = await Ticket.findOne({ _id: ticketId }).setOptions({
    tenantContext: { tenantId: user.tenantId },
  });
  if (!ticket) throw new NotFoundError('Ticket not found');
  if (user.role === 'customer' && String(ticket.createdBy) !== String(user.id)) {
    throw new NotFoundError('Ticket not found');
  }

  return Comment.find({ ticketId })
    .sort({ createdAt: 1 })
    .setOptions({ tenantContext: { tenantId: user.tenantId } });
}

module.exports = { addComment, listComments };