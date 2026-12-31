import { TOKEN_STORAGE_KEY } from '../utils/constants';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export const USE_MOCK = String(import.meta.env.VITE_USE_MOCK ?? (import.meta.env.DEV ? 'true' : 'false')) === 'true';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export function normalizePagination(pagination = {}) {
  const page = Number(pagination.page) || 1;
  const limit = Number(pagination.limit) || 20;
  const total = Number(pagination.total) || 0;
  const rawTotalPages = pagination.total_pages ?? pagination.totalPages;
  const totalPages = Number(rawTotalPages) || Math.max(1, Math.ceil(total / limit));
  return { page, limit, total, totalPages };
}

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const message = payload?.error || `Permintaan gagal (HTTP ${response.status})`;
    if (response.status === 401 && unauthorizedHandler && !endpoint.startsWith('/auth/login')) {
      unauthorizedHandler();
    }
    throw new ApiError(message, response.status, payload);
  }

  return payload;
}
