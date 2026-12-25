const assert = require('node:assert/strict');
const path = require('node:path');

process.env.NODE_ENV = 'test';

const {
  validateGroupName,
  validateGroupPassword,
  normalizeGroupCode,
  evaluateVisibilitySelection,
  canViewGroupScopedRecord,
  canManageGroupScopedRecord,
  buildGroupScopedFilter,
} = require('../src/services/groupAccess');

const {
  UPLOAD_DIR,
  MAX_FILE_SIZE,
  isBlockedFilename,
  isPreviewableMime,
  sanitizeOriginalName,
  buildContentDisposition,
  resolveSafePath,
} = require('../src/config/fileStorage');

function run() {
  // 1. Group name & password validation
  assert.ok(validateGroupName('').error);
  assert.ok(validateGroupName('   ').error);
  assert.equal(validateGroupName('  Tim Desain  ').value, 'Tim Desain');
  assert.ok(validateGroupPassword('12345').error, 'Password < 6 chars must fail');
  assert.equal(validateGroupPassword('123456').value, '123456');
  assert.ok(validateGroupPassword('x'.repeat(129)).error);

  // 2. Group code slug normalization
  assert.equal(normalizeGroupCode('Tim Desain & Produk!'), 'tim-desain-produk');
  assert.equal(normalizeGroupCode('Any', 'Custom_Code 01'), 'custom-code-01');

  // 3. Visibility selection rules
  const userA = { id: 10, username: 'alice', role: 'user' };
  const admin = { id: 1, username: 'admin', role: 'admin' };

  assert.equal(evaluateVisibilitySelection({ isPrivate: false, groupId: null, authUser: null }).isPrivate, false);
  assert.equal(evaluateVisibilitySelection({ isPrivate: true, groupId: null, authUser: null }).status, 401);
  assert.equal(evaluateVisibilitySelection({ isPrivate: false, groupId: 5, authUser: null }).status, 401);

  const memberNoCreate = { id: 5, isOwner: false, isMember: true, canCreate: false, canManageAll: false };
  const memberCanCreate = { id: 5, isOwner: false, isMember: true, canCreate: true, canManageAll: false };
  const outsider = { id: 5, isOwner: false, isMember: false, canCreate: false, canManageAll: false };

  assert.equal(evaluateVisibilitySelection({ isPrivate: false, groupId: 5, authUser: userA, targetGroup: outsider }).status, 403);
  assert.equal(evaluateVisibilitySelection({ isPrivate: false, groupId: 5, authUser: userA, targetGroup: memberNoCreate, isMovingToGroup: true }).status, 403);
  assert.deepEqual(
    evaluateVisibilitySelection({ isPrivate: false, groupId: 5, authUser: userA, targetGroup: memberNoCreate, isMovingToGroup: false }),
    { isPrivate: false, groupId: 5 }
  );
  assert.deepEqual(
    evaluateVisibilitySelection({ isPrivate: true, groupId: 5, authUser: userA, targetGroup: memberCanCreate, isMovingToGroup: true }),
    { isPrivate: false, groupId: 5 }
  );

  // 4. View & manage permissions inside group
  const groupItem = { id: 99, isPrivate: false, groupId: 5 };
  assert.equal(canViewGroupScopedRecord({ record: groupItem, ownerId: 20, authUser: null, groupAccess: null }), false);
  assert.equal(canViewGroupScopedRecord({ record: groupItem, ownerId: 20, authUser: userA, groupAccess: outsider }), false);
  assert.equal(canViewGroupScopedRecord({ record: groupItem, ownerId: 20, authUser: userA, groupAccess: memberCanCreate }), true);
  assert.equal(canViewGroupScopedRecord({ record: groupItem, ownerId: 20, authUser: admin, groupAccess: null }), true);

  assert.equal(canManageGroupScopedRecord({ record: groupItem, ownerId: 20, authUser: userA, groupAccess: memberCanCreate }), false);
  assert.equal(
    canManageGroupScopedRecord({
      record: groupItem,
      ownerId: 20,
      authUser: userA,
      groupAccess: { ...memberCanCreate, canManageAll: true },
    }),
    true
  );
  assert.equal(
    canManageGroupScopedRecord({
      record: groupItem,
      ownerId: 20,
      authUser: userA,
      groupAccess: { ...memberNoCreate, isOwner: true },
    }),
    true
  );
  assert.equal(canManageGroupScopedRecord({ record: groupItem, ownerId: 20, authUser: admin, groupAccess: null }), true);

  // 5. Group filter validation
  assert.deepEqual(buildGroupScopedFilter('', [5, 7], false), { filterGroupId: null, forbidden: false });
  assert.equal(buildGroupScopedFilter('abc', [5, 7], false).invalid, true);
  assert.equal(buildGroupScopedFilter('9', [5, 7], false).forbidden, true);
  assert.deepEqual(buildGroupScopedFilter('5', [5, 7], false), { filterGroupId: 5, forbidden: false });
  assert.deepEqual(buildGroupScopedFilter('9', [], true), { filterGroupId: 9, forbidden: false });

  // 6. File storage security guards
  assert.equal(MAX_FILE_SIZE, 25 * 1024 * 1024);
  for (const dangerous of ['virus.exe', 'shell.SH', 'run.bat', 'page.html', 'xss.svg', 'code.php', 'a.js', '']) {
    assert.equal(isBlockedFilename(dangerous), true, `Expected blocked: ${dangerous}`);
  }
  for (const safe of ['laporan.pdf', 'foto.png', 'arsip.zip', 'catatan.txt', 'data.xlsx', 'presentasi.pptx']) {
    assert.equal(isBlockedFilename(safe), false, `Expected allowed: ${safe}`);
  }

  assert.equal(isPreviewableMime('image/png'), true);
  assert.equal(isPreviewableMime('application/pdf'), true);
  assert.equal(isPreviewableMime('image/svg+xml'), false);
  assert.equal(isPreviewableMime('text/html'), false);

  assert.equal(sanitizeOriginalName('../../etc/passwd'), 'passwd');
  assert.ok(!buildContentDisposition('bad\r\n"name.pdf').includes('\r'));
  assert.ok(buildContentDisposition('foto.png', { inline: true }).startsWith('inline;'));
  assert.ok(buildContentDisposition('arsip.zip', { inline: false }).startsWith('attachment;'));

  assert.equal(resolveSafePath('../secret.txt'), null);
  assert.equal(resolveSafePath('sub/file.pdf'), null);
  assert.equal(resolveSafePath('a\\b.pdf'), null);
  assert.equal(resolveSafePath('uuid-1234.pdf'), path.resolve(UPLOAD_DIR, 'uuid-1234.pdf'));

  console.log('[PASS] All group access & file storage security unit tests passed!');
}

run();
