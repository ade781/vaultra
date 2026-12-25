const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const {
  isValidHttpHostname,
  normalizeAndValidateUrl,
  normalizeUrlForComparison,
  parseSharedWithList,
  normalizeSharedWith,
} = require('../src/utils/validators');

const {
  isItemOwner,
  isItemSharedWith,
  buildVisibilityWhere,
  importItemsBatch,
} = require('../src/controllers/itemController');

const {
  buildQuickLinkVisibilityWhere,
  canManageQuickLink,
  canChangeQuickLinkPrivacy,
  createQuickLink,
  updateQuickLink,
} = require('../src/controllers/quickLinkController');

const {
  extractClientIp,
  createRateLimiter,
} = require('../src/middlewares/rateLimit');

const {
  getJwtSecret,
  computePasswordSig,
  signToken,
  resolveLiveUserFromToken,
  optionalAuth,
  requireAuth,
  requireAuthAllowInitial,
  requireAdmin,
  requireAdminAllowInitial,
} = require('../src/middlewares/auth');

/**
 * Helper to evaluate our generated Prisma `where` filter against an in-memory item row
 * so we can prove end-to-end query isolation against display-name spoofing.
 */
function matchesPrismaWhere(item, where) {
  if (!where || Object.keys(where).length === 0) return true;

  if (Array.isArray(where.OR)) {
    const otherKeys = Object.keys(where).filter((k) => k !== 'OR');
    for (const key of otherKeys) {
      if (!matchesFieldCondition(item[key], where[key])) return false;
    }
    return where.OR.some((sub) => matchesPrismaWhere(item, sub));
  }

  for (const [key, cond] of Object.entries(where)) {
    if (!matchesFieldCondition(item[key], cond)) return false;
  }
  return true;
}

function matchesFieldCondition(val, cond) {
  if (cond === null) {
    return val === null || val === undefined;
  }
  if (typeof cond !== 'object') {
    return val === cond;
  }
  if (cond.not === null) {
    return val !== null && val !== undefined;
  }
  const strVal = typeof val === 'string' ? (cond.mode === 'insensitive' ? val.toLowerCase() : val) : '';
  if (typeof val !== 'string') return false;

  if (cond.equals !== undefined) {
    const target = cond.mode === 'insensitive' ? String(cond.equals).toLowerCase() : String(cond.equals);
    return strVal === target;
  }
  if (cond.startsWith !== undefined) {
    const target = cond.mode === 'insensitive' ? String(cond.startsWith).toLowerCase() : String(cond.startsWith);
    return strVal.startsWith(target);
  }
  if (cond.endsWith !== undefined) {
    const target = cond.mode === 'insensitive' ? String(cond.endsWith).toLowerCase() : String(cond.endsWith);
    return strVal.endsWith(target);
  }
  if (cond.contains !== undefined) {
    const target = cond.mode === 'insensitive' ? String(cond.contains).toLowerCase() : String(cond.contains);
    return strVal.includes(target);
  }
  return false;
}

async function run() {
  // =========================================================================
  // 1. Ownership & Private Vault Visibility Isolation (Anti Display-Name Spoof)
  // =========================================================================
  const userA = { id: 1, username: 'alice', name: 'Alice Wonderland', role: 'user' };
  // User B spoofs display name to match User A's display name AND another attacker spoofs User A's username as display name
  const attackerSpoofDisplayName = { id: 2, username: 'mallory', name: 'Alice Wonderland', role: 'user' };
  const attackerSpoofUsernameAsName = { id: 3, username: 'eve', name: 'alice', role: 'user' };
  const collaboratorBob = { id: 4, username: 'bob', name: 'Bob Builder', role: 'user' };

  const userAPrivateItem = {
    id: 101,
    title: 'Dokumen Rahasia Alice',
    url: 'https://drive.google.com/file/d/1SecretAlice',
    creator: 'Alice Wonderland',
    ownerId: 1,
    isPrivate: true,
    sharedWith: 'bob',
  };

  const userAPrivateCreatorMatchesUsername = {
    id: 102,
    title: 'Catatan Privat Alice',
    url: 'https://example.com/private',
    creator: 'alice',
    ownerId: 1,
    isPrivate: true,
    sharedWith: null,
  };

  const legacyUsernameOwnedItem = {
    id: 103,
    title: 'Legacy Item Tanpa ownerId (Username Match)',
    url: 'https://example.com/legacy-alice',
    creator: 'alice',
    ownerId: null,
    isPrivate: true,
    sharedWith: null,
  };

  const legacyDisplayNameOnlyItem = {
    id: 104,
    title: 'Legacy Item Nama Tampilan Saja',
    url: 'https://example.com/legacy-display',
    creator: 'Alice Wonderland',
    ownerId: null,
    isPrivate: true,
    sharedWith: null,
  };

  // isItemOwner assertions
  assert.equal(isItemOwner(userAPrivateItem, userA), true);
  assert.equal(isItemOwner(userAPrivateItem, attackerSpoofDisplayName), false);
  assert.equal(isItemOwner(userAPrivateItem, attackerSpoofUsernameAsName), false);
  assert.equal(isItemOwner(userAPrivateCreatorMatchesUsername, attackerSpoofUsernameAsName), false);
  assert.equal(isItemOwner(legacyUsernameOwnedItem, userA), true);
  assert.equal(isItemOwner(legacyUsernameOwnedItem, attackerSpoofUsernameAsName), false);
  // Display name alone NEVER grants legacy ownership
  assert.equal(isItemOwner(legacyDisplayNameOnlyItem, userA), false);
  assert.equal(isItemOwner(legacyDisplayNameOnlyItem, attackerSpoofDisplayName), false);

  // buildVisibilityWhere assertions
  const whereUserA = buildVisibilityWhere(userA);
  const whereAttacker1 = buildVisibilityWhere(attackerSpoofDisplayName);
  const whereAttacker2 = buildVisibilityWhere(attackerSpoofUsernameAsName);
  const whereBob = buildVisibilityWhere(collaboratorBob);

  assert.equal(matchesPrismaWhere(userAPrivateItem, whereUserA), true);
  assert.equal(matchesPrismaWhere(userAPrivateItem, whereBob), true);
  assert.equal(isItemSharedWith(userAPrivateItem, collaboratorBob), true);

  assert.equal(matchesPrismaWhere(userAPrivateItem, whereAttacker1), false);
  assert.equal(matchesPrismaWhere(userAPrivateItem, whereAttacker2), false);
  assert.equal(matchesPrismaWhere(userAPrivateCreatorMatchesUsername, whereAttacker2), false);
  assert.equal(matchesPrismaWhere(legacyUsernameOwnedItem, whereUserA), true);
  assert.equal(matchesPrismaWhere(legacyUsernameOwnedItem, whereAttacker2), false);
  assert.equal(matchesPrismaWhere(legacyDisplayNameOnlyItem, whereAttacker1), false);

  // =========================================================================
  // 2. Hardened Rate Limiter: Trust Proxy IP Extraction & Bounded Map Cap
  // =========================================================================
  const origVercel = process.env.VERCEL;
  try {
    delete process.env.VERCEL;
    // Spoofed leftmost X-Forwarded-For must NOT override Express req.ip
    const fakeReq = {
      headers: { 'x-forwarded-for': '1.2.3.4, 198.51.100.7' },
      ip: '198.51.100.7',
      socket: { remoteAddress: '10.0.0.1' },
    };
    assert.equal(extractClientIp(fakeReq), '198.51.100.7');

    // On Vercel runtime, authoritative x-real-ip header is respected
    process.env.VERCEL = '1';
    assert.equal(
      extractClientIp({
        headers: { 'x-real-ip': '203.0.113.55', 'x-forwarded-for': '1.1.1.1' },
        ip: '10.0.0.2',
      }),
      '203.0.113.55'
    );
  } finally {
    if (origVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = origVercel;
  }

  const limiter = createRateLimiter({
    windowMs: 60_000,
    max: 2,
    maxEntries: 5,
    skipInTest: false,
  });

  const mockRes = () => ({
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  });

  for (let i = 1; i <= 20; i += 1) {
    let nextCalled = false;
    limiter({ ip: `192.0.2.${i}`, headers: {} }, mockRes(), () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, true);
    assert.ok(
      limiter._hits.size <= 5,
      `Expected rate limiter Map size <= 5, got ${limiter._hits.size}`
    );
  }
  assert.equal(limiter._hits.size, 5);

  // Verify rate limit enforcement (max = 2 -> 3rd hit returns 429)
  const activeIpReq = { ip: '192.0.2.20', headers: {} }; // already has 1 hit
  let secondAllowed = false;
  limiter(activeIpReq, mockRes(), () => {
    secondAllowed = true;
  });
  assert.equal(secondAllowed, true);

  const thirdRes = mockRes();
  let thirdAllowed = false;
  limiter(activeIpReq, thirdRes, () => {
    thirdAllowed = true;
  });
  assert.equal(thirdAllowed, false);
  assert.equal(thirdRes.statusCode, 429);

  // =========================================================================
  // 3. Strict URL Hostname Validation (Fix #10)
  // =========================================================================
  assert.equal(isValidHttpHostname('halo'), false);
  assert.equal(isValidHttpHostname('12345'), false);
  assert.equal(isValidHttpHostname('192.168.1'), false);
  assert.equal(isValidHttpHostname('999.168.1.1'), false);
  assert.equal(isValidHttpHostname('localhost'), true);
  assert.equal(isValidHttpHostname('192.168.1.10'), true);
  assert.equal(isValidHttpHostname('vaultra.my.id'), true);

  for (const invalidInput of ['halo', 'https://catatan', '12345', 'https://12345', 'http://192.168.1']) {
    const res = normalizeAndValidateUrl(invalidInput);
    assert.equal(res.valid, false, `Expected "${invalidInput}" to be rejected`);
  }

  for (const validInput of [
    'example.com',
    'https://drive.google.com/file/d/1AbC',
    'http://localhost:5173/test',
    'http://192.168.1.10:8080',
  ]) {
    const res = normalizeAndValidateUrl(validInput);
    assert.equal(res.valid, true, `Expected "${validInput}" to be accepted`);
  }

  // =========================================================================
  // 4. Case-Safe URL Comparison (Preserving Path, Query & Hash Case)
  // =========================================================================
  assert.notEqual(
    normalizeUrlForComparison('https://drive.google.com/file/d/1AbC'),
    normalizeUrlForComparison('https://drive.google.com/file/d/1abc')
  );
  assert.notEqual(
    normalizeUrlForComparison('https://youtube.com/watch?v=AbCdEfG'),
    normalizeUrlForComparison('https://youtube.com/watch?v=abcdefg')
  );
  assert.equal(
    normalizeUrlForComparison('HTTPS://DRIVE.GOOGLE.COM:443/file/d/1AbC'),
    normalizeUrlForComparison('https://drive.google.com/file/d/1AbC')
  );
  assert.equal(
    normalizeUrlForComparison('drive.google.com/file/d/1AbC'),
    'https://drive.google.com/file/d/1AbC'
  );
  assert.equal(
    normalizeUrlForComparison('HTTP://LOCALHOST:80/'),
    'http://localhost'
  );

  // =========================================================================
  // 5. SharedWith Self-Exclusion & Safe Boundary Truncation (Fix #12)
  // =========================================================================
  assert.deepEqual(
    parseSharedWithList('@Alice, bob, @ALICE, charlie, alice', { excludeUsername: 'Alice' }),
    ['bob', 'charlie']
  );
  assert.equal(
    normalizeSharedWith('@Alice, bob, @charlie', { excludeUsername: '@alice' }),
    'bob,charlie'
  );
  assert.equal(
    normalizeSharedWith('@alice', { excludeUsername: 'alice' }),
    null
  );
  // Never slice mid-username when hitting maxLength
  assert.equal(
    normalizeSharedWith('alpha_user,beta_user,gamma_user', { maxLength: 21 }),
    'alpha_user,beta_user'
  );

  // =========================================================================
  // 6. JWT Password Signature, Live DB Session & Initial Admin Restrictions
  // =========================================================================
  const hashV1 = '$2b$10$MBwPC9BT/J6T9bJfEfUcNu4.3k5Aegp5ra4Fd7OKbQzyPwgyeOPbS';
  const hashV2 = '$2b$10$XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXNewHash99';
  assert.notEqual(computePasswordSig(hashV1), computePasswordSig(hashV2));

  const tokenV1 = signToken(
    { id: 10, username: 'budi', name: 'Budi', role: 'user', isInitial: false },
    hashV1
  );
  const decodedV1 = jwt.verify(tokenV1, getJwtSecret());
  assert.equal(decodedV1.pwdSig, computePasswordSig(hashV1));

  const origGlobalPrisma = globalThis.__vaultraPrisma;
  const origDbUrl = process.env.DATABASE_URL;
  try {
    process.env.DATABASE_URL = origDbUrl || 'postgresql://mock:mock@localhost:5432/vaultra_test';

    let mockUsersById = new Map([
      [
        10,
        {
          id: 10,
          username: 'budi',
          name: 'Budi Updated Name',
          password: hashV1,
          role: 'user',
          isInitial: false,
        },
      ],
      [
        1,
        {
          id: 1,
          username: 'admin',
          name: 'Administrator (Seed)',
          password: hashV1,
          role: 'admin',
          isInitial: true,
        },
      ],
    ]);

    let createdBatchRows = null;
    globalThis.__vaultraPrisma = {
      user: {
        findUnique: async ({ where }) => mockUsersById.get(where.id) || null,
        findMany: async ({ where }) => {
          const requested = new Set(where?.username?.in || []);
          return Array.from(mockUsersById.values())
            .filter((u) => requested.has(u.username) && (where.isInitial === undefined || u.isInitial === where.isInitial))
            .map((u) => ({ username: u.username }));
        },
      },
      item: {
        createMany: async ({ data }) => {
          createdBatchRows = data;
          return { count: data.length };
        },
      },
      quickLink: {
        create: async ({ data }) => ({ id: 501, ...data }),
        findUnique: async ({ where }) =>
          where.id === 2
            ? { id: 2, content: 'Catatan publik Budi', userId: 10, isPrivate: false }
            : null,
        update: async ({ where, data }) => ({ id: where.id, userId: 10, ...data }),
      },
    };

    // 6a. Live user resolution returns fresh DB name (not stale JWT name)
    const liveBudi = await resolveLiveUserFromToken(tokenV1);
    assert.equal(liveBudi.name, 'Budi Updated Name');

    // 6b. Password change / admin password reset immediately invalidates tokenV1
    mockUsersById.set(10, { ...mockUsersById.get(10), password: hashV2 });
    const afterReset = await resolveLiveUserFromToken(tokenV1);
    assert.equal(afterReset, null);

    // Restore hashV1, then test deleted user invalidation
    mockUsersById.delete(10);
    assert.equal(await resolveLiveUserFromToken(tokenV1), null);

    // Put Budi back with hashV2 and test initial seed admin restriction
    mockUsersById.set(10, {
      id: 10,
      username: 'budi',
      name: 'Budi',
      password: hashV2,
      role: 'user',
      isInitial: false,
    });

    const seedToken = signToken(mockUsersById.get(1), hashV1);

    // optionalAuth MUST leave req.user = null for isInitial seed admin
    const optReq = { headers: { authorization: `Bearer ${seedToken}` } };
    await new Promise((resolve, reject) =>
      optionalAuth(optReq, mockRes(), (err) => (err ? reject(err) : resolve()))
    );
    assert.equal(optReq.user, null);

    // requireAuth MUST block isInitial seed admin with 403
    const reqBlocked = { headers: { authorization: `Bearer ${seedToken}` } };
    const resBlocked = mockRes();
    let nextBlocked = false;
    await requireAuth(reqBlocked, resBlocked, () => {
      nextBlocked = true;
    });
    assert.equal(nextBlocked, false);
    assert.equal(resBlocked.statusCode, 403);

    // requireAuthAllowInitial + requireAdminAllowInitial MUST allow seed admin (for /me & /replace-initial-admin)
    const reqAllowed = { headers: { authorization: `Bearer ${seedToken}` } };
    const resAllowed = mockRes();
    let nextAllowed = false;
    await requireAuthAllowInitial(reqAllowed, resAllowed, () => {
      requireAdminAllowInitial(reqAllowed, resAllowed, () => {
        nextAllowed = true;
      });
    });
    assert.equal(nextAllowed, true);
    assert.equal(reqAllowed.user.isInitial, true);

    // Standard requireAdmin blocks req.user.isInitial === true
    const resAdminBlocked = mockRes();
    let adminNext = false;
    requireAdmin(reqAllowed, resAdminBlocked, () => {
      adminNext = true;
    });
    assert.equal(adminNext, false);
    assert.equal(resAdminBlocked.statusCode, 403);

    // 6c. Batch Import endpoint unit verification (single createMany, verified sharedWith, invalid URL rejection)
    const ownerUser = { id: 99, username: 'rina', name: 'Rina', role: 'user', isInitial: false };
    const importReq = {
      user: ownerUser,
      body: {
        items: [
          {
            title: 'Valid Private Link',
            url: 'drive.google.com/file/d/1AbCdEf',
            isPrivate: true,
            sharedWith: '@rina, @budi, @ghost_nonexistent, @admin',
          },
          {
            title: 'Invalid Single Word URL',
            url: 'catatan',
            isPrivate: false,
          },
        ],
      },
    };
    const importRes = mockRes();
    await importItemsBatch(importReq, importRes, (err) => {
      throw err;
    });
    assert.equal(importRes.statusCode, 201);
    assert.deepEqual(importRes.body, { importedCount: 1, failedCount: 1 });
    assert.equal(createdBatchRows.length, 1);
    assert.equal(createdBatchRows[0].url, 'https://drive.google.com/file/d/1AbCdEf');
    // Self (@rina), nonexistent (@ghost_nonexistent), and initial seed (@admin) are all excluded; only @budi remains
    assert.equal(createdBatchRows[0].sharedWith, 'budi');

    // =========================================================================
    // 7. QuickLink Public vs Private Visibility & Authorization Matrix
    // =========================================================================
    const qlAdmin = { id: 1, username: 'admin_real', role: 'admin', isInitial: false };
    const qlUserA = { id: 10, username: 'budi', role: 'user', isInitial: false };
    const qlUserB = { id: 20, username: 'siti', role: 'user', isInitial: false };

    const guestPublicNote = { id: 1, content: 'Catatan publik tamu', userId: null, isPrivate: false };
    const userAPublicNote = { id: 2, content: 'Catatan publik Budi', userId: 10, isPrivate: false };
    const userAPrivateNote = { id: 3, content: 'Catatan privat Budi', userId: 10, isPrivate: true };
    const legacyAdminNote = { id: 4, content: 'Catatan legacy', userId: null, isPrivate: true };

    const qlWhereGuest = buildQuickLinkVisibilityWhere(null);
    const qlWhereUserA = buildQuickLinkVisibilityWhere(qlUserA);
    const qlWhereUserB = buildQuickLinkVisibilityWhere(qlUserB);
    const qlWhereAdmin = buildQuickLinkVisibilityWhere(qlAdmin);

    // Guest sees public notes only
    assert.equal(matchesPrismaWhere(guestPublicNote, qlWhereGuest), true);
    assert.equal(matchesPrismaWhere(userAPublicNote, qlWhereGuest), true);
    assert.equal(matchesPrismaWhere(userAPrivateNote, qlWhereGuest), false);
    assert.equal(matchesPrismaWhere(legacyAdminNote, qlWhereGuest), false);

    // User A sees public notes + own private notes (never legacy admin-only private notes)
    assert.equal(matchesPrismaWhere(guestPublicNote, qlWhereUserA), true);
    assert.equal(matchesPrismaWhere(userAPublicNote, qlWhereUserA), true);
    assert.equal(matchesPrismaWhere(userAPrivateNote, qlWhereUserA), true);
    assert.equal(matchesPrismaWhere(legacyAdminNote, qlWhereUserA), false);

    // User B sees public notes only, NEVER User A's private note
    assert.equal(matchesPrismaWhere(guestPublicNote, qlWhereUserB), true);
    assert.equal(matchesPrismaWhere(userAPublicNote, qlWhereUserB), true);
    assert.equal(matchesPrismaWhere(userAPrivateNote, qlWhereUserB), false);
    assert.equal(matchesPrismaWhere(legacyAdminNote, qlWhereUserB), false);

    // Admin sees public notes + legacy userId=null rows, NOT other users' private notes
    assert.equal(matchesPrismaWhere(guestPublicNote, qlWhereAdmin), true);
    assert.equal(matchesPrismaWhere(userAPublicNote, qlWhereAdmin), true);
    assert.equal(matchesPrismaWhere(legacyAdminNote, qlWhereAdmin), true);
    assert.equal(matchesPrismaWhere(userAPrivateNote, qlWhereAdmin), false);

    // Management permissions (edit/delete)
    assert.equal(canManageQuickLink(guestPublicNote, null), false);
    assert.equal(canManageQuickLink(guestPublicNote, qlUserA), false);
    assert.equal(canManageQuickLink(guestPublicNote, qlAdmin), true);
    assert.equal(canManageQuickLink(userAPublicNote, qlUserA), true);
    assert.equal(canManageQuickLink(userAPublicNote, qlUserB), false);
    assert.equal(canManageQuickLink(userAPublicNote, qlAdmin), true);
    assert.equal(canManageQuickLink(userAPrivateNote, qlUserA), true);
    assert.equal(canManageQuickLink(userAPrivateNote, qlUserB), false);
    assert.equal(canManageQuickLink(userAPrivateNote, qlAdmin), false);
    assert.equal(canManageQuickLink(legacyAdminNote, qlAdmin), true);
    assert.equal(canManageQuickLink(legacyAdminNote, qlUserA), false);

    // createQuickLink: guest can create public note, rejected with 401 when requesting isPrivate=true
    const guestPrivateRes = mockRes();
    await createQuickLink(
      { user: null, body: { content: 'Rahasia tamu', isPrivate: true } },
      guestPrivateRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(guestPrivateRes.statusCode, 401);

    const guestPublicRes = mockRes();
    await createQuickLink(
      { user: null, body: { content: 'Catatan publik dari tamu' } },
      guestPublicRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(guestPublicRes.statusCode, 201);
    assert.equal(guestPublicRes.body.userId, null);
    assert.equal(guestPublicRes.body.isPrivate, false);

    // Privacy toggle guard: only owner (or admin for userId=null) can flip isPrivate
    assert.equal(canChangeQuickLinkPrivacy(userAPublicNote, qlUserA), true);
    assert.equal(canChangeQuickLinkPrivacy(userAPublicNote, qlAdmin), false);
    assert.equal(canChangeQuickLinkPrivacy(userAPublicNote, qlUserB), false);
    assert.equal(canChangeQuickLinkPrivacy(guestPublicNote, qlAdmin), true);
    assert.equal(canChangeQuickLinkPrivacy(guestPublicNote, qlUserA), false);
    assert.equal(canChangeQuickLinkPrivacy(guestPublicNote, null), false);

    // Admin cannot flip another user's public note to private (403), but can moderate its content (200)
    const adminFlipPrivacyRes = mockRes();
    await updateQuickLink(
      { user: qlAdmin, params: { id: '2' }, body: { content: 'Moderated', isPrivate: true } },
      adminFlipPrivacyRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(adminFlipPrivacyRes.statusCode, 403);

    const adminModerateContentRes = mockRes();
    await updateQuickLink(
      { user: qlAdmin, params: { id: '2' }, body: { content: 'Moderated text' } },
      adminModerateContentRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(adminModerateContentRes.statusCode, 200);
    assert.equal(adminModerateContentRes.body.content, 'Moderated text');
    assert.equal(adminModerateContentRes.body.isPrivate, false);
  } finally {
    globalThis.__vaultraPrisma = origGlobalPrisma;
    if (origDbUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = origDbUrl;
  }

  console.log('[PASS] All backend logic audit & security remediation tests passed!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
