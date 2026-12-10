const assert = require('node:assert/strict');
const {
  LIMITS,
  parsePositiveId,
  toBoolean,
  validateUsername,
  validatePassword,
  normalizeAndValidateUrl,
  parsePaginationQuery,
  parseSharedWithList,
  normalizeSharedWith,
} = require('../src/utils/validators');
const { getJwtSecret } = require('../src/middlewares/auth');

// 1. parsePositiveId
assert.equal(parsePositiveId('42'), 42);
assert.equal(parsePositiveId(7), 7);
assert.equal(parsePositiveId('0'), null);
assert.equal(parsePositiveId('-3'), null);
assert.equal(parsePositiveId('12abc'), null);
assert.equal(parsePositiveId(null), null);

// 2. toBoolean
assert.equal(toBoolean(true), true);
assert.equal(toBoolean('true'), true);
assert.equal(toBoolean('TRUE'), true);
assert.equal(toBoolean('false'), false);
assert.equal(toBoolean(false), false);

// 3. validateUsername
assert.equal(validateUsername('ade.781').valid, true);
assert.equal(validateUsername('Ade_781').value, 'ade_781');
assert.equal(validateUsername('ab').valid, false);
assert.equal(validateUsername('admin').valid, false);
assert.equal(validateUsername('admin', { allowAdmin: true }).valid, true);
assert.equal(validateUsername('bad user!').valid, false);

// 4. validatePassword
assert.equal(validatePassword('12345').valid, false);
assert.equal(validatePassword('123456').valid, true);
assert.equal(validatePassword('a'.repeat(129)).valid, false);

// 5. normalizeAndValidateUrl
assert.equal(normalizeAndValidateUrl('https://drive.google.com/file/1').valid, true);
assert.equal(normalizeAndValidateUrl('example.com/docs').value, 'https://example.com/docs');
assert.equal(normalizeAndValidateUrl('javascript:alert(1)').valid, false);
assert.equal(normalizeAndValidateUrl('data:text/html,hi').valid, false);
assert.equal(normalizeAndValidateUrl('ftp://files.example.com').valid, false);
assert.equal(normalizeAndValidateUrl('https://example.com/' + 'a'.repeat(2050)).valid, false);

// 6. parsePaginationQuery
assert.equal(parsePaginationQuery({}), null);
assert.deepEqual(parsePaginationQuery({ paginated: '1' }), { limit: 24, offset: 0 });
assert.deepEqual(parsePaginationQuery({ limit: '500', offset: '10' }), { limit: 100, offset: 10 });
assert.deepEqual(parsePaginationQuery({ limit: '0', offset: '-5' }), { limit: 1, offset: 0 });

// 7. Production JWT_SECRET fail-fast check
const origNodeEnv = process.env.NODE_ENV;
const origSecret = process.env.JWT_SECRET;
const origVercel = process.env.VERCEL;
try {
  process.env.NODE_ENV = 'production';
  delete process.env.JWT_SECRET;
  delete process.env.VERCEL;
  assert.throws(() => getJwtSecret(), /JWT_SECRET/);

  process.env.JWT_SECRET = 'test_secret_value';
  assert.equal(getJwtSecret(), 'test_secret_value');
} finally {
  if (origNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = origNodeEnv;
  if (origSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = origSecret;
  if (origVercel === undefined) delete process.env.VERCEL;
  else process.env.VERCEL = origVercel;
}

// 8. parseSharedWithList & normalizeSharedWith
assert.equal(LIMITS.SHARED_WITH_MAX, 360);
assert.equal(LIMITS.SHARED_WITH_MAX_USERS, 10);

assert.deepEqual(parseSharedWithList('@Ade7, budi , @@SITI, , '), ['ade7', 'budi', 'siti']);
assert.deepEqual(parseSharedWithList('budi, ade7, BUDI, @ade7, siti'), ['budi', 'ade7', 'siti']);
assert.deepEqual(parseSharedWithList(['@Ade7', 'budi', 'siti, BUDI', '  ']), ['ade7', 'budi', 'siti']);
assert.deepEqual(
  parseSharedWithList('valid.user, bad user!, x$y, ' + 'a'.repeat(31) + ', ok_1-2'),
  ['valid.user', 'ok_1-2']
);
assert.deepEqual(
  parseSharedWithList('u1,u2,u3,u4,u5,u6,u7,u8,u9,u10,u11,u12'),
  ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8', 'u9', 'u10']
);
assert.deepEqual(parseSharedWithList(''), []);
assert.deepEqual(parseSharedWithList(null), []);
assert.deepEqual(parseSharedWithList(undefined), []);
assert.deepEqual(parseSharedWithList([]), []);

assert.equal(normalizeSharedWith('@Ade7, budi, @BUDI, siti'), 'ade7,budi,siti');
assert.equal(normalizeSharedWith(['@Ade7', 'budi']), 'ade7,budi');
assert.equal(normalizeSharedWith(''), null);
assert.equal(normalizeSharedWith('   , @@@ , bad user! '), null);
assert.equal(normalizeSharedWith(null), null);
assert.equal(normalizeSharedWith([]), null);

console.log('[PASS] All server validator & auth security unit assertions passed!');
