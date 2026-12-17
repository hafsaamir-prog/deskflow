const AuditLog = require('../models/AuditLog');

async function list(req, res, next) {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);
    const skip = (page - 1) * limit;

    const filter = { tenantId: String(req.user.tenantId) };
    const [items, total] = await Promise.all([
      AuditLog.find(filter).sort({ occurredAt: -1 }).skip(skip).limit(limit),
      AuditLog.countDocuments(filter),
    ]);
    res.json({ items, total, page, limit });
  } catch (err) {
    next(err);
  }
}

module.exports = { list };