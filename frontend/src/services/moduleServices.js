import { USE_MOCK, apiRequest, normalizePagination } from './api';
import {
  MOCK_ASSETS,
  MOCK_AUDIT_LOGS,
  MOCK_LOG_EVENTS,
  MOCK_NOTIFICATIONS,
  MOCK_OWNERSHIP_REQUESTS,
  MOCK_RISK_ITEMS,
  MOCK_USERS_DIRECTORY,
  MOCK_VULNERABILITIES,
} from './mockModuleData';

function toQueryString(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      sp.set(key, String(value));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export async function listAssets({ page = 1, limit = 6, search = '', unit_id, criticality, user } = {}) {
  if (USE_MOCK) {
    let rows = [...MOCK_ASSETS];
    if (user && user.role !== 'admin' && user.unit_id) {
      rows = rows.filter((item) => item.unit_id === user.unit_id);
    }
    if (unit_id) rows = rows.filter((item) => item.unit_id === Number(unit_id));
    if (criticality) rows = rows.filter((item) => item.criticality === criticality);
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (item) =>
          item.id.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q) ||
          item.hostname.toLowerCase().includes(q)
      );
    }
    const total = rows.length;
    const start = (page - 1) * limit;
    return {
      data: rows.slice(start, start + limit),
      pagination: normalizePagination({ page, limit, total }),
    };
  }

  const res = await apiRequest(`/assets${toQueryString({ page, limit, search, unit_id, criticality })}`);
  return {
    data: res.data || [],
    pagination: normalizePagination(res.pagination),
  };
}

export async function getAssetDetail(id) {
  if (USE_MOCK) {
    const asset = MOCK_ASSETS.find((item) => item.id === id) || null;
    const history = MOCK_AUDIT_LOGS.filter((log) => log.entity === 'asset' && log.entity_id === id);
    return { data: asset, history };
  }
  return apiRequest(`/assets/${id}`);
}

export async function createAsset(payload) {
  if (USE_MOCK) {
    return { data: { id: `AST-${String(MOCK_ASSETS.length + 31).padStart(3, '0')}`, ...payload } };
  }
  return apiRequest('/assets', { method: 'POST', body: JSON.stringify(payload) });
}

export async function deleteAsset(id) {
  if (USE_MOCK) return { data: { id } };
  return apiRequest(`/assets/${id}`, { method: 'DELETE' });
}

export async function listAuditLogs({ page = 1, limit = 10, action = '' } = {}) {
  if (USE_MOCK) {
    const rows = action ? MOCK_AUDIT_LOGS.filter((row) => row.action === action) : MOCK_AUDIT_LOGS;
    return {
      data: rows,
      pagination: normalizePagination({ page, limit, total: rows.length }),
    };
  }
  const res = await apiRequest(`/audit-logs${toQueryString({ page, limit, action })}`);
  return {
    data: res.data || [],
    pagination: normalizePagination(res.pagination),
  };
}

export async function listLogs({ page = 1, limit = 100, source = '', asset_id = '', test_id = '', status = '' } = {}) {
  if (USE_MOCK) {
    let rows = [...MOCK_LOG_EVENTS];
    if (source) rows = rows.filter((item) => item.source === source);
    if (asset_id) rows = rows.filter((item) => item.asset_id === asset_id);
    if (test_id) rows = rows.filter((item) => item.test_id.includes(test_id));
    if (status) rows = rows.filter((item) => item.status === Number(status));
    const start = (page - 1) * limit;
    return {
      data: rows.slice(start, start + limit),
      pagination: normalizePagination({ page, limit, total: rows.length }),
    };
  }
  const res = await apiRequest(`/logs${toQueryString({ page, limit, source, asset_id, test_id, status })}`);
  return {
    data: res.data || [],
    pagination: normalizePagination(res.pagination),
  };
}

export async function listUptime({ page = 1, limit = 100, asset_id = '', status = '' } = {}) {
  if (USE_MOCK) {
    const rows = MOCK_ASSETS.slice(0, 5).map((asset, index) => ({
      id: index + 1,
      asset_id: asset.id,
      hostname: asset.hostname,
      asset_name: asset.name,
      unit_name: asset.unit_name,
      status: index === 2 ? 'offline' : 'online',
      response_ms: index === 2 ? null : 18 + index * 4,
      checked_at: new Date().toISOString(),
      data_origin: 'OBSERVED_LAB',
    }));
    return {
      data: rows,
      latest: rows,
      pagination: normalizePagination({ page, limit, total: rows.length }),
    };
  }
  const res = await apiRequest(`/uptime${toQueryString({ page, limit, asset_id, status })}`);
  return {
    data: res.data || [],
    latest: res.latest || [],
    pagination: normalizePagination(res.pagination),
  };
}

export async function listVulnerabilities({ page = 1, limit = 100, asset_id = '', status = '', severity = '' } = {}) {
  if (USE_MOCK) {
    let rows = [...MOCK_VULNERABILITIES];
    if (asset_id) rows = rows.filter((item) => item.asset_id === asset_id);
    if (status) rows = rows.filter((item) => item.status === status);
    const start = (page - 1) * limit;
    return {
      data: rows.slice(start, start + limit),
      pagination: normalizePagination({ page, limit, total: rows.length }),
    };
  }
  const res = await apiRequest(`/vulnerabilities${toQueryString({ page, limit, asset_id, status, severity })}`);
  return {
    data: res.data || [],
    pagination: normalizePagination(res.pagination),
  };
}

export async function updateVulnerability(id, payload) {
  if (USE_MOCK) return { data: { id, ...payload } };
  return apiRequest(`/vulnerabilities/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function listRisks({ asset_id = '' } = {}) {
  if (USE_MOCK) return { data: MOCK_RISK_ITEMS, distribution: {} };
  return apiRequest(`/risks${toQueryString({ asset_id })}`);
}

export async function listOwnershipRequests({ page = 1, limit = 100, status = '', asset_id = '' } = {}) {
  if (USE_MOCK) {
    let rows = [...MOCK_OWNERSHIP_REQUESTS];
    if (status) rows = rows.filter((item) => item.status === status);
    const start = (page - 1) * limit;
    return {
      data: rows.slice(start, start + limit),
      pagination: normalizePagination({ page, limit, total: rows.length }),
    };
  }
  const res = await apiRequest(`/ownership-requests${toQueryString({ page, limit, status, asset_id })}`);
  return {
    data: res.data || [],
    pagination: normalizePagination(res.pagination),
  };
}

export async function createOwnershipRequest(payload) {
  if (USE_MOCK) {
    return {
      data: {
        id: Date.now(),
        status: 'pending',
        created_at: new Date().toISOString(),
        data_origin: 'SYNTHETIC',
        ...payload,
      },
    };
  }
  return apiRequest('/ownership-requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function reviewOwnershipRequest(id, payload) {
  if (USE_MOCK) {
    return { data: { id, reviewed_at: new Date().toISOString(), ...payload } };
  }
  return apiRequest(`/ownership-requests/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function getMockLogs() {
  return MOCK_LOG_EVENTS;
}

export function getMockVulnerabilities() {
  return MOCK_VULNERABILITIES;
}

export function getMockRisks() {
  return MOCK_RISK_ITEMS;
}

export function getMockOwnershipRequests() {
  return MOCK_OWNERSHIP_REQUESTS;
}

export function getMockUsersDirectory() {
  return MOCK_USERS_DIRECTORY;
}

export function getMockNotifications() {
  return MOCK_NOTIFICATIONS;
}
