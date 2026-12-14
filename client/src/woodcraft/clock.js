// Pure Node-safe authoritative server-time sync & deterministic rotation math.
import { CHROME_VARIANTS } from './chromeVariants.js';
import { LOADER_CATALOG } from './loaderCatalog.js';

const MINUTE_MS = 60_000;
const FIVE_MINUTES_MS = 5 * MINUTE_MS;
const MIN_VALID_EPOCH_MS = 946_684_800_000; // 2000-01-01T00:00:00Z sanity floor
const SIGNIFICANT_DRIFT_MS = 1_000;
const MAX_ACCEPTABLE_API_RTT_MS = 600;
const MAX_PERSIST_RTT_MS = 1_000;
const MAX_SANITY_RTT_MS = 30_000;
const OFFSET_STORAGE_KEY = 'vaultra_server_offset_v1';
const OFFSET_MAX_AGE_MS = 24 * 60 * 60 * 1000;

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
let hasAuthoritativeSync = false;
let bestSyncRttMs = Infinity;
let inFlightSync = null;
const subscribers = new Set();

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

function safeModulo(value, total) {
  if (!total || total <= 0) return 0;
  return ((value % total) + total) % total;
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

export function getMsUntilNextServerMinute(clientNowMs = Date.now()) {
  const serverNow = getServerNowMs(clientNowMs);
  const elapsedInMinute = ((serverNow % MINUTE_MS) + MINUTE_MS) % MINUTE_MS;
  return MINUTE_MS - elapsedInMinute + 25;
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
  return safeModulo(bucket, safeTotal);
}

export function computeRotationIndexForEpoch(epochMs, total, offset = 0) {
  const safeTotal = total > 0 ? total : 1;
  const minuteBucket = Math.floor(epochMs / MINUTE_MS) + offset;
  return safeModulo(minuteBucket, safeTotal);
}

/**
 * Deterministic surface indices for one 1-minute bucket:
 * canvas views share offset 0 so navigation never swaps mid-minute; chrome uses +1 for depth.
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

/**
 * Deterministic indices for dedicated Sidebar, Navbar, and PageHeader chrome wood pools.
 */
export function computeChromeSurfaceIndices(minuteBucket, counts = {}) {
  const bucket = Math.trunc(Number(minuteBucket) || 0);
  const navbarDarkCount = counts.navbarDark || 1;
  const navbarLightCount = counts.navbarLight || 1;
  const sidebarDarkCount = counts.sidebarDark || 1;
  const sidebarLightCount = counts.sidebarLight || 1;
  const pageHeaderDarkCount = counts.pageHeaderDark || 1;
  const pageHeaderLightCount = counts.pageHeaderLight || 1;

  return {
    navbarDark: safeModulo(bucket, navbarDarkCount),
    sidebarDark: safeModulo(bucket + 1, sidebarDarkCount),
    pageHeaderDark: safeModulo(bucket + 2, pageHeaderDarkCount),
    navbarLight: safeModulo(bucket, navbarLightCount),
    sidebarLight: safeModulo(bucket + 1, sidebarLightCount),
    pageHeaderLight: safeModulo(bucket + 2, pageHeaderLightCount),
  };
}

export function computeLoaderIndexForEpoch(epochMs, total = LOADER_CATALOG.length) {
  const safeTotal = total > 0 ? total : 10;
  return computeRotationIndexForEpoch(epochMs, safeTotal, 0);
}

export function getActiveLoaderIndex(clientNowMs = Date.now()) {
  return computeLoaderIndexForEpoch(getServerNowMs(clientNowMs), LOADER_CATALOG.length);
}

export function updateServerTimeFromEpoch(epochMs, clientNowMs = Date.now(), options = {}) {
  const serverMs = Number(epochMs);
  if (!Number.isFinite(serverMs) || serverMs < MIN_VALID_EPOCH_MS) {
    return false;
  }

  const rawRtt = options?.rttMs;
  const rttMs =
    rawRtt !== null && rawRtt !== undefined && Number.isFinite(Number(rawRtt))
      ? Math.max(0, Number(rawRtt))
      : null;
  const source = options?.source || 'direct';
  const isLowPrecision = Boolean(options?.isLowPrecision);

  // Reject noisy/slow ambient API responses once we already have a cleaner clock sample
  if (source === 'api' && hasSynced) {
    if (isLowPrecision) return false;
    if (rttMs !== null && rttMs > MAX_ACCEPTABLE_API_RTT_MS) return false;
    if (hasAuthoritativeSync && rttMs !== null && rttMs > bestSyncRttMs + 150) return false;
  }

  // Reject degraded retry samples when a crisp authoritative sync already succeeded
  if (
    source === 'time' &&
    hasAuthoritativeSync &&
    rttMs !== null &&
    rttMs > MAX_ACCEPTABLE_API_RTT_MS &&
    rttMs > bestSyncRttMs * 1.5
  ) {
    return false;
  }

  const halfRtt = rttMs !== null && rttMs <= MAX_SANITY_RTT_MS ? Math.round(rttMs / 2) : 0;
  const estimatedServerMs = serverMs + halfRtt;

  const prevOffset = serverOffsetMs;
  const prevMinuteBucket = Math.floor((clientNowMs + prevOffset) / MINUTE_MS);

  const newOffset = Math.round(estimatedServerMs - clientNowMs);
  const driftDelta = Math.abs(newOffset - prevOffset);

  // Ignore minor sub-second jitter from ambient API responses once synced
  if (source === 'api' && hasSynced && driftDelta < SIGNIFICANT_DRIFT_MS) {
    return false;
  }

  const newMinuteBucket = Math.floor((clientNowMs + newOffset) / MINUTE_MS);

  serverOffsetMs = newOffset;
  hasSynced = true;
  if (source === 'time') {
    hasAuthoritativeSync = true;
  }
  if (rttMs !== null && rttMs < bestSyncRttMs) {
    bestSyncRttMs = rttMs;
  }

  if (!isLowPrecision && (rttMs === null || rttMs <= MAX_PERSIST_RTT_MS)) {
    persistOffsetMs(newOffset, clientNowMs);
  }

  if (newMinuteBucket !== prevMinuteBucket || driftDelta > SIGNIFICANT_DRIFT_MS) {
    notifySubscribers();
  }

  return true;
}

export function updateServerTimeFromHeaders(headers, clientNowMs = Date.now(), options = {}) {
  if (!headers) return false;

  const rawServerTime = readHeaderValue(headers, 'x-server-time');
  if (rawServerTime !== null) {
    const parsedEpoch = Number(rawServerTime.trim());
    if (updateServerTimeFromEpoch(parsedEpoch, clientNowMs, { ...options, isLowPrecision: false })) {
      return true;
    }
  }

  const rawDate = readHeaderValue(headers, 'date');
  if (rawDate !== null) {
    const parsedDateMs = Date.parse(rawDate);
    if (updateServerTimeFromEpoch(parsedDateMs, clientNowMs, { ...options, isLowPrecision: true })) {
      return true;
    }
  }

  return false;
}

async function fetchTimeSample(url) {
  const t0 = Date.now();
  const res = await fetch(url, {
    method: 'GET',
    cache: 'no-store',
  });
  const t1 = Date.now();
  const rttMs = Math.max(0, t1 - t0);
  return { res, t1, rttMs };
}

export function ensureServerTimeSync(apiBaseUrl = '/api') {
  if (hasAuthoritativeSync) return Promise.resolve(serverOffsetMs);
  if (inFlightSync) return inFlightSync;
  if (typeof fetch !== 'function') return Promise.resolve(serverOffsetMs);

  const normalizedBase = String(apiBaseUrl || '/api').replace(/\/+$/, '');

  inFlightSync = fetchTimeSample(`${normalizedBase}/time`)
    .then(async (sample) => {
      if (sample.res.status === 404) {
        return fetchTimeSample(`${normalizedBase}/health`);
      }
      return sample;
    })
    .then(async ({ res, t1, rttMs }) => {
      const syncOpts = { rttMs, source: 'time' };
      const syncedFromHeaders = updateServerTimeFromHeaders(res.headers, t1, syncOpts);
      if (!syncedFromHeaders && res.ok) {
        const body = await res.json().catch(() => null);
        if (body?.serverEpochMs != null) {
          updateServerTimeFromEpoch(body.serverEpochMs, t1, syncOpts);
        } else if (body?.timestamp) {
          updateServerTimeFromEpoch(Date.parse(body.timestamp), t1, syncOpts);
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
  hasAuthoritativeSync = false;
  bestSyncRttMs = Infinity;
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
