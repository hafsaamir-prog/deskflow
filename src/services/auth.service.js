const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const env = require('../config/env');
const Tenant = require('../models/Tenant');
const User = require('../models/User');
const { ConflictError, UnauthorizedError, NotFoundError } = require('../utils/errors');

function hashRefresh(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function signAccess(user) {
  return jwt.sign(
    { sub: user._id, tenantId: user.tenantId, role: user.role, email: user.email },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpires }
  );
}

function signRefresh(user) {
  return jwt.sign(
    { sub: user._id, tenantId: user.tenantId, type: 'refresh' },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpires }
  );
}

async function registerTenant({ tenantName, tenantSlug, adminName, adminEmail, adminPassword }) {
  const exists = await Tenant.findOne({ slug: tenantSlug });
  if (exists) throw new ConflictError('Tenant slug already taken');

  const tenant = await Tenant.create({ name: tenantName, slug: tenantSlug });
  const passwordHash = await bcrypt.hash(adminPassword, 10);
  const admin = await User.create({
    tenantId: tenant._id,
    email: adminEmail,
    passwordHash,
    name: adminName,
    role: 'admin',
  });
  return { tenant, admin };
}

async function login({ email, password }) {
  // email is unique per tenant — but login is by email only.
  // If duplicates across tenants, pick first; better: require tenant slug. For simplicity here, pick first match.
  const user = await User.findOne({ email }).setOptions({ tenantContext: { tenantId: null } , bypassTenant: true });
  // NOTE: tenant plugin blocks queries without tenantId. For login we use a raw query:
  const rawUser = user || (await User.collection.findOne({ email }));
  if (!rawUser) throw new UnauthorizedError('Invalid credentials');
  const ok = await bcrypt.compare(password, rawUser.passwordHash);
  if (!ok) throw new UnauthorizedError('Invalid credentials');

  const access = signAccess(rawUser);
  const refresh = signRefresh(rawUser);
  await User.updateOne(
    { _id: rawUser._id, tenantId: rawUser.tenantId },
    { $set: { refreshTokenHash: hashRefresh(refresh) } }
  ).setOptions({ tenantContext: { tenantId: rawUser.tenantId } });

  return { access, refresh, user: { id: rawUser._id, email: rawUser.email, role: rawUser.role, tenantId: rawUser.tenantId } };
}

async function refresh(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.jwtRefreshSecret);
  } catch (e) {
    throw new UnauthorizedError('Invalid refresh token');
  }
  const user = await User.findOne({ _id: payload.sub }).setOptions({ tenantContext: { tenantId: payload.tenantId } });
  if (!user) throw new NotFoundError('User not found');
  if (user.refreshTokenHash !== hashRefresh(token)) throw new UnauthorizedError('Refresh token revoked');

  const access = signAccess(user);
  const newRefresh = signRefresh(user);
  await User.updateOne(
    { _id: user._id, tenantId: user.tenantId },
    { $set: { refreshTokenHash: hashRefresh(newRefresh) } }
  ).setOptions({ tenantContext: { tenantId: user.tenantId } });
  return { access, refresh: newRefresh };
}

async function logout(user) {
  await User.updateOne(
    { _id: user.id, tenantId: user.tenantId },
    { $set: { refreshTokenHash: null } }
  ).setOptions({ tenantContext: { tenantId: user.tenantId } });
}

module.exports = { registerTenant, login, refresh, logout };