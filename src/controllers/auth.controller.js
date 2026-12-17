const authService = require('../services/auth.service');

async function registerTenant(req, res, next) {
  try {
    const { tenant, admin } = await authService.registerTenant(req.validated.body);
    res.status(201).json({
      tenant: { id: tenant._id, name: tenant.name, slug: tenant.slug },
      admin: { id: admin._id, email: admin.email, name: admin.name },
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { access, refresh, user } = await authService.login(req.validated.body);
    res.json({ accessToken: access, refreshToken: refresh, user });
  } catch (err) {
    next(err);
  }
}

async function refresh(req, res, next) {
  try {
    const { refreshToken } = req.body;
    const tokens = await authService.refresh(refreshToken);
    res.json(tokens);
  } catch (err) {
    next(err);
  }
}

async function logout(req, res, next) {
  try {
    await authService.logout(req.user);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

module.exports = { registerTenant, login, refresh, logout };