const { getRedis, safeRedis } = require('../config/redis');
const env = require('../config/env');
const { AppError } = require('../utils/errors');

/**
 * Redis sliding counter: 5 attempts / 60s per (ip, email)
 * Returns 429 with Retry-After when exceeded.
 * If Redis is down → fail-open (allow request).
 */
async function loginRateLimit(req, res, next) {
  const ip = req.ip;
  const email = (req.body && req.body.email) || 'unknown';
  const key = `rl:login:${ip}:${email.toLowerCase()}`;

  const result = await safeRedis(async (client) => {
    const count = await client.incr(key);
    if (count === 1) await client.expire(key, env.loginRateWindow);
    const ttl = await client.ttl(key);
    return { count, ttl };
  });

  if (!result) return next(); // fail-open

  if (result.count > env.loginRateLimit) {
    const retryAfter = result.ttl > 0 ? result.ttl : env.loginRateWindow;
    res.setHeader('Retry-After', String(retryAfter));
    return next(new AppError(429, 'RATE_LIMITED', 'Too many login attempts', { retryAfter }));
  }
  next();
}

module.exports = { loginRateLimit };