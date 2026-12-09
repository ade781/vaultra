const jwt = require('jsonwebtoken');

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

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role || 'user',
      isInitial: Boolean(user.isInitial),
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

function optionalAuth(req, _res, next) {
  req.user = null;
  const token = extractBearerToken(req);
  if (!token) return next();

  try {
    req.user = jwt.verify(token, getJwtSecret());
  } catch {
    req.user = null;
  }
  return next();
}

function requireAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Autentikasi diperlukan. Silakan masuk terlebih dahulu.' });
  }

  try {
    req.user = jwt.verify(token, getJwtSecret());
    return next();
  } catch (err) {
    if (err && err.statusCode === 500) return next(err);
    return res.status(401).json({ error: 'Sesi kedaluwarsa atau token tidak valid' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Akses ditolak: Hanya administrator yang diizinkan.' });
  }
  return next();
}

module.exports = {
  getJwtSecret,
  signToken,
  optionalAuth,
  requireAuth,
  requireAdmin,
};
