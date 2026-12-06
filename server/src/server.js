const path = require('path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment files: .env first, then specific .env.{NODE_ENV}
const nodeEnv = process.env.NODE_ENV || 'development';
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, `../.env.${nodeEnv}`) });
dotenv.config();

// Fail-fast validation for critical environment configuration
const databaseUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL;

if (!databaseUrl) {
  const errMsg = 'CRITICAL: DATABASE_URL is not defined in environment variables. Please check your .env file.';
  console.error(errMsg);
  if (process.env.NODE_ENV === 'production') {
    throw new Error(errMsg);
  }
} else if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = databaseUrl;
}

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'vaultra_jwt_secret_wood_key_2026';
}

const itemRoutes = require('./routes/itemRoutes');
const authRoutes = require('./routes/authRoutes');
const quickLinkRoutes = require('./routes/quickLinkRoutes');
const errorHandler = require('./middlewares/errorHandler');
const { ensureTablesExist } = require('./config/initDb');

ensureTablesExist().catch((err) => console.error('Table init:', err.message));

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

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// Ensure database tables are initialized before handling API routes (prevents cold-start race conditions)
app.use(async (req, res, next) => {
  try {
    await ensureTablesExist();
    next();
  } catch (err) {
    next(err);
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
