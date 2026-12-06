const path = require('path');
const dotenv = require('dotenv');

let envLoaded = false;

function getRawDatabaseUrl() {
  const raw =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    '';
  return typeof raw === 'string' ? raw.trim() : '';
}

function loadEnvIfNeeded() {
  if (envLoaded || process.env.VERCEL || getRawDatabaseUrl()) {
    return;
  }
  envLoaded = true;
  const nodeEnv = process.env.NODE_ENV || 'development';
  dotenv.config({ path: path.resolve(__dirname, '../.env') });
  dotenv.config({ path: path.resolve(__dirname, `../.env.${nodeEnv}`) });
  dotenv.config();
}

function getDatabaseUrl() {
  loadEnvIfNeeded();
  const url = getRawDatabaseUrl();
  if (url && !process.env.DATABASE_URL) {
    process.env.DATABASE_URL = url;
  }
  return url;
}

function isDatabaseConfigured() {
  return Boolean(getDatabaseUrl());
}

function getPrismaClient() {
  const databaseUrl = getDatabaseUrl();
  if (!databaseUrl) {
    const err = new Error('Konfigurasi DATABASE_URL belum disetel pada environment server.');
    err.statusCode = 503;
    throw err;
  }

  if (!globalThis.__vaultraPrisma) {
    const { PrismaClient } = require('@prisma/client');
    globalThis.__vaultraPrisma = new PrismaClient({
      datasources: {
        db: {
          url: databaseUrl,
        },
      },
    });
  }

  return globalThis.__vaultraPrisma;
}

const helpers = {
  getDatabaseUrl,
  isDatabaseConfigured,
  getPrismaClient,
};

const lazyPrisma = new Proxy(helpers, {
  get(target, prop) {
    if (prop in target) {
      return target[prop];
    }
    if (prop === 'then' || prop === '__esModule') {
      return undefined;
    }
    if (typeof prop === 'symbol') {
      if (prop === Symbol.toStringTag) {
        return 'LazyPrismaClient';
      }
      return undefined;
    }

    const client = getPrismaClient();
    const value = client[prop];
    return typeof value === 'function' ? value.bind(client) : value;
  },
});

module.exports = lazyPrisma;
