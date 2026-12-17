const { safeRedis } = require('../config/redis');
const env = require('../config/env');

function ticketListKey(tenantId, query) {
  const qs = Object.keys(query).sort().map((k) => `${k}=${query[k]}`).join('&');
  return `cache:${tenantId}:tickets:${qs}`;
}
function statsKey(tenantId) {
  return `cache:${tenantId}:stats`;
}

async function get(key) {
  return safeRedis(async (c) => c.get(key), null);
}
async function set(key, value) {
  return safeRedis(async (c) => c.set(key, value, 'EX', env.cacheTtl), null);
}
async function invalidateTenantTickets(tenantId) {
  await safeRedis(async (c) => {
    const keys = await c.keys(`cache:${tenantId}:tickets:*`);
    const stats = await c.keys(`cache:${tenantId}:stats`);
    const all = [...keys, ...stats];
    if (all.length) await c.del(...all);
  });
}

module.exports = { ticketListKey, statsKey, get, set, invalidateTenantTickets };