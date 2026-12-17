const { randomUUID } = require('crypto');
const logger = require('../utils/logger');

module.exports = (req, res, next) => {
  req.correlationId = req.headers['x-correlation-id'] || randomUUID();
  res.setHeader('X-Correlation-Id', req.correlationId);
  const start = Date.now();
  res.on('finish', () => {
    logger.info({
      msg: 'request',
      correlationId: req.correlationId,
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      durationMs: Date.now() - start,
      tenantId: req.user && req.user.tenantId,
    });
  });
  next();
};