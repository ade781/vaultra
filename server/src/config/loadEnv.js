const path = require('path');

const SERVER_DIR = path.resolve(__dirname, '../..');
const ROOT_DIR = path.resolve(SERVER_DIR, '..');

let loaded = false;

function loadEnv({ defaultNodeEnv = 'development' } = {}) {
  if (loaded || process.env.VERCEL) {
    return false;
  }
  loaded = true;

  let dotenv;
  try {
    dotenv = require('dotenv');
  } catch {
    return false;
  }

  const nodeEnv = process.env.NODE_ENV || defaultNodeEnv;
  // dotenv preserves already-set vars, so highest-precedence file goes first
  dotenv.config({ path: path.join(SERVER_DIR, `.env.${nodeEnv}`) });
  dotenv.config({ path: path.join(SERVER_DIR, '.env') });
  dotenv.config({ path: path.join(ROOT_DIR, '.env') });
  return true;
}

module.exports = { loadEnv };
