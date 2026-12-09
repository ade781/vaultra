// shortcut: in-memory per-instance rate limiter; upgrade to Redis/Upstash if running multi-region high traffic
function createRateLimiter({ windowMs, max, message }) {
  const hits = new Map();

  return function rateLimitMiddleware(req, res, next) {
    if (process.env.NODE_ENV === 'test') return next();

    const now = Date.now();
    const forwarded = req.headers['x-forwarded-for'];
    const clientIp =
      (typeof forwarded === 'string' && forwarded.split(',')[0].trim()) ||
      req.ip ||
      req.socket?.remoteAddress ||
      'unknown';

    let entry = hits.get(clientIp);
    if (!entry || now > entry.resetAt) {
      entry = { count: 1, resetAt: now + windowMs };
      hits.set(clientIp, entry);
      if (hits.size > 2000) {
        for (const [key, val] of hits) {
          if (now > val.resetAt) hits.delete(key);
        }
      }
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      const retrySec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      return res.status(429).json({
        error: message || 'Terlalu banyak permintaan. Coba lagi beberapa saat lagi.',
      });
    }

    return next();
  };
}

const authRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Terlalu banyak percobaan autentikasi. Tunggu beberapa menit sebelum mencoba lagi.',
});

const writeRateLimit = createRateLimiter({
  windowMs: 60 * 1000,
  max: 90,
  message: 'Terlalu banyak operasi tulis dalam waktu singkat. Coba lagi sebentar lagi.',
});

module.exports = {
  createRateLimiter,
  authRateLimit,
  writeRateLimit,
};
