const Tenant = require('../models/Tenant');
const { NotFoundError } = require('../utils/errors');

async function getCurrent(req, res, next) {
  try {
    const tenant = await Tenant.findById(req.user.tenantId);
    if (!tenant) throw new NotFoundError('Tenant not found');
    res.json({ id: tenant._id, name: tenant.name, slug: tenant.slug });
  } catch (err) {
    next(err);
  }
}

module.exports = { getCurrent };