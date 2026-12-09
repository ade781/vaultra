/**
 * Single source of truth for URL parsing, normalization, and safe href generation.
 */
const DISALLOWED_PROTOCOL_RE = /^(javascript|data|vbscript|file|blob|mailto|tel):/i;

export function parseUrlSafe(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || DISALLOWED_PROTOCOL_RE.test(trimmed)) return null;

  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed : null;
    }
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) return null;
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:(?!\d)/.test(trimmed)) return null;

    const candidate = trimmed.startsWith('//') ? `https:${trimmed}` : `https://${trimmed}`;
    const parsed = new URL(candidate);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed : null;
  } catch {
    return null;
  }
}

export function getSafeHref(rawUrl) {
  const parsed = parseUrlSafe(rawUrl);
  return parsed ? parsed.href : null;
}

export function normalizeAndValidateUrl(rawValue) {
  const trimmed = String(rawValue || '').trim();
  if (!trimmed) return { valid: false, value: null, error: 'Link URL wajib diisi' };
  if (trimmed.length > 2048) {
    return { valid: false, value: null, error: 'URL maksimal 2048 karakter' };
  }
  if (DISALLOWED_PROTOCOL_RE.test(trimmed)) {
    return {
      valid: false,
      value: null,
      error: 'Protokol tautan tidak didukung. Gunakan http:// atau https://',
    };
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
    return { valid: true, value: candidate, error: '' };
  } catch {
    return {
      valid: false,
      value: null,
      error: 'Format Link URL tidak valid. Contoh: https://drive.google.com/...',
    };
  }
}

export function formatDisplayUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const stripped = rawUrl.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '');
  return stripped.endsWith('/') && stripped.indexOf('/') === stripped.length - 1
    ? stripped.slice(0, -1)
    : stripped;
}
