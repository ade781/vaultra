const MAX_TRACKED_IPS = 2000;

function extractClientIp(req) {
  if (
    process.env.VERCEL &&
    typeof req?.headers?.['x-real-ip'] === 'string' &&
    req.headers['x-real-ip'].trim()
  ) {
    return req.headers['x-real-ip'].trim();
  }
  return req?.ip || req?.socket?.remoteAddress || 'unknown';
}

// shortcut: in-memory per-instance rate limiter; upgrade to Redis/Upstash if running multi-region high traffic
function createRateLimiter({
  windowMs,
  max,
  message,
  maxEntries = MAX_TRACKED_IPS,
  skipInTest = true,
}) {
  const hits = new Map();

  function rateLimitMiddleware(req, res, next) {
    if (skipInTest && process.env.NODE_ENV === 'test') return next();

    const now = Date.now();
    const clientIp = extractClientIp(req);

    let entry = hits.get(clientIp);
    if (!entry || now > entry.resetAt) {
      if (entry) hits.delete(clientIp);
      entry = { count: 1, resetAt: now + windowMs };
      hits.set(clientIp, entry);

      if (hits.size > maxEntries) {
        for (const [key, val] of hits) {
          if (now > val.resetAt) hits.delete(key);
        }
        while (hits.size > maxEntries) {
          const oldestKey = hits.keys().next().value;
          if (oldestKey === undefined) break;
          hits.delete(oldestKey);
        }
      }
      return next();
    }

    // Refresh insertion order on hit so active keys stay recent and Map remains bounded O(1)
    hits.delete(clientIp);
    entry.count += 1;
    hits.set(clientIp, entry);

    if (entry.count > max) {
      const retrySec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      return res.status(429).json({
        error: message || 'Terlalu banyak permintaan. Coba lagi beberapa saat lagi.',
      });
    }

    return next();
  }

  rateLimitMiddleware._hits = hits;
  return rateLimitMiddleware;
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
  MAX_TRACKED_IPS,
  extractClientIp,
  createRateLimiter,
  authRateLimit,
  writeRateLimit,
};
