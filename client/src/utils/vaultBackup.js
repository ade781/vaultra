import { normalizeAndValidateUrl, normalizeUrlForComparison } from './urlValidation';
import { suggestTitleFromUrl } from './linkHelpers';

const MAX_IMPORT_ITEMS = 100;
const MAX_SHARED_USERS = 10;
const MAX_SHARED_WITH_LEN = 360;
const SHARED_USERNAME_RE = /^[a-z0-9._-]{1,30}$/;

function sanitizeSharedWithList(rawSharedWith) {
  if (!rawSharedWith) return null;
  const tokens = Array.isArray(rawSharedWith) ? rawSharedWith : String(rawSharedWith).split(',');
  const seen = new Set();
  const validUsers = [];
  let joinedLength = 0;

  for (const rawToken of tokens) {
    if (validUsers.length >= MAX_SHARED_USERS) break;
    const cleaned = String(rawToken || '')
      .trim()
      .toLowerCase()
      .replace(/^@+/, '');
    if (!cleaned || !SHARED_USERNAME_RE.test(cleaned) || seen.has(cleaned)) {
      continue;
    }
    const nextLength = validUsers.length === 0 ? cleaned.length : joinedLength + 1 + cleaned.length;
    if (nextLength > MAX_SHARED_WITH_LEN) break;
    seen.add(cleaned);
    validUsers.push(cleaned);
    joinedLength = nextLength;
  }

  return validUsers.length > 0 ? validUsers.join(',') : null;
}

function formatBackupDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Export vault items as a downloadable Vaultra JSON backup file.
 */
export function exportVaultAsJson(items = [], currentUser = null) {
  const list = Array.isArray(items) ? items : [];
  const payload = {
    app: 'Vaultra',
    version: 1,
    exportedAt: new Date().toISOString(),
    exportedBy: currentUser?.username || 'tamu',
    count: list.length,
    items: list.map((item) => ({
      title: String(item?.title || '').trim(),
      url: String(item?.url || '').trim(),
      isPrivate: Boolean(item?.isPrivate),
      sharedWith: item?.isPrivate && item?.sharedWith ? String(item.sharedWith).trim() : null,
      sourceEmail: item?.sourceEmail ? String(item.sourceEmail).trim() : null,
    })),
  };

  const jsonString = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);

  try {
    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = `vaultra-backup-${formatBackupDate()}.json`;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } finally {
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  }

  return payload;
}

/**
 * Parse a Vaultra JSON backup file or a standard browser HTML bookmark export
 * (Chrome, Edge, Firefox, Safari) into validated, deduplicated vault items.
 */
export function parseBackupFile(fileText, fileName = '') {
  const rawText = String(fileText || '').trim();
  if (!rawText) {
    return { items: [], skippedCount: 0 };
  }

  const lowerName = String(fileName || '').toLowerCase();
  const looksLikeJson =
    lowerName.endsWith('.json') || rawText.startsWith('{') || rawText.startsWith('[');
  const looksLikeHtml =
    lowerName.endsWith('.html') ||
    lowerName.endsWith('.htm') ||
    /<a\s/i.test(rawText) ||
    /<!doctype\s+netscape-bookmark-file/i.test(rawText);

  let rawCandidates = [];
  let preSkipped = 0;

  if (looksLikeJson) {
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      throw new Error('File JSON tidak dapat dibaca. Pastikan format JSON valid.');
    }

    if (Array.isArray(parsed)) {
      rawCandidates = parsed;
    } else if (parsed && Array.isArray(parsed.items)) {
      rawCandidates = parsed.items;
    } else {
      throw new Error('Struktur JSON tidak sesuai. Harus berupa array atau memiliki properti "items".');
    }
  } else if (looksLikeHtml) {
    if (typeof DOMParser === 'undefined') {
      throw new Error('Parser HTML tidak tersedia di lingkungan ini.');
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(rawText, 'text/html');
    const anchors = Array.from(doc.querySelectorAll('a[href]'));

    for (const anchor of anchors) {
      const href = String(anchor.getAttribute('href') || '').trim();
      if (!/^https?:\/\//i.test(href)) {
        preSkipped += 1;
        continue;
      }
      rawCandidates.push({
        title: String(anchor.textContent || '').trim(),
        url: href,
        isPrivate: false,
        sharedWith: null,
        sourceEmail: null,
      });
    }
  } else {
    throw new Error('Format file tidak didukung. Pilih file backup .json atau bookmark browser .html.');
  }

  const seenUrls = new Set();
  const validItems = [];
  let skippedCount = preSkipped;

  for (const entry of rawCandidates) {
    if (!entry || typeof entry !== 'object') {
      skippedCount += 1;
      continue;
    }

    const rawUrl = String(entry.url || entry.href || '').trim();
    const urlCheck = normalizeAndValidateUrl(rawUrl);
    if (!urlCheck.valid || !urlCheck.value) {
      skippedCount += 1;
      continue;
    }

    const normalizedKey = normalizeUrlForComparison(urlCheck.value);
    if (!normalizedKey || seenUrls.has(normalizedKey)) {
      skippedCount += 1;
      continue;
    }

    if (validItems.length >= MAX_IMPORT_ITEMS) {
      skippedCount += 1;
      continue;
    }

    seenUrls.add(normalizedKey);

    const rawTitle = String(entry.title || entry.name || '').trim();
    const fallbackTitle = suggestTitleFromUrl(urlCheck.value) || 'Tautan Impor';
    const cleanTitle = (rawTitle || fallbackTitle).slice(0, 200);
    const isPrivate = Boolean(entry.isPrivate);
    const sharedWith = isPrivate ? sanitizeSharedWithList(entry.sharedWith) : null;
    const sourceEmail = entry.sourceEmail ? String(entry.sourceEmail).trim().slice(0, 160) : null;

    validItems.push({
      title: cleanTitle,
      url: urlCheck.value,
      isPrivate,
      sharedWith,
      sourceEmail,
    });
  }

  return {
    items: validItems,
    skippedCount,
  };
}
