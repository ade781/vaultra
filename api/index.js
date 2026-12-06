// Vercel Serverless Function entry point
const path = require('path');

if (!process.env.VERCEL && !process.env.DATABASE_URL) {
  let dotenv = null;
  try {
    dotenv = require('dotenv');
  } catch {
    try {
      dotenv = require('../server/node_modules/dotenv');
    } catch {
      dotenv = null;
    }
  }

  if (dotenv) {
    const nodeEnv = process.env.NODE_ENV || 'production';
    dotenv.config({ path: path.resolve(__dirname, `../server/.env.${nodeEnv}`) });
    dotenv.config({ path: path.resolve(__dirname, '../server/.env') });
    dotenv.config();
  }
}

const app = require('../server/src/server');

module.exports = app;
