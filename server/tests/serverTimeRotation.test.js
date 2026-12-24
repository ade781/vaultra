const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

process.env.NODE_ENV = 'test';
const app = require('../src/server');

async function run() {
  const serverTimeModuleUrl = pathToFileURL(
    path.resolve(__dirname, '../../client/src/utils/serverTime.js')
  ).href;
  const serverTime = await import(serverTimeModuleUrl);

  const {
    LOADER_CATALOG,
    CHROME_VARIANTS,
    getServerMinuteBucket,
    getServerFiveMinuteBucket,
    getMsUntilNextServerFiveMinute,
    computeChromeVariantIndex,
    computeRotationIndexForEpoch,
    computeSurfaceIndices,
    computeChromeSurfaceIndices,
    computeLoaderIndexForEpoch,
    getActiveLoaderIndex,
    getMsUntilNextServerMinute,
    getServerOffsetMs,
    hasServerTimeSynced,
    updateServerTimeFromEpoch,
    updateServerTimeFromHeaders,
    subscribeServerTime,
    ensureServerTimeSync,
    __resetServerTimeForTests,
  } = serverTime;

  // 1. Catalog completeness check (60 woodcraft loaders across Batches 1–6)
  const loaderCount = LOADER_CATALOG.length;
  assert.equal(loaderCount, 60);
  LOADER_CATALOG.forEach((entry, idx) => {
    const expectedNum = String(idx + 1).padStart(2, '0');
    assert.equal(entry.num, expectedNum);
    assert.equal(typeof entry.title, 'string');
    assert.ok(entry.title.length > 0);
    assert.equal(typeof entry.loader, 'function');
  });

  // 2. Consecutive 60,000ms boundaries & 0..(loaderCount-1) wrap-around
  __resetServerTimeForTests();
  const baseAlignedEpoch = 1_760_000_400_000; // divisible by 600,000
  assert.equal(baseAlignedEpoch % 600_000, 0);
  const baseLoaderOffset = getActiveLoaderIndex(baseAlignedEpoch);

  for (let step = 0; step < loaderCount + 5; step += 1) {
    const startOfMinute = baseAlignedEpoch + step * 60_000;
    const endOfMinute = startOfMinute + 59_999;
    const expectedIdx = (baseLoaderOffset + step) % loaderCount;

    assert.equal(getActiveLoaderIndex(startOfMinute), expectedIdx);
    assert.equal(getActiveLoaderIndex(endOfMinute), expectedIdx);
  }

  // Negative epoch mathematical modulo safety
  assert.equal(computeLoaderIndexForEpoch(-1, loaderCount), loaderCount - 1);
  assert.equal(computeLoaderIndexForEpoch(-60_000, loaderCount), loaderCount - 1);
  assert.equal(computeLoaderIndexForEpoch(-60_001, loaderCount), loaderCount - 2);

  // 2b. Unified 1-minute surface backdrop rotation (Canvas unified across Beranda/Catatan; Chrome offset +1)
  assert.equal(computeRotationIndexForEpoch(baseAlignedEpoch, 52, 0), computeRotationIndexForEpoch(baseAlignedEpoch + 59_999, 52, 0));
  assert.equal(computeRotationIndexForEpoch(baseAlignedEpoch, 52, 1), (computeRotationIndexForEpoch(baseAlignedEpoch, 52, 0) + 1) % 52);

  const bucket0 = getServerMinuteBucket(baseAlignedEpoch);
  const surfaceAtBucket0 = computeSurfaceIndices(bucket0, 52, 15);
  assert.equal(surfaceAtBucket0.loginDark, surfaceAtBucket0.dashboardDark);
  assert.equal(surfaceAtBucket0.archiveDark, surfaceAtBucket0.dashboardDark);
  assert.equal(surfaceAtBucket0.chromeDark, (surfaceAtBucket0.dashboardDark + 1) % 52);
  assert.equal(surfaceAtBucket0.archiveLight, surfaceAtBucket0.dashboardLight);
  assert.equal(surfaceAtBucket0.chromeLight, (surfaceAtBucket0.dashboardLight + 1) % 15);

  const surfaceNextMinute = computeSurfaceIndices(bucket0 + 1, 52, 15);
  assert.equal(surfaceNextMinute.dashboardDark, (surfaceAtBucket0.dashboardDark + 1) % 52);
  assert.equal(surfaceNextMinute.dashboardLight, (surfaceAtBucket0.dashboardLight + 1) % 15);

  // 2b-ii. Dedicated Chrome surface pools (Navbar, Sidebar, PageHeader) deterministic wrap-around
  const chromeCounts = {
    navbarDark: 2,
    navbarLight: 4,
    sidebarDark: 2,
    sidebarLight: 4,
    pageHeaderDark: 3,
    pageHeaderLight: 4,
  };
  const chromeNeg = computeChromeSurfaceIndices(-1, chromeCounts);
  assert.equal(chromeNeg.navbarLight, 3);
  assert.equal(chromeNeg.sidebarLight, 0);
  assert.equal(chromeNeg.pageHeaderLight, 1);
  assert.equal(chromeNeg.pageHeaderDark, 1);
  const chromeZero = computeChromeSurfaceIndices(0, chromeCounts);
  assert.equal(chromeZero.navbarLight, 0);
  assert.equal(chromeZero.sidebarLight, 1);
  assert.equal(chromeZero.pageHeaderLight, 2);
  assert.equal(chromeZero.pageHeaderDark, 2);

  // 2c. 5-Minute Server-Time Chrome Variant Rotation (0..4)
  assert.equal(CHROME_VARIANTS.length, 5);
  const fiveMinAligned = 1_760_000_400_000; // divisible by 300,000
  assert.equal(fiveMinAligned % 300_000, 0);
  const base5Bucket = getServerFiveMinuteBucket(fiveMinAligned);
  assert.equal(getServerFiveMinuteBucket(fiveMinAligned + 299_999), base5Bucket);
  assert.equal(getServerFiveMinuteBucket(fiveMinAligned + 300_000), base5Bucket + 1);
  assert.equal(getMsUntilNextServerFiveMinute(fiveMinAligned + 60_000), 240_025);
  assert.equal(computeChromeVariantIndex(-1, 5), 4);
  for (let i = 0; i < 12; i += 1) {
    assert.equal(computeChromeVariantIndex(base5Bucket + i, 5), ((base5Bucket + i) % 5 + 5) % 5);
  }

  // 2c. 1-minute Woodcraft Card & Popup style rotation (10 models: 01..10)
  for (let step = 0; step < 25; step += 1) {
    const startOfMinute = baseAlignedEpoch + step * 60_000;
    const endOfMinute = startOfMinute + 59_999;
    const startBucket = getServerMinuteBucket(startOfMinute);
    const endBucket = getServerMinuteBucket(endOfMinute);
    assert.equal(startBucket, endBucket);

    const cardIdx = ((startBucket % 10) + 10) % 10;
    const expectedIdx = step % 10;
    assert.equal(cardIdx, expectedIdx);
    const cardStyleNum = String(cardIdx + 1).padStart(2, '0');
    assert.equal(cardStyleNum, String(expectedIdx + 1).padStart(2, '0'));
  }

  // 3. Positive and negative server offsets
  __resetServerTimeForTests();
  let notifications = 0;
  const unsub = subscribeServerTime(() => {
    notifications += 1;
  });

  // Client is 3 minutes behind server (+180,000ms offset)
  const clientNow = baseAlignedEpoch + 10_000;
  const serverAhead = clientNow + 180_000;
  assert.equal(updateServerTimeFromEpoch(serverAhead, clientNow), true);
  assert.equal(hasServerTimeSynced(), true);
  assert.equal(getServerOffsetMs(), 180_000);
  assert.equal(getActiveLoaderIndex(clientNow), (baseLoaderOffset + 3) % loaderCount);
  assert.equal(notifications, 1);

  // Next minute countdown math: 10,000ms elapsed in server minute -> 50,000 + 25 = 50,025ms
  assert.equal(getMsUntilNextServerMinute(clientNow), 50_025);

  // Client is 2 minutes ahead of server (-120,000ms offset -> wrap-around by loaderCount)
  const serverBehind = baseAlignedEpoch - 120_000 + 10_000;
  assert.equal(updateServerTimeFromHeaders({ 'X-Server-Time': String(serverBehind) }, clientNow), true);
  assert.equal(getServerOffsetMs(), -120_000);
  assert.equal(getActiveLoaderIndex(clientNow), (baseLoaderOffset - 2 + loaderCount) % loaderCount);
  assert.equal(notifications, 2);

  // Fallback HTTP Date header parsing (works on initial sync, rejected once ms-accurate sync exists)
  __resetServerTimeForTests();
  const utcDateHeader = new Date(baseAlignedEpoch + 4 * 60_000).toUTCString();
  assert.equal(updateServerTimeFromHeaders({ date: utcDateHeader }, baseAlignedEpoch), true);
  assert.equal(getActiveLoaderIndex(baseAlignedEpoch), (baseLoaderOffset + 4) % loaderCount);

  // 3b. NTP RTT/2 midpoint estimation & slow-API anti-ping-pong rejection
  __resetServerTimeForTests();
  const sampleClientNow = baseAlignedEpoch + 10_000;
  // Fast authoritative /api/time sync (RTT = 40ms -> halfRtt = +20ms, true offset = +520ms)
  assert.equal(
    updateServerTimeFromEpoch(sampleClientNow + 500, sampleClientNow, { rttMs: 40, source: 'time' }),
    true
  );
  assert.equal(getServerOffsetMs(), 520);

  // Slow cold-start DB API response (RTT = 1500ms) must be rejected so offset does not ping-pong
  assert.equal(
    updateServerTimeFromHeaders(
      { 'x-server-time': String(sampleClientNow - 1_500) },
      sampleClientNow,
      { rttMs: 1500, source: 'api' }
    ),
    false
  );
  assert.equal(getServerOffsetMs(), 520);

  // Coarse 1-second HTTP Date header from an API response must also be rejected once synced
  assert.equal(
    updateServerTimeFromHeaders(
      { date: new Date(sampleClientNow - 5_000).toUTCString() },
      sampleClientNow,
      { rttMs: 80, source: 'api' }
    ),
    false
  );
  assert.equal(getServerOffsetMs(), 520);

  unsub();

  // 4. Live Express HTTP verification of /api/time, /api/health, X-Server-Time, and CORS exposedHeaders
  __resetServerTimeForTests();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    // 4a. Zero-DB /api/time endpoint
    const timeRes = await fetch(`http://127.0.0.1:${port}/api/time`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(timeRes.status, 200);
    assert.ok(
      (timeRes.headers.get('cache-control') || '').toLowerCase().includes('no-store'),
      'Expected /api/time to send Cache-Control: no-store'
    );
    const timeHeader = Number(timeRes.headers.get('x-server-time'));
    const timeBody = await timeRes.json();
    assert.equal(typeof timeBody.serverEpochMs, 'number');
    assert.ok(Math.abs(timeBody.serverEpochMs - timeHeader) < 2000);

    // 4b. /api/health & CORS Access-Control-Expose-Headers
    const res = await fetch(`http://127.0.0.1:${port}/api/health`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(res.status, 200);

    const exposed = res.headers.get('access-control-expose-headers') || '';
    assert.ok(
      exposed.toLowerCase().includes('x-server-time'),
      `Expected Access-Control-Expose-Headers to include X-Server-Time, got: ${exposed}`
    );

    const xServerTime = Number(res.headers.get('x-server-time'));
    assert.ok(Number.isFinite(xServerTime) && xServerTime > 1_700_000_000_000);

    const body = await res.json();
    assert.equal(typeof body.serverEpochMs, 'number');
    assert.ok(Math.abs(body.serverEpochMs - xServerTime) < 2000);

    await ensureServerTimeSync(`http://127.0.0.1:${port}/api`);
    assert.equal(hasServerTimeSynced(), true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  console.log('[PASS] All server-time 1-minute rotation, offset, and HTTP header tests passed!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
