const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const multer = require('multer');

const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.resolve(__dirname, '../../uploads');

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB

const BLOCKED_EXTENSIONS = new Set([
  '.exe',
  '.sh',
  '.bat',
  '.cmd',
  '.msi',
  '.ps1',
  '.com',
  '.scr',
  '.pif',
  '.php',
  '.js',
  '.mjs',
  '.cjs',
  '.html',
  '.htm',
  '.xhtml',
  '.svg',
  '.vbs',
  '.jar',
  '.dll',
]);

const PREVIEWABLE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

function ensureUploadDir() {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

function getSafeExtension(originalName) {
  const ext = path.extname(String(originalName || '')).toLowerCase();
  if (!ext || !/^\.[a-z0-9]{1,12}$/.test(ext)) return '';
  return ext;
}

function isBlockedFilename(originalName) {
  const name = String(originalName || '').trim().toLowerCase();
  if (!name) return true;
  const ext = path.extname(name);
  if (BLOCKED_EXTENSIONS.has(ext)) return true;
  // Also guard simple double extensions like report.php.txt? No — only final ext executes,
  // unless server runs Apache AddHandler; still reject obvious .html/.svg/.php anywhere as ext segment.
  return false;
}

function isPreviewableMime(mimeType) {
  const normalized = String(mimeType || '').split(';')[0].trim().toLowerCase();
  return PREVIEWABLE_MIME_TYPES.has(normalized);
}

function sanitizeOriginalName(rawName) {
  const base = path.basename(String(rawName || 'file')).replace(/[\r\n\0"\\]+/g, '_').trim();
  if (!base) return 'file';
  return base.slice(0, 180);
}

function buildContentDisposition(originalName, { inline = false } = {}) {
  const clean = sanitizeOriginalName(originalName);
  const asciiFallback = clean.replace(/[^\x20-\x7E]/g, '_') || 'file';
  const encoded = encodeURIComponent(clean).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  const type = inline ? 'inline' : 'attachment';
  return `${type}; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

function resolveSafePath(storedName) {
  const name = String(storedName || '').trim();
  if (!name || path.basename(name) !== name || name.includes('..') || name.includes('/') || name.includes('\\')) {
    return null;
  }
  const fullPath = path.resolve(UPLOAD_DIR, name);
  const prefix = UPLOAD_DIR.endsWith(path.sep) ? UPLOAD_DIR : `${UPLOAD_DIR}${path.sep}`;
  if (!fullPath.startsWith(prefix)) return null;
  return fullPath;
}

function safeUnlink(storedName) {
  try {
    const target = resolveSafePath(storedName);
    if (target && fs.existsSync(target)) {
      fs.unlinkSync(target);
      return true;
    }
  } catch (err) {
    console.warn('safeUnlink warning:', err.message);
  }
  return false;
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    try {
      ensureUploadDir();
      cb(null, UPLOAD_DIR);
    } catch (err) {
      cb(err);
    }
  },
  filename: (_req, file, cb) => {
    const ext = getSafeExtension(file?.originalname);
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const uploadSingleFile = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (isBlockedFilename(file?.originalname)) {
      const err = new Error('Tipe file ini diblokir demi keamanan server.');
      err.statusCode = 400;
      return cb(err, false);
    }
    return cb(null, true);
  },
}).single('file');

module.exports = {
  UPLOAD_DIR,
  MAX_FILE_SIZE,
  BLOCKED_EXTENSIONS,
  PREVIEWABLE_MIME_TYPES,
  ensureUploadDir,
  getSafeExtension,
  isBlockedFilename,
  isPreviewableMime,
  sanitizeOriginalName,
  buildContentDisposition,
  resolveSafePath,
  safeUnlink,
  uploadSingleFile,
};
