const USERNAME_PATTERN = /^[a-z0-9._-]+$/;

const LIMITS = {
  TITLE_MAX: 200,
  URL_MAX: 2048,
  CREATOR_MAX: 80,
  EMAIL_MAX: 160,
  SHARED_WITH_MAX: 360,
  SHARED_WITH_MAX_USERS: 10,
  NAME_MAX: 60,
  USERNAME_MIN: 3,
  USERNAME_MAX: 30,
  PASSWORD_MIN: 6,
  PASSWORD_MAX: 128,
  QUICKLINK_MAX: 5000,
};

function parsePositiveId(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const str = String(raw).trim();
  if (!/^\d+$/.test(str)) return null;
  const id = Number(str);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function toBoolean(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') return value.trim().toLowerCase() === 'true';
  return Boolean(value);
}

function validateUsername(raw, { allowAdmin = false } = {}) {
  if (!raw || typeof raw !== 'string' || !raw.trim()) {
    return { valid: false, value: null, error: 'Username wajib diisi' };
  }
  const clean = raw.trim().toLowerCase();
  if (clean.length < LIMITS.USERNAME_MIN || clean.length > LIMITS.USERNAME_MAX) {
    return {
      valid: false,
      value: null,
      error: `Username harus terdiri dari ${LIMITS.USERNAME_MIN} hingga ${LIMITS.USERNAME_MAX} karakter`,
    };
  }
  if (!USERNAME_PATTERN.test(clean)) {
    return {
      valid: false,
      value: null,
      error: 'Username hanya boleh berisi huruf kecil, angka, titik (.), garis bawah (_), atau tanda hubung (-)',
    };
  }
  if (!allowAdmin && clean === 'admin') {
    return { valid: false, value: null, error: 'Username "admin" dicadangkan oleh sistem' };
  }
  return { valid: true, value: clean, error: null };
}

function validatePassword(raw) {
  if (!raw || typeof raw !== 'string' || raw.length < LIMITS.PASSWORD_MIN) {
    return { valid: false, error: `Kata sandi minimal ${LIMITS.PASSWORD_MIN} karakter` };
  }
  if (raw.length > LIMITS.PASSWORD_MAX) {
    return { valid: false, error: `Kata sandi maksimal ${LIMITS.PASSWORD_MAX} karakter` };
  }
  return { valid: true, error: null };
}

function normalizeAndValidateUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { valid: false, value: null, error: 'URL tautan wajib diisi' };
  }
  const trimmed = rawUrl.trim();
  if (trimmed.length > LIMITS.URL_MAX) {
    return { valid: false, value: null, error: `URL maksimal ${LIMITS.URL_MAX} karakter` };
  }
  if (/^(javascript|data|vbscript|file|blob|mailto|tel):/i.test(trimmed)) {
    return { valid: false, value: null, error: 'Protokol tautan tidak didukung. Gunakan http:// atau https://' };
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) {
      return { valid: false, value: null, error: 'Protokol tautan harus http:// atau https://' };
    }
    candidate = candidate.startsWith('//') ? `https:${candidate}` : `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, value: null, error: 'Protokol tautan harus http:// atau https://' };
    }
    return { valid: true, value: candidate, error: null };
  } catch {
    return { valid: false, value: null, error: 'Format URL tautan tidak valid' };
  }
}

function parsePaginationQuery(query = {}) {
  const wantsPaginated =
    query.paginated === '1' ||
    query.paginated === 'true' ||
    query.limit !== undefined ||
    query.offset !== undefined;
  if (!wantsPaginated) return null;

  const rawLimit = Number(query.limit);
  const rawOffset = Number(query.offset);
  const limit = Number.isFinite(rawLimit) ? Math.min(100, Math.max(1, Math.floor(rawLimit))) : 24;
  const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? Math.floor(rawOffset) : 0;
  return { limit, offset };
}

function parseSharedWithList(raw) {
  let rawTokens = [];
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (typeof entry === 'string') {
        rawTokens.push(...entry.split(','));
      }
    }
  } else if (typeof raw === 'string') {
    rawTokens = raw.split(',');
  } else {
    return [];
  }

  const seen = new Set();
  const result = [];

  for (const token of rawTokens) {
    const clean = token.trim().toLowerCase().replace(/^@+/, '');
    if (!clean) continue;
    if (clean.length < 1 || clean.length > LIMITS.USERNAME_MAX) continue;
    if (!USERNAME_PATTERN.test(clean)) continue;
    if (seen.has(clean)) continue;
    seen.add(clean);
    result.push(clean);
    if (result.length >= LIMITS.SHARED_WITH_MAX_USERS) break;
  }

  return result;
}

function normalizeSharedWith(raw) {
  const list = parseSharedWithList(raw);
  if (list.length === 0) return null;
  return list.join(',').slice(0, LIMITS.SHARED_WITH_MAX);
}

module.exports = {
  USERNAME_PATTERN,
  LIMITS,
  parsePositiveId,
  toBoolean,
  validateUsername,
  validatePassword,
  normalizeAndValidateUrl,
  parsePaginationQuery,
  parseSharedWithList,
  normalizeSharedWith,
};
