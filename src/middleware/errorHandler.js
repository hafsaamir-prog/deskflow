const logger = require('../utils/logger');

module.exports = (err, req, res, next) => {
  const status = err.status || 500;
  const body = {
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: err.message || 'Internal server error',
      details: err.details,
      correlationId: req.correlationId,
    },
  };
  if (status >= 500) logger.error({ msg: 'unhandled', err: err.stack, correlationId: req.correlationId });
  res.status(status).json(body);
};