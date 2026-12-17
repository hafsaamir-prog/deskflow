let ioInstance = null;

function setIO(io) {
  ioInstance = io;
}

function emitToTenant(tenantId, event, payload) {
  if (!ioInstance) return;
  ioInstance.to(`tenant:${tenantId}`).emit(event, payload);
}

function emitToTicket(tenantId, ticketId, event, payload) {
  if (!ioInstance) return;
  ioInstance.to(`tenant:${tenantId}`).to(`ticket:${ticketId}`).emit(event, payload);
}

module.exports = { setIO, emitToTenant, emitToTicket };