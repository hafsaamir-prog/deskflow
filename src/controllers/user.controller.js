const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { NotFoundError, ConflictError } = require('../utils/errors');

async function listUsers(req, res, next) {
  try {
    const users = await User.find({})
      .select('email name role createdAt')
      .setOptions({ tenantContext: { tenantId: req.user.tenantId } });
    res.json({ items: users });
  } catch (err) {
    next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const { email, password, name, role } = req.body;
    const existing = await User.findOne({ email }).setOptions({
      tenantContext: { tenantId: req.user.tenantId },
    });
    if (existing) throw new ConflictError('Email already in use');
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      tenantId: req.user.tenantId,
      email,
      passwordHash,
      name,
      role,
    });
    res.status(201).json({
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    const { id } = req.params;
    const deleted = await User.findOneAndDelete({ _id: id }).setOptions({
      tenantContext: { tenantId: req.user.tenantId },
    });
    if (!deleted) throw new NotFoundError('User not found');
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

module.exports = { listUsers, createUser, deleteUser };