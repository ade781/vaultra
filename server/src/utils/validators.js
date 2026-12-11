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

function isValidIpv4(host) {
  if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return false;
  const octets = host.split('.');
  return octets.every((part) => {
    if (part.length > 1 && part.startsWith('0')) return false;
    const num = Number(part);
    return Number.isInteger(num) && num >= 0 && num <= 255;
  });
}

function isValidHttpHostname(hostname) {
  if (typeof hostname !== 'string') return false;
  const clean = hostname.trim().toLowerCase();
  if (!clean || clean.length > 253 || /\s/.test(clean)) return false;

  if (clean === 'localhost') return true;

  // IPv6 literal enclosed in brackets (further syntax-checked by WHATWG URL)
  if (clean.startsWith('[') && clean.endsWith(']')) {
    const inner = clean.slice(1, -1);
    return inner.length >= 2 && /^[0-9a-f:.]+$/i.test(inner) && inner.includes(':');
  }

  // Purely numeric/dot hostnames must be strict 4-octet IPv4 (rejects 12345 or 192.168.1)
  if (/^\d+(\.\d+)*$/.test(clean)) {
    return isValidIpv4(clean);
  }

  if (!clean.includes('.')) return false;

  const labels = clean.split('.');
  if (labels.length < 2) return false;

  const labelPattern = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
  const tldPattern = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/i;

  for (const label of labels) {
    if (!label || !labelPattern.test(label)) return false;
  }

  const tld = labels[labels.length - 1];
  return tldPattern.test(tld);
}

function extractRawHostname(candidateUrl) {
  const withoutScheme = String(candidateUrl).replace(/^https?:\/\//i, '');
  const authority = withoutScheme.split(/[/?#]/)[0] || '';
  if (!authority) return '';
  const hostPort = authority.includes('@')
    ? authority.slice(authority.lastIndexOf('@') + 1)
    : authority;
  if (hostPort.startsWith('[')) {
    const closeIdx = hostPort.indexOf(']');
    return closeIdx !== -1 ? hostPort.slice(0, closeIdx + 1) : hostPort;
  }
  const colonIdx = hostPort.indexOf(':');
  return colonIdx !== -1 ? hostPort.slice(0, colonIdx) : hostPort;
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
    const rawHost = extractRawHostname(candidate);
    if (!rawHost) {
      return { valid: false, value: null, error: 'Format URL tautan tidak valid' };
    }
    // Pre-validate ASCII raw host before WHATWG URL converts integer shorthands like 12345 -> 0.0.48.57
    if (/^[\x00-\x7F]+$/.test(rawHost) && !isValidHttpHostname(rawHost)) {
      return { valid: false, value: null, error: 'Format URL tautan tidak valid' };
    }

    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, value: null, error: 'Protokol tautan harus http:// atau https://' };
    }
    if (!isValidHttpHostname(parsed.hostname)) {
      return { valid: false, value: null, error: 'Format URL tautan tidak valid' };
    }
    return { valid: true, value: candidate, error: null };
  } catch {
    return { valid: false, value: null, error: 'Format URL tautan tidak valid' };
  }
}

function normalizeUrlForComparison(rawUrl) {
  const urlCheck = normalizeAndValidateUrl(rawUrl);
  if (!urlCheck.valid) {
    return String(rawUrl || '').trim();
  }

  try {
    const parsed = new URL(urlCheck.value);
    const protocol = parsed.protocol.toLowerCase();
    const hostname = parsed.hostname.toLowerCase();
    const isDefaultPort =
      !parsed.port ||
      (protocol === 'http:' && parsed.port === '80') ||
      (protocol === 'https:' && parsed.port === '443');
    const host = isDefaultPort ? hostname : `${hostname}:${parsed.port}`;
    const pathname = parsed.pathname === '/' ? '' : parsed.pathname;
    return `${protocol}//${host}${pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return String(rawUrl || '').trim();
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

function parseSharedWithList(raw, { excludeUsername = '' } = {}) {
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

  const excluded =
    typeof excludeUsername === 'string' && excludeUsername.trim()
      ? excludeUsername.trim().toLowerCase().replace(/^@+/, '')
      : '';

  const seen = new Set();
  const result = [];

  for (const token of rawTokens) {
    const clean = token.trim().toLowerCase().replace(/^@+/, '');
    if (!clean) continue;
    if (excluded && clean === excluded) continue;
    if (clean.length < 1 || clean.length > LIMITS.USERNAME_MAX) continue;
    if (!USERNAME_PATTERN.test(clean)) continue;
    if (seen.has(clean)) continue;
    seen.add(clean);
    result.push(clean);
    if (result.length >= LIMITS.SHARED_WITH_MAX_USERS) break;
  }

  return result;
}

function normalizeSharedWith(raw, options = {}) {
  const maxLen =
    typeof options?.maxLength === 'number' && options.maxLength > 0
      ? options.maxLength
      : LIMITS.SHARED_WITH_MAX;
  const list = parseSharedWithList(raw, options);
  if (list.length === 0) return null;

  const accepted = [];
  let currentLen = 0;
  for (const uname of list) {
    const nextLen = accepted.length === 0 ? uname.length : currentLen + 1 + uname.length;
    if (nextLen > maxLen) break;
    accepted.push(uname);
    currentLen = nextLen;
  }
  return accepted.length > 0 ? accepted.join(',') : null;
}

module.exports = {
  USERNAME_PATTERN,
  LIMITS,
  parsePositiveId,
  toBoolean,
  validateUsername,
  validatePassword,
  isValidHttpHostname,
  normalizeAndValidateUrl,
  normalizeUrlForComparison,
  parsePaginationQuery,
  parseSharedWithList,
  normalizeSharedWith,
};
