const axios = require('axios');

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const PASSWORD = 'Password123!';

async function login(email) {
  const res = await axios.post(`${BASE}/api/v1/auth/login`, {
    email,
    password: PASSWORD,
  });
  return res.data.accessToken;
}

async function main() {
  console.log('Logging in Acme admin and Globex admin...');
  const acmeToken = await login('admin@acme.com');
  const globexToken = await login('admin@globex.com');

  // Create a ticket in Acme
  console.log('\nCreating a ticket as Acme admin...');
  const created = await axios.post(
    `${BASE}/api/v1/tickets`,
    { title: 'Tenant isolation test ticket', priority: 'high' },
    { headers: { Authorization: `Bearer ${acmeToken}` } }
  );
  const ticketId = created.data.id;
  console.log('Created Acme ticket:', ticketId);

  // Globex admin tries to read
  try {
    await axios.get(`${BASE}/api/v1/tickets/${ticketId}`, {
      headers: { Authorization: `Bearer ${globexToken}` },
    });
    console.log('FAIL: Globex could read Acme ticket');
    process.exit(1);
  } catch (err) {
    console.log('GET by Globex →', err.response?.status, err.response?.data?.error?.code);
    if (err.response?.status !== 404) {
      console.log('FAIL: expected 404');
      process.exit(1);
    }
  }

  // Globex admin tries to update status
  try {
    await axios.patch(
      `${BASE}/api/v1/tickets/${ticketId}/status`,
      { status: 'in_progress' },
      { headers: { Authorization: `Bearer ${globexToken}` } }
    );
    console.log('FAIL: Globex could update Acme ticket');
    process.exit(1);
  } catch (err) {
    console.log('PATCH by Globex →', err.response?.status, err.response?.data?.error?.code);
    if (err.response?.status !== 404) {
      console.log('FAIL: expected 404');
      process.exit(1);
    }
  }

  // Globex tries to comment on Acme ticket
  try {
    await axios.post(
      `${BASE}/api/v1/tickets/${ticketId}/comments`,
      { body: 'cross-tenant comment' },
      { headers: { Authorization: `Bearer ${globexToken}` } }
    );
    console.log('FAIL: Globex could comment on Acme ticket');
    process.exit(1);
  } catch (err) {
    console.log('COMMENT by Globex →', err.response?.status);
    if (err.response?.status !== 404) {
      console.log('FAIL: expected 404');
      process.exit(1);
    }
  }

  console.log('\n=== TENANT ISOLATION PASSED ===');
}

main().catch((err) => {
  console.error(err.response?.data || err.message);
  process.exit(1);
});