// Vercel Serverless Function entry point
const { loadEnv } = require('../server/src/config/loadEnv');

loadEnv({ defaultNodeEnv: 'production' });

const app = require('../server/src/server');

module.exports = app;
