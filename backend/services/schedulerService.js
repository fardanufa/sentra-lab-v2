const http = require('http');
const https = require('https');
const db = require('../utils/db');
const uptimeRepository = require('../repositories/uptimeRepository');
const riskRepository = require('../repositories/riskRepository');

const TUNNEL_HOSTS_T01 = new Set(['akademik.lab.test', 'portal.lab.test']);
const TUNNEL_HOSTS_T02 = new Set(['layanan.lab.test']);

function resolveProbeTarget(asset) {
  const hostname = String(asset.hostname || '').toLowerCase();
  let base = null;
  if (TUNNEL_HOSTS_T01.has(hostname) && process.env.SCHEDULER_TUNNEL_T01) {
    base = process.env.SCHEDULER_TUNNEL_T01;
  } else if (TUNNEL_HOSTS_T02.has(hostname) && process.env.SCHEDULER_TUNNEL_T02) {
    base = process.env.SCHEDULER_TUNNEL_T02;
  }
  if (base) {
    return { url: `${base.replace(/\/$/, '')}/health`, host: hostname };
  }
  try {
    const url = new URL(asset.endpoint);
    return { url: asset.endpoint, host: url.host };
  } catch {
    return null;
  }
}

function probeAsset(asset, timeoutMs) {
  const target = resolveProbeTarget(asset);
  if (!target) return Promise.resolve({ status: 'offline', responseMs: null, httpStatus: null });
  const client = target.url.startsWith('https:') ? https : http;
  const started = Date.now();
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };
    const request = client.request(
      target.url,
      { method: 'GET', headers: { Host: target.host }, timeout: timeoutMs },
      (response) => {
        response.resume();
        const httpStatus = response.statusCode || null;
        finish({
          status: httpStatus && httpStatus >= 200 && httpStatus < 400 ? 'online' : 'offline',
          responseMs: Date.now() - started,
          httpStatus,
        });
      }
    );
    request.on('timeout', () => request.destroy(new Error('timeout')));
    request.on('error', () => finish({ status: 'offline', responseMs: null, httpStatus: null }));
    request.end();
  });
}

async function runSchedulerOnce({ timeoutMs } = {}) {
  const timeout = timeoutMs || Number(process.env.SCHEDULER_TIMEOUT || 5) * 1000;
  const assets = await db.query(`
    SELECT DISTINCT a.id, a.hostname, a.endpoint
    FROM assets a
    JOIN asset_agents aa ON aa.asset_id = a.id
    ORDER BY a.id ASC
  `);
  const probes = await Promise.all(
    assets.rows.map(async (asset) => ({ asset, result: await probeAsset(asset, timeout) }))
  );
  let online = 0;
  let offline = 0;
  for (const { asset, result } of probes) {
    await uptimeRepository.insertCheck({
      assetId: asset.id,
      status: result.status,
      responseMs: result.responseMs,
      httpStatus: result.httpStatus,
    });
    if (result.status === 'online') online += 1;
    else offline += 1;
  }
  await riskRepository.recomputeAll();
  return { checked: assets.rows.length, online, offline };
}

function startScheduler() {
  const intervalMs = Math.max(5, Number(process.env.SCHEDULER_INTERVAL || 30)) * 1000;
  let stopped = false;
  let timer = null;

  const tick = async () => {
    if (stopped) return;
    try {
      const summary = await runSchedulerOnce();
      console.log(`[scheduler] checked=${summary.checked} online=${summary.online} offline=${summary.offline}`);
    } catch (err) {
      console.error(`[scheduler] gagal menjalankan siklus: ${err.message}`);
    }
    if (!stopped) timer = setTimeout(tick, intervalMs);
  };

  tick();
  return {
    stop() {
      stopped = true;
      if (timer) clearTimeout(timer);
    },
  };
}

module.exports = { resolveProbeTarget, probeAsset, runSchedulerOnce, startScheduler };
