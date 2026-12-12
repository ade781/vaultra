// Authoritative Server-Time Synchronization & 1-Minute Woodcraft Loader Rotation Engine

const MINUTE_MS = 60_000;
const FIVE_MINUTES_MS = 5 * MINUTE_MS;
const MIN_VALID_EPOCH_MS = 946_684_800_000; // 2000-01-01T00:00:00Z sanity floor
const SIGNIFICANT_DRIFT_MS = 1_000;
const OFFSET_STORAGE_KEY = 'vaultra_server_offset_v1';
const OFFSET_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours

export const CHROME_VARIANTS = [
  { id: 'atelier', label: 'Atelier Classic' },
  { id: 'floating', label: 'Floating Woodblock' },
  { id: 'swiss', label: 'Swiss Architectural' },
  { id: 'archival', label: 'Archival Ledger' },
  { id: 'zen', label: 'Zen Kumiko & Shoji' },
];

function readPersistedOffsetMs(nowMs = Date.now()) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    const raw = window.localStorage.getItem(OFFSET_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    const offset = Number(parsed?.offsetMs);
    const savedAt = Number(parsed?.savedAt);
    if (!Number.isFinite(offset) || !Number.isFinite(savedAt)) return 0;
    if (Math.abs(nowMs - savedAt) > OFFSET_MAX_AGE_MS) return 0;
    return Math.round(offset);
  } catch {
    return 0;
  }
}

function persistOffsetMs(offsetMs, nowMs = Date.now()) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(
      OFFSET_STORAGE_KEY,
      JSON.stringify({ offsetMs: Math.round(offsetMs), savedAt: nowMs })
    );
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

let serverOffsetMs = readPersistedOffsetMs();
let hasSynced = false;
let inFlightSync = null;
const subscribers = new Set();

export const LOADER_CATALOG = [
  {
    num: '01',
    id: '01-chair-plank-assembly',
    title: 'Perakitan Kursi dari Papan',
    category: 'Furnitur Kayu',
    loader: () => import('../assets/loaders/01-chair-plank-assembly.json'),
  },
  {
    num: '02',
    id: '02-hand-plane-curls',
    title: 'Ketam Kayu & Pita Serutan',
    category: 'Penghalusan',
    loader: () => import('../assets/loaders/02-hand-plane-curls.json'),
  },
  {
    num: '03',
    id: '03-crosscut-saw-plank',
    title: 'Gergaji Potong & Serbuk Kayu',
    category: 'Pemotongan',
    loader: () => import('../assets/loaders/03-crosscut-saw-plank.json'),
  },
  {
    num: '04',
    id: '04-dovetail-joint-lock',
    title: 'Sambungan Ekor Burung',
    category: 'Dovetail Joinery',
    loader: () => import('../assets/loaders/04-dovetail-joint-lock.json'),
  },
  {
    num: '05',
    id: '05-seed-to-timber-tree',
    title: 'Tunas Tumbuh Menjadi Pohon',
    category: 'Siklus Pohon',
    loader: () => import('../assets/loaders/05-seed-to-timber-tree.json'),
  },
  {
    num: '06',
    id: '06-wood-lathe-turning',
    title: 'Bubut Balok Jadi Pion Kayu',
    category: 'Woodturning',
    loader: () => import('../assets/loaders/06-wood-lathe-turning.json'),
  },
  {
    num: '07',
    id: '07-axe-log-splitting',
    title: 'Belah Gelondongan Kayu Bakar',
    category: 'Penebangan',
    loader: () => import('../assets/loaders/07-axe-log-splitting.json'),
  },
  {
    num: '08',
    id: '08-mallet-chisel-carving',
    title: 'Palu Kayu & Pahat Ukir',
    category: 'Ukiran Kayu',
    loader: () => import('../assets/loaders/08-mallet-chisel-carving.json'),
  },
  {
    num: '09',
    id: '09-varnish-brush-grain',
    title: 'Sapuan Pernis Serat Kayu',
    category: 'Finishing Kayu',
    loader: () => import('../assets/loaders/09-varnish-brush-grain.json'),
  },
  {
    num: '10',
    id: '10-campfire-spark-logs',
    title: 'Susunan Kayu Api Unggun',
    category: 'Energi Kayu',
    loader: () => import('../assets/loaders/10-campfire-spark-logs.json'),
  },
];

function notifySubscribers() {
  for (const listener of subscribers) {
    try {
      listener(serverOffsetMs);
    } catch {
      // Never let one subscriber break others
    }
  }
}

function readHeaderValue(headers, headerName) {
  if (!headers) return null;
  const lower = headerName.toLowerCase();

  if (typeof headers.get === 'function') {
    const val = headers.get(headerName) ?? headers.get(lower);
    if (val !== undefined && val !== null && val !== '') return String(val);
  }

  if (typeof headers === 'object') {
    const direct = headers[lower] ?? headers[headerName];
    if (direct !== undefined && direct !== null && direct !== '') return String(direct);

    for (const key of Object.keys(headers)) {
      if (key.toLowerCase() === lower && headers[key] != null && headers[key] !== '') {
        return String(headers[key]);
      }
    }
  }

  return null;
}

export function subscribeServerTime(listener) {
  if (typeof listener !== 'function') return () => {};
  subscribers.add(listener);
  return () => {
    subscribers.delete(listener);
  };
}

export function getServerOffsetMs() {
  return serverOffsetMs;
}

export function hasServerTimeSynced() {
  return hasSynced;
}

export function getServerNowMs(clientNowMs = Date.now()) {
  return clientNowMs + serverOffsetMs;
}

export function getServerMinuteBucket(clientNowMs = Date.now()) {
  return Math.floor(getServerNowMs(clientNowMs) / MINUTE_MS);
}

export function getServerFiveMinuteBucket(clientNowMs = Date.now()) {
  return Math.floor(getServerNowMs(clientNowMs) / FIVE_MINUTES_MS);
}

export function getMsUntilNextServerFiveMinute(clientNowMs = Date.now()) {
  const serverNow = getServerNowMs(clientNowMs);
  const elapsed = ((serverNow % FIVE_MINUTES_MS) + FIVE_MINUTES_MS) % FIVE_MINUTES_MS;
  return FIVE_MINUTES_MS - elapsed + 25;
}

export function computeChromeVariantIndex(
  fiveMinuteBucket,
  total = CHROME_VARIANTS.length,
  offset = 0
) {
  const safeTotal = total > 0 ? total : 1;
  const bucket = Math.trunc(Number(fiveMinuteBucket) || 0) + offset;
  return ((bucket % safeTotal) + safeTotal) % safeTotal;
}

export function computeRotationIndexForEpoch(epochMs, total, offset = 0) {
  const safeTotal = total > 0 ? total : 1;
  const minuteBucket = Math.floor(epochMs / MINUTE_MS) + offset;
  return ((minuteBucket % safeTotal) + safeTotal) % safeTotal;
}

function safeModulo(value, total) {
  if (!total || total <= 0) return 0;
  return ((value % total) + total) % total;
}

/**
 * Computes deterministic, harmonized pool indices for one 1-minute server epoch bucket.
 * - All main canvas views (Login, Dashboard/Beranda, Archive/Catatan, Admin) share offset 0
 *   so navigating between pages NEVER swaps the canvas background mid-minute.
 * - Outer Chrome Frame (Sidebar + Navbar + MobileBottomNav + Footer) shares offset +1
 *   for subtle architectural depth between frame and workspace.
 */
export function computeSurfaceIndices(minuteBucket, darkCount = 1, lightCount = 1) {
  const bucket = Math.trunc(Number(minuteBucket) || 0);
  const canvasDarkIdx = safeModulo(bucket, darkCount);
  const canvasLightIdx = safeModulo(bucket, lightCount);
  const chromeDarkIdx = safeModulo(bucket + 1, darkCount);
  const chromeLightIdx = safeModulo(bucket + 1, lightCount);

  return {
    loginDark: canvasDarkIdx,
    dashboardDark: canvasDarkIdx,
    archiveDark: canvasDarkIdx,
    chromeDark: chromeDarkIdx,
    dashboardLight: canvasLightIdx,
    archiveLight: canvasLightIdx,
    chromeLight: chromeLightIdx,
  };
}

export function computeLoaderIndexForEpoch(epochMs, total = LOADER_CATALOG.length) {
  const safeTotal = total > 0 ? total : 10;
  return computeRotationIndexForEpoch(epochMs, safeTotal, 0);
}

export function getActiveLoaderIndex(clientNowMs = Date.now()) {
  return computeLoaderIndexForEpoch(getServerNowMs(clientNowMs), LOADER_CATALOG.length);
}

export function getMsUntilNextServerMinute(clientNowMs = Date.now()) {
  const serverNow = getServerNowMs(clientNowMs);
  const elapsedInMinute = ((serverNow % MINUTE_MS) + MINUTE_MS) % MINUTE_MS;
  return MINUTE_MS - elapsedInMinute + 25;
}

export function updateServerTimeFromEpoch(epochMs, clientNowMs = Date.now()) {
  const serverMs = Number(epochMs);
  if (!Number.isFinite(serverMs) || serverMs < MIN_VALID_EPOCH_MS) {
    return false;
  }

  const prevOffset = serverOffsetMs;
  const wasSynced = hasSynced;
  const prevMinuteBucket = Math.floor((clientNowMs + prevOffset) / MINUTE_MS);

  const newOffset = Math.round(serverMs - clientNowMs);
  const newMinuteBucket = Math.floor((clientNowMs + newOffset) / MINUTE_MS);

  serverOffsetMs = newOffset;
  hasSynced = true;
  persistOffsetMs(newOffset, clientNowMs);

  if (
    !wasSynced ||
    newMinuteBucket !== prevMinuteBucket ||
    Math.abs(newOffset - prevOffset) > SIGNIFICANT_DRIFT_MS
  ) {
    if (newMinuteBucket !== prevMinuteBucket || Math.abs(newOffset - prevOffset) > SIGNIFICANT_DRIFT_MS) {
      notifySubscribers();
    }
  }

  return true;
}

export function updateServerTimeFromHeaders(headers, clientNowMs = Date.now()) {
  if (!headers) return false;

  const rawServerTime = readHeaderValue(headers, 'x-server-time');
  if (rawServerTime !== null) {
    const parsedEpoch = Number(rawServerTime.trim());
    if (updateServerTimeFromEpoch(parsedEpoch, clientNowMs)) {
      return true;
    }
  }

  const rawDate = readHeaderValue(headers, 'date');
  if (rawDate !== null) {
    const parsedDateMs = Date.parse(rawDate);
    if (updateServerTimeFromEpoch(parsedDateMs, clientNowMs)) {
      return true;
    }
  }

  return false;
}

export function ensureServerTimeSync(apiBaseUrl = '/api') {
  if (hasSynced) {
    return Promise.resolve(serverOffsetMs);
  }
  if (inFlightSync) {
    return inFlightSync;
  }
  if (typeof fetch !== 'function') {
    return Promise.resolve(serverOffsetMs);
  }

  const normalizedBase = String(apiBaseUrl || '/api').replace(/\/+$/, '');

  inFlightSync = fetch(`${normalizedBase}/health`, {
    method: 'GET',
    cache: 'no-store',
  })
    .then(async (res) => {
      const syncedFromHeaders = updateServerTimeFromHeaders(res.headers);
      if (!syncedFromHeaders && res.ok) {
        const body = await res.json().catch(() => null);
        if (body?.serverEpochMs != null) {
          updateServerTimeFromEpoch(body.serverEpochMs);
        } else if (body?.timestamp) {
          updateServerTimeFromEpoch(Date.parse(body.timestamp));
        }
      }
      return serverOffsetMs;
    })
    .catch(() => serverOffsetMs)
    .finally(() => {
      inFlightSync = null;
    });

  return inFlightSync;
}

export function __resetServerTimeForTests() {
  serverOffsetMs = 0;
  hasSynced = false;
  inFlightSync = null;
  subscribers.clear();
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(OFFSET_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}
