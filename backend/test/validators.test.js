const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { validateIngestBatch, hashAgentToken } = require('../validators/ingestValidator');
const { validateLogQuery } = require('../validators/logValidator');
const {
  validateVulnerabilityQuery,
  validateCreateVulnerability,
  validateUpdateVulnerability,
} = require('../validators/vulnerabilityValidator');
const { validateCreateOwnership, validateReviewOwnership } = require('../validators/ownershipValidator');
const { computeRisk, classify } = require('../repositories/riskRepository');
const { resolveProbeTarget } = require('../services/schedulerService');
const { normalizeVulnerability, authorizeVulnerabilityUpdate } = require('../services/vulnerabilityService');
const { normalizeRisk } = require('../services/riskService');

const EVENT = {
  event_id: 'evt-1',
  timestamp: '2026-12-31T00:00:00Z',
  hostname: 'AKADEMIK.LAB.TEST',
  method: 'GET',
  path: '/health',
  status: 200,
  request_time: 0.12,
  test_id: 'I01-1',
};

test('ingest validator normalizes event and rejects invalid batch', () => {
  const batch = validateIngestBatch({ schema_version: 1, batch_id: 'b1', events: [EVENT] });
  assert.equal(batch.events[0].hostname, 'akademik.lab.test');
  assert.equal(batch.events[0].timestamp, '2026-12-31T00:00:00.000Z');
  assert.throws(() => validateIngestBatch({ schema_version: 1, batch_id: 'b1', events: [] }), /1 sampai 100/);
  assert.throws(() => validateIngestBatch({ schema_version: 1, batch_id: 'b1', events: [{ ...EVENT, status: 99 }] }), /status/);
  assert.throws(() => validateIngestBatch({ schema_version: 1, batch_id: 'b1', events: [{ ...EVENT, timestamp: 'bad' }] }), /timestamp/);
});

test('agent token hashing is stable SHA-256 hex', () => {
  assert.equal(hashAgentToken('abc').length, 64);
  assert.equal(hashAgentToken('abc'), hashAgentToken('abc'));
});

test('log query validates status range and dates', () => {
  assert.equal(validateLogQuery({ status: '200', asset_id: 'ast-001' }).status, 200);
  assert.equal(validateLogQuery({ asset_id: 'ast-001' }).asset_id, 'AST-001');
  assert.throws(() => validateLogQuery({ from: '2026-02-01', to: '2026-01-01' }), /Rentang waktu/);
  assert.throws(() => validateLogQuery({ status: '999' }), /100 sampai 599/);
});

test('vulnerability and ownership validators enforce boundaries', () => {
  assert.equal(validateVulnerabilityQuery({ severity: 'tinggi' }).severity, 'tinggi');
  assert.throws(() => validateVulnerabilityQuery({ severity: 'unknown' }), /Severity/);

  const vuln = validateCreateVulnerability({
    sim_code: 'SIM-VULN-099', asset_id: 'ast-001', title: 'Uji', score: 9.06,
  });
  assert.equal(vuln.score, 9.1);
  assert.equal(vuln.asset_id, 'AST-001');
  assert.throws(() => validateCreateVulnerability({ sim_code: 'bad', asset_id: 'AST-001', title: 'x', score: 5 }), /sim_code/);
  assert.throws(() => validateCreateVulnerability({ sim_code: 'SIM-VULN-099', asset_id: 'AST-001', title: 'x', score: 11 }), /score/);

  const claim = validateCreateOwnership({ asset_id: 'ast-001', action: 'claim', reason: 'uji' });
  assert.equal(claim.action, 'claim');
  assert.throws(() => validateCreateOwnership({ asset_id: 'AST-001', action: 'delete', reason: 'x' }), /action/);
  assert.equal(validateReviewOwnership({ status: 'approved' }).status, 'approved');
  assert.throws(() => validateReviewOwnership({ status: 'pending' }), /approved atau rejected/);
});

test('vulnerability workflow restricts PIC fields, transitions, and closing', () => {
  const admin = { role: 'admin' };
  const pic = { role: 'pic' };
  const open = { status: 'terbuka' };
  const waiting = { status: 'menunggu_verifikasi' };

  assert.deepEqual(validateUpdateVulnerability({ status: 'ditangani' }), { status: 'ditangani' });
  assert.throws(() => validateUpdateVulnerability({}), /Tidak ada field/);

  assert.doesNotThrow(() => authorizeVulnerabilityUpdate({
    user: pic, existing: open, updates: { status: 'ditangani' },
  }));
  assert.throws(() => authorizeVulnerabilityUpdate({
    user: pic, existing: open, updates: { status: 'ditutup' },
  }), /Transisi status/);
  assert.throws(() => authorizeVulnerabilityUpdate({
    user: pic, existing: open, updates: { score: 1 },
  }), /PIC hanya/);
  assert.throws(() => authorizeVulnerabilityUpdate({
    user: pic, existing: waiting, updates: { status: 'ditutup' },
  }), /Hanya admin/);
  assert.doesNotThrow(() => authorizeVulnerabilityUpdate({
    user: admin, existing: waiting, updates: { status: 'ditutup' },
  }));
  assert.throws(() => authorizeVulnerabilityUpdate({
    user: admin, existing: open, updates: { status: 'ditutup' },
  }), /Transisi status/);
});

test('risk formula matches documented levels', () => {
  const result = computeRisk({ criticality: 'tinggi', maxVulnScore: 8, failedChecks: 1, totalChecks: 4 });
  assert.equal(result.risk_score, 67.5);
  assert.equal(result.risk_level, 'tinggi');
  const critical = computeRisk({ criticality: 'sangat_tinggi', maxVulnScore: 8, failedChecks: 1, totalChecks: 4 });
  assert.equal(critical.risk_score, 75);
  assert.equal(critical.risk_level, 'kritis');
  assert.equal(classify(24.99), 'rendah');
  assert.equal(classify(25), 'sedang');
  assert.equal(classify(50), 'tinggi');
  assert.equal(classify(75), 'kritis');
  assert.equal(computeRisk({ criticality: 'rendah', maxVulnScore: null, failedChecks: 0, totalChecks: 0 }).risk_score, null);
});

test('service normalizers convert PostgreSQL numeric strings to numbers', () => {
  const vuln = normalizeVulnerability({ id: 1, score: '8.5', unit_id: '2' });
  assert.equal(vuln.score, 8.5);
  assert.equal(vuln.unit_id, 2);
  const risk = normalizeRisk({ asset_id: 'AST-001', unit_id: '2', risk_score: '67.50', v_value: '0.800', k_value: '0.750', u_value: '0.250' });
  assert.equal(risk.risk_score, 67.5);
  assert.equal(risk.unit_id, 2);
  assert.equal(normalizeRisk({ asset_id: 'AST-002', unit_id: '1', risk_score: null }).risk_score, null);
});

test('scheduler resolves tunnel target with Host header fallback', () => {
  const previous = process.env.SCHEDULER_TUNNEL_T01;
  process.env.SCHEDULER_TUNNEL_T01 = 'http://127.0.0.1:8081';
  try {
    const target = resolveProbeTarget({ hostname: 'akademik.lab.test', endpoint: 'http://akademik.lab.test/health' });
    assert.equal(target.url, 'http://127.0.0.1:8081/health');
    assert.equal(target.host, 'akademik.lab.test');
    const direct = resolveProbeTarget({ hostname: 'lain.lab.test', endpoint: 'https://lain.lab.test/health' });
    assert.equal(direct.url, 'https://lain.lab.test/health');
  } finally {
    if (previous === undefined) delete process.env.SCHEDULER_TUNNEL_T01;
    else process.env.SCHEDULER_TUNNEL_T01 = previous;
  }
});

test('dashboard endpoint requires authentication', async () => {
  const app = require('../app');
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/api/dashboard`);
    assert.equal(response.status, 401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('ingest rejects request without agent token before touching database', async () => {
  const app = require('../app');
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/api/ingest/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schema_version: 1, batch_id: 's02-test', events: [EVENT] }),
    });
    assert.equal(response.status, 401);

    const invalidBody = await fetch(`http://127.0.0.1:${port}/api/ingest/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: [] }),
    });
    assert.equal(invalidBody.status, 401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('app health route responds without database', async () => {
  const app = require('../app');
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
