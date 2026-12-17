const { ForbiddenError } = require('../utils/errors');

const rbac = (...allowed) => (req, res, next) => {
  if (!req.user) return next(new ForbiddenError());
  if (!allowed.includes(req.user.role)) return next(new ForbiddenError('Role not allowed'));
  next();
};

module.exports = rbac;