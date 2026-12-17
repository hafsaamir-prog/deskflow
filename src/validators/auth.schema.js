const { z } = require('zod');

const registerTenant = z.object({
  body: z.object({
    tenantName: z.string().min(2),
    tenantSlug: z.string().min(2),
    adminName: z.string().min(2),
    adminEmail: z.string().email(),
    adminPassword: z.string().min(8),
  }),
});

const login = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }),
});

module.exports = { registerTenant, login };