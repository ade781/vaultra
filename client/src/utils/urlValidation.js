/**
 * Single source of truth for URL parsing, normalization, and safe href generation.
 */
const DISALLOWED_PROTOCOL_RE = /^(javascript|data|vbscript|file|blob|mailto|tel):/i;
const DNS_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const TLD_RE = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/i;

export function isValidHttpHostname(hostname, rawCandidate = '') {
  const host = String(hostname || '').trim().toLowerCase();
  if (!host) return false;

  const withoutScheme = String(rawCandidate || '').trim().replace(/^https?:\/\//i, '');
  const authority = withoutScheme.split(/[/?#]/)[0] || '';
  const hostPort = authority.includes('@')
    ? authority.slice(authority.lastIndexOf('@') + 1)
    : authority;

  // IPv6 literal (e.g. [::1])
  if (host.startsWith('[') || hostPort.startsWith('[')) {
    return (
      host.startsWith('[') &&
      host.endsWith(']') &&
      host.length > 2 &&
      hostPort.startsWith('[') &&
      hostPort.includes(']')
    );
  }

  const rawHost = (hostPort ? hostPort.split(':')[0] : host).trim().toLowerCase();
  if (!rawHost) return false;

  if (host === 'localhost' && rawHost === 'localhost') {
    return true;
  }

  // Reject single-number / hex / octal / <4-part IPv4 shorthands (e.g. "12345" -> "0.0.48.57")
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    const rawOctets = rawHost.split('.');
    if (rawOctets.length !== 4) return false;
    return rawOctets.every(
      (part) => /^(?:0|[1-9]\d{0,2})$/.test(part) && Number(part) >= 0 && Number(part) <= 255
    );
  }

  // Multi-label DNS domain
  if (!rawHost.includes('.') || host.startsWith('.') || host.endsWith('.')) {
    return false;
  }
  const labels = host.split('.');
  if (labels.length < 2) return false;
  if (!labels.every((label) => DNS_LABEL_RE.test(label))) return false;

  const tld = labels[labels.length - 1];
  return TLD_RE.test(tld);
}

export function parseUrlSafe(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || DISALLOWED_PROTOCOL_RE.test(trimmed)) return null;

  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
      return isValidHttpHostname(parsed.hostname, trimmed) ? parsed : null;
    }
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) return null;
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:(?!\d)/.test(trimmed)) return null;

    const candidate = trimmed.startsWith('//') ? `https:${trimmed}` : `https://${trimmed}`;
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return isValidHttpHostname(parsed.hostname, candidate) ? parsed : null;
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
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:(?!\d)/.test(candidate)) {
      return { valid: false, value: null, error: 'Protokol tautan harus http:// atau https://' };
    }
    candidate = candidate.startsWith('//') ? `https:${candidate}` : `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, value: null, error: 'Protokol tautan harus http:// atau https://' };
    }
    if (!isValidHttpHostname(parsed.hostname, candidate)) {
      return {
        valid: false,
        value: null,
        error: 'Masukkan domain URL yang lengkap (contoh: example.com)',
      };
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

export function normalizeUrlForComparison(rawUrl) {
  const checked = normalizeAndValidateUrl(rawUrl);
  if (!checked.valid || !checked.value) return '';

  try {
    const parsed = new URL(checked.value);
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
    return '';
  }
}

export function formatDisplayUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const stripped = rawUrl.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '');
  return stripped.endsWith('/') && stripped.indexOf('/') === stripped.length - 1
    ? stripped.slice(0, -1)
    : stripped;
}
