process.env.NODE_ENV = 'test';

const bcrypt = require('bcryptjs');
const app = require('./src/server');
const prisma = require('./src/prisma');

const TEST_PORT = 5099;
const BASE_URL = `http://localhost:${TEST_PORT}`;

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const response = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }

  return { status: response.status, ok: response.ok, data };
}

function assert(condition, message) {
  if (!condition) {
    console.error(`[FAIL] ${message}`);
    throw new Error(message);
  }
  console.log(`[PASS] ${message}`);
}

async function runTests() {
  const stamp = Date.now().toString(36);
  const createdUserIds = [];
  const createdItemIds = [];
  const createdQuickLinkIds = [];

  const server = app.listen(TEST_PORT, () => {
    console.log(`Isolated test server running on ${BASE_URL}`);
  });

  try {
    console.log('\n--- 1. HEALTH CHECK ---');
    const health = await request('/api/health');
    assert(health.status === 200, 'Health check returns 200');
    assert(health.data.status === 'ok', 'Health status is "ok"');

    console.log('\n--- 2. ISOLATED TEST USERS & AUTH GUARDS ---');
    const unauthUsers = await request('/api/auth/users');
    assert(unauthUsers.status === 401, 'GET /api/auth/users rejects unauthenticated requests');

    const unauthQuickLinks = await request('/api/quick-links');
    assert(unauthQuickLinks.status === 401, 'GET /api/quick-links rejects unauthenticated requests');

    // Register isolated regular users A & B
    const userAName = `testa_${stamp}`;
    const userBName = `testb_${stamp}`;

    const regA = await request('/api/auth/register', {
      method: 'POST',
      body: { username: userAName, name: 'Test User A', password: 'password123' },
    });
    assert(regA.status === 201, 'Register isolated user A succeeds');
    createdUserIds.push(regA.data.user.id);
    const tokenA = regA.data.token;

    const regB = await request('/api/auth/register', {
      method: 'POST',
      body: { username: userBName, name: 'Test User B', password: 'password123' },
    });
    assert(regB.status === 201, 'Register isolated user B succeeds');
    createdUserIds.push(regB.data.user.id);
    const tokenB = regB.data.token;

    // Create isolated temporary admin directly in DB (never touches real admin accounts)
    const adminPasswordHash = await bcrypt.hash('adminpass123', 10);
    const tempAdmin = await prisma.user.create({
      data: {
        username: `testadm_${stamp}`,
        name: 'Isolated Test Admin',
        password: adminPasswordHash,
        role: 'admin',
        isInitial: false,
      },
    });
    createdUserIds.push(tempAdmin.id);

    const adminLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { username: tempAdmin.username, password: 'adminpass123' },
    });
    assert(adminLogin.status === 200, 'Isolated temp admin login returns 200');
    const adminToken = adminLogin.data.token;

    console.log('\n--- 3. QUICKLINK PER-USER ISOLATION ---');
    const qlCreateA = await request('/api/quick-links', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: { content: `https://example.com/private-note-${stamp}` },
    });
    assert(qlCreateA.status === 201, 'User A creates private QuickLink');
    createdQuickLinkIds.push(qlCreateA.data.id);

    const qlListB = await request('/api/quick-links', {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert(
      qlListB.status === 200 && !qlListB.data.some((q) => q.id === qlCreateA.data.id),
      'User B cannot read User A QuickLinks'
    );

    const qlDeleteB = await request(`/api/quick-links/${qlCreateA.data.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert(qlDeleteB.status === 403, 'User B cannot delete User A QuickLink');

    console.log('\n--- 4. ITEMS OWNERSHIP, VALIDATION & PAGINATION ---');
    const guestFail = await request('/api/items', {
      method: 'POST',
      body: { title: 'No Creator', url: 'https://example.com', creator: '' },
    });
    assert(guestFail.status === 400, 'Guest without creator returns 400');

    const badUrl = await request('/api/items', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: { title: 'Bad Protocol', url: 'javascript:alert(1)' },
    });
    assert(badUrl.status === 400, 'Disallowed protocol returns 400');

    const itemA = await request('/api/items', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: {
        title: `Private Item ${stamp}`,
        url: 'https://docs.google.com/document/d/test',
        isPrivate: true,
        sharedWith: userBName,
      },
    });
    assert(itemA.status === 201 && itemA.data.ownerId === regA.data.user.id, 'Item stamps ownerId');
    createdItemIds.push(itemA.data.id);

    const paginated = await request('/api/items?paginated=1&limit=5&offset=0', {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert(
      paginated.status === 200 && Array.isArray(paginated.data.items) && typeof paginated.data.total === 'number',
      'Paginated items response returns { items, total, hasMore }'
    );

    const forbiddenDelete = await request(`/api/items/${itemA.data.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert(forbiddenDelete.status === 403, 'Non-owner cannot delete private item');

    console.log('\n--- 5. ADMIN USER MANAGEMENT API ---');
    const nonAdminCreate = await request('/api/auth/users', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: { username: `nope_${stamp}`, password: 'password123' },
    });
    assert(nonAdminCreate.status === 403, 'Regular user cannot create users via admin endpoint');

    const adminCreate = await request('/api/auth/users', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { username: `managed_${stamp}`, name: 'Managed User', password: 'password123', role: 'user' },
    });
    assert(adminCreate.status === 201, 'Admin can create user');
    createdUserIds.push(adminCreate.data.id);

    const adminResetPw = await request(`/api/auth/users/${adminCreate.data.id}/password`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { password: 'newpassword456' },
    });
    assert(adminResetPw.status === 200, 'Admin can reset user password');

    const managedLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { username: `managed_${stamp}`, password: 'newpassword456' },
    });
    assert(managedLogin.status === 200, 'Managed user can login with reset password');

    const adminDelete = await request(`/api/auth/users/${adminCreate.data.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(adminDelete.status === 200, 'Admin can delete managed user');

    console.log('\n========================================');
    console.log('ALL ISOLATED API INTEGRATION TESTS PASSED!');
    console.log('========================================\n');
  } finally {
    // Idempotent cleanup: remove only rows created during this test run
    if (createdQuickLinkIds.length) {
      await prisma.quickLink.deleteMany({ where: { id: { in: createdQuickLinkIds } } }).catch(() => {});
    }
    if (createdItemIds.length) {
      await prisma.item.deleteMany({ where: { id: { in: createdItemIds } } }).catch(() => {});
    }
    if (createdUserIds.length) {
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } }).catch(() => {});
    }
    server.close();
    await prisma.$disconnect().catch(() => {});
  }
}

runTests().catch((err) => {
  console.error('\nTest Suite Failed:', err);
  process.exit(1);
});
