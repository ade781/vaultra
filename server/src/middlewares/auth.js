const jwt = require('jsonwebtoken');
const prisma = require('../prisma');

const DEV_FALLBACK_SECRET = 'vaultra_jwt_secret_wood_key_2026';

function isProductionRuntime() {
  return process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
}

function getJwtSecret() {
  const configured = typeof process.env.JWT_SECRET === 'string' ? process.env.JWT_SECRET.trim() : '';
  if (configured) return configured;

  if (isProductionRuntime()) {
    const err = new Error('Konfigurasi JWT_SECRET wajib disetel pada environment produksi.');
    err.statusCode = 500;
    throw err;
  }

  // shortcut: local development fallback only; production always fails fast above
  return DEV_FALLBACK_SECRET;
}

function computePasswordSig(passwordHash) {
  if (typeof passwordHash === 'string' && passwordHash.length > 0) {
    return passwordHash.slice(-12);
  }
  return '';
}

function signToken(user, explicitPasswordHash) {
  const pwdSig = computePasswordSig(
    explicitPasswordHash !== undefined ? explicitPasswordHash : user?.password
  );
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role || 'user',
      isInitial: Boolean(user.isInitial),
      pwdSig,
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

function extractBearerToken(req) {
  const authHeader = req.headers?.authorization;
  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token || null;
}

async function resolveLiveUserFromToken(token) {
  if (!token) return null;

  let payload;
  try {
    payload = jwt.verify(token, getJwtSecret());
  } catch (err) {
    if (err && err.statusCode === 500) throw err;
    return null;
  }

  const userId = Number(payload?.id);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return null;
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
  });
  if (!dbUser) {
    return null;
  }

  const expectedSig = computePasswordSig(dbUser.password);
  if (expectedSig && payload.pwdSig !== expectedSig) {
    return null;
  }

  return {
    id: dbUser.id,
    username: dbUser.username,
    name: dbUser.name,
    role: dbUser.role || 'user',
    isInitial: Boolean(dbUser.isInitial),
  };
}

async function optionalAuth(req, _res, next) {
  req.user = null;
  const token = extractBearerToken(req);
  if (!token) return next();

  try {
    const liveUser = await resolveLiveUserFromToken(token);
    if (liveUser && !liveUser.isInitial) {
      req.user = liveUser;
    }
    return next();
  } catch (err) {
    if (err && err.statusCode === 500) return next(err);
    req.user = null;
    return next();
  }
}

async function authenticateRequest(req, res, next, { allowInitial = false } = {}) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Autentikasi diperlukan. Silakan masuk terlebih dahulu.' });
  }

  try {
    const liveUser = await resolveLiveUserFromToken(token);
    if (!liveUser) {
      return res.status(401).json({
        error: 'Sesi kedaluwarsa atau akun sudah tidak aktif. Silakan masuk kembali.',
      });
    }

    if (!allowInitial && liveUser.isInitial) {
      return res.status(403).json({
        error: 'Akun admin awal harus diganti terlebih dahulu sebelum mengakses fitur ini.',
      });
    }

    req.user = liveUser;
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireAuth(req, res, next) {
  return authenticateRequest(req, res, next, { allowInitial: false });
}

function requireAuthAllowInitial(req, res, next) {
  return authenticateRequest(req, res, next, { allowInitial: true });
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Akses ditolak: Hanya administrator yang diizinkan.' });
  }
  if (req.user.isInitial) {
    return res.status(403).json({
      error: 'Akun admin awal harus diganti terlebih dahulu sebelum mengakses fitur ini.',
    });
  }
  return next();
}

function requireAdminAllowInitial(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Akses ditolak: Hanya administrator yang diizinkan.' });
  }
  return next();
}

module.exports = {
  getJwtSecret,
  computePasswordSig,
  signToken,
  extractBearerToken,
  resolveLiveUserFromToken,
  optionalAuth,
  requireAuth,
  requireAuthAllowInitial,
  requireAdmin,
  requireAdminAllowInitial,
};
