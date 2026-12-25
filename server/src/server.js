const express = require('express');
const cors = require('cors');
const { loadEnv } = require('./config/loadEnv');

loadEnv();

const prisma = require('./prisma');
const itemRoutes = require('./routes/itemRoutes');
const authRoutes = require('./routes/authRoutes');
const quickLinkRoutes = require('./routes/quickLinkRoutes');
const groupRoutes = require('./routes/groupRoutes');
const fileNoteRoutes = require('./routes/fileNoteRoutes');
const errorHandler = require('./middlewares/errorHandler');
const { ensureTablesExist } = require('./config/initDb');

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 5000;

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Strict CORS allowlist (no wildcard *.vercel.app for arbitrary third-party sites)
const allowedOrigins = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'http://localhost:5175',
  'http://127.0.0.1:5175',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'https://vaultra.my.id',
  'https://www.vaultra.my.id',
]);

if (process.env.FRONTEND_URL) {
  process.env.FRONTEND_URL.split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)
    .forEach((origin) => allowedOrigins.add(origin));
}

if (process.env.VERCEL_URL) {
  const vercelOrigin = `https://${process.env.VERCEL_URL.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;
  allowedOrigins.add(vercelOrigin);
}

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (same-origin, curl, mobile, serverless internal)
      if (!origin) return callback(null, true);
      const normalizedOrigin = origin.replace(/\/+$/, '');
      if (
        allowedOrigins.has(normalizedOrigin) ||
        /^http:\/\/(localhost|127\.0\.0\.1):(517\d|518\d|3000)$/.test(normalizedOrigin) ||
        /^https:\/\/vaultra(-[a-z0-9-]+)?\.vercel\.app$/i.test(normalizedOrigin)
      ) {
        return callback(null, true);
      }
      const corsErr = new Error('Not allowed by CORS');
      corsErr.statusCode = 403;
      return callback(corsErr);
    },
    credentials: true,
    exposedHeaders: ['X-Server-Time', 'Date'],
  })
);

// Stamp authoritative server epoch (ms) right as headers flush (avoids DB/cold-start lag pollution)
app.use((req, res, next) => {
  const originalWriteHead = res.writeHead.bind(res);
  res.writeHead = (...args) => {
    if (!res.headersSent) {
      try {
        res.setHeader('X-Server-Time', String(Date.now()));
      } catch {
        // Ignore if headers are immutable
      }
    }
    return originalWriteHead(...args);
  };
  next();
});

app.use(express.json({ limit: '1mb' }));

if (process.env.NODE_ENV !== 'test') {
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });
}

// Ultra-lightweight authoritative clock endpoint (zero DB round-trip)
app.get('/api/time', (req, res) => {
  const nowMs = Date.now();
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  return res.status(200).json({
    serverEpochMs: nowMs,
    timestamp: new Date(nowMs).toISOString(),
  });
});

// Diagnostic Health Check Endpoint (always responds HTTP 200 JSON)
app.get('/api/health', async (req, res) => {
  const dbConfigured = prisma.isDatabaseConfigured();
  let dbConnected = false;
  let dbError = null;

  if (dbConfigured) {
    try {
      await prisma.$queryRawUnsafe('SELECT 1');
      dbConnected = true;
    } catch (err) {
      const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
      dbError = isProd
        ? 'Database connection failed'
        : err && err.message
          ? err.message
          : 'Database connection failed';
    }
  }

  const nowMs = Date.now();
  return res.status(200).json({
    status: dbConfigured && dbConnected ? 'ok' : 'degraded',
    dbConfigured,
    dbConnected,
    ...(dbError ? { error: dbError } : {}),
    serverEpochMs: nowMs,
    timestamp: new Date(nowMs).toISOString(),
  });
});

// Guard database configuration and initialize schema lazily before API resource routes
app.use(async (req, res, next) => {
  if (!prisma.isDatabaseConfigured()) {
    return res.status(503).json({
      error: 'Konfigurasi DATABASE_URL belum disetel pada environment server.',
    });
  }

  try {
    await ensureTablesExist();
    return next();
  } catch (err) {
    return next(err);
  }
});

// Mount Resource Routes
app.use('/api/items', itemRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/quick-links', quickLinkRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/files', fileNoteRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: `Cannot ${req.method} ${req.originalUrl}` });
});

// Centralized Error Handling Middleware
app.use(errorHandler);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Vaultra backend server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
