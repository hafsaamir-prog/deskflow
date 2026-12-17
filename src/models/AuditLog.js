const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    eventId: { type: String, required: true, unique: true },
    type: { type: String, required: true },
    tenantId: { type: String, required: true, index: true },
    ticketId: { type: String, required: true },
    occurredAt: { type: Date, required: true },
    payload: { type: Object },
  },
  { timestamps: true }
);

auditLogSchema.index({ tenantId: 1, occurredAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);