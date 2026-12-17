const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const env = require('../src/config/env');
const Tenant = require('../src/models/Tenant');
const User = require('../src/models/User');
const Ticket = require('../src/models/Ticket');

async function seedTenant(name, slug, password) {
  const tenant = await Tenant.create({ name, slug });
  const passwordHash = await bcrypt.hash(password, 10);

  const admin = await User.create({
    tenantId: tenant._id,
    email: `admin@${slug}.com`,
    passwordHash,
    name: `${name} Admin`,
    role: 'admin',
  });

  const agents = await Promise.all([
    User.create({
      tenantId: tenant._id,
      email: `agent1@${slug}.com`,
      passwordHash,
      name: `${name} Agent 1`,
      role: 'agent',
    }),
    User.create({
      tenantId: tenant._id,
      email: `agent2@${slug}.com`,
      passwordHash,
      name: `${name} Agent 2`,
      role: 'agent',
    }),
  ]);

  const customers = await Promise.all([
    User.create({
      tenantId: tenant._id,
      email: `customer1@${slug}.com`,
      passwordHash,
      name: `${name} Customer 1`,
      role: 'customer',
    }),
    User.create({
      tenantId: tenant._id,
      email: `customer2@${slug}.com`,
      passwordHash,
      name: `${name} Customer 2`,
      role: 'customer',
    }),
  ]);

  const tickets = [];
  for (let i = 1; i <= 5; i++) {
    const t = await Ticket.create({
      tenantId: tenant._id,
      number: i,
      title: `${name} ticket #${i}`,
      description: `Seeded ticket ${i} for ${name}`,
      priority: ['low', 'medium', 'high'][i % 3],
      status: 'open',
      assignee: agents[i % 2]._id,
      createdBy: customers[i % 2]._id,
    });
    tickets.push(t);
  }

  return { tenant, admin, agents, customers, tickets };
}

async function main() {
  await mongoose.connect(env.mongoUri);
  console.log('Connected to MongoDB');

  // Clean slate
  await Promise.all([
    Tenant.deleteMany({}),
    User.deleteMany({}),
    Ticket.deleteMany({}),
  ]);

  const password = 'Password123!';

  const acme = await seedTenant('Acme', 'acme', password);
  const globex = await seedTenant('Globex', 'globex', password);

  console.log('\n=== SEED COMPLETE ===');
  console.log('All passwords:', password);
  console.log('\nAcme:');
  console.log('  admin:     admin@acme.com');
  console.log('  agent1:    agent1@acme.com');
  console.log('  agent2:    agent2@acme.com');
  console.log('  customer1: customer1@acme.com');
  console.log('  customer2: customer2@acme.com');
  console.log('\nGlobex:');
  console.log('  admin:     admin@globex.com');
  console.log('  agent1:    agent1@globex.com');
  console.log('  agent2:    agent2@globex.com');
  console.log('  customer1: customer1@globex.com');
  console.log('  customer2: customer2@globex.com');

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});