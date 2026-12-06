const path = require('path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Load local environment files only outside Vercel runtime
if (!process.env.VERCEL) {
  const nodeEnv = process.env.NODE_ENV || 'development';
  dotenv.config({ path: path.resolve(__dirname, '../.env') });
  dotenv.config({ path: path.resolve(__dirname, `../.env.${nodeEnv}`) });
  dotenv.config();
}

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'vaultra_jwt_secret_wood_key_2026';
}

const prisma = require('./prisma');
const itemRoutes = require('./routes/itemRoutes');
const authRoutes = require('./routes/authRoutes');
const quickLinkRoutes = require('./routes/quickLinkRoutes');
const errorHandler = require('./middlewares/errorHandler');
const { ensureTablesExist } = require('./config/initDb');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend Vite client and deployed domains (Vercel, custom domain)
const allowedOrigins = [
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
];

if (process.env.FRONTEND_URL) {
  const extraOrigins = process.env.FRONTEND_URL.split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  allowedOrigins.push(...extraOrigins);
}

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (curl, mobile, serverless internal)
      if (!origin) return callback(null, true);
      const normalizedOrigin = origin.replace(/\/+$/, '');
      if (
        allowedOrigins.includes(normalizedOrigin) ||
        /^http:\/\/(localhost|127\.0\.0\.1):(517\d|518\d|3000)$/.test(normalizedOrigin) ||
        /^https:\/\/([a-zA-Z0-9-]+\.)+vercel\.app$/.test(normalizedOrigin)
      ) {
        return callback(null, true);
      }
      const corsErr = new Error('Not allowed by CORS');
      corsErr.statusCode = 403;
      return callback(corsErr);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));

// Request logger
if (process.env.NODE_ENV !== 'test') {
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });
}

// Diagnostic Health Check Endpoint (always responds HTTP 200 JSON, never crashes 500)
app.get('/api/health', async (req, res) => {
  const dbConfigured = prisma.isDatabaseConfigured();
  let dbConnected = false;
  let dbError = null;

  if (dbConfigured) {
    try {
      await prisma.$queryRawUnsafe('SELECT 1');
      dbConnected = true;
    } catch (err) {
      dbError = err && err.message ? err.message : 'Database connection failed';
    }
  }

  return res.status(200).json({
    status: dbConfigured && dbConnected ? 'ok' : 'degraded',
    dbConfigured,
    dbConnected,
    ...(dbError ? { error: dbError } : {}),
    timestamp: new Date().toISOString(),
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

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: `Cannot ${req.method} ${req.originalUrl}` });
});

// Centralized Error Handling Middleware
app.use(errorHandler);

// Start server if not imported
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Vaultra backend server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
