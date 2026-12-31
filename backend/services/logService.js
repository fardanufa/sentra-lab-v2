const logRepository = require('../repositories/logRepository');

function flattenLog(row) {
  const payload = row.payload && typeof row.payload === 'object' ? row.payload : {};
  return {
    id: row.event_id,
    event_id: row.event_id,
    asset_id: row.asset_id,
    hostname: payload.hostname || row.asset_hostname,
    method: payload.method || 'GET',
    path: payload.path || '/',
    status: Number(payload.status) || 0,
    request_time: Number(payload.request_time) || 0,
    test_id: typeof payload.test_id === 'string' ? payload.test_id : '',
    agent_id: row.agent_id,
    source: row.source,
    event_at: row.event_at,
    received_at: row.received_at,
    data_origin: row.data_origin,
    payload,
  };
}

async function listLogs({ user, filters }) {
  const { rows, total } = await logRepository.listLogs(filters, user);
  return {
    data: rows.map(flattenLog),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      total_pages: Math.ceil(total / filters.limit) || 1,
    },
  };
}

module.exports = { listLogs, flattenLog };
