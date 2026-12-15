/**
 * dateFormat.js
 * Module-cached Intl.DateTimeFormat instances for Vaultra (avoids instantiating
 * new Intl.DateTimeFormat on every card or ledger row render).
 */

const COMPACT_FMT = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const DETAIL_TIME_FMT = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const LEDGER_DAY_FMT = new Intl.DateTimeFormat('id-ID', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

export function formatCompactDate(dateString) {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? '-' : COMPACT_FMT.format(date);
  } catch {
    return '-';
  }
}

export function formatDetailDate(dateString) {
  if (!dateString) return '-';
  try {
    const cleanStr = String(dateString).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(cleanStr)) {
      const [y, m, d] = cleanStr.split('-').map(Number);
      const date = new Date(y, m - 1, d);
      if (!isNaN(date.getTime())) return COMPACT_FMT.format(date);
    }
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return String(dateString);
    return cleanStr.includes('T') || cleanStr.includes(':')
      ? DETAIL_TIME_FMT.format(date)
      : COMPACT_FMT.format(date);
  } catch {
    return String(dateString);
  }
}

export function formatLedgerTimestamp(dateString) {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '-';
    const datePart = LEDGER_DAY_FMT.format(date);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${datePart}, ${hours}:${minutes}`;
  } catch {
    return '-';
  }
}
