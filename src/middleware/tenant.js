/**
 * Extracts tenantId from verified token and attaches a helper
 * used by controllers: req.tenantOpts() → Mongoose options object.
 */
module.exports = (req, res, next) => {
  if (!req.user || !req.user.tenantId) return next();
  req.tenantId = req.user.tenantId;
  req.tenantOpts = () => ({ tenantContext: { tenantId: req.user.tenantId } });
  next();
};