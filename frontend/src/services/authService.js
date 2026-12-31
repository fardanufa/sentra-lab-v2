import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../utils/constants';
import { ApiError, USE_MOCK, apiRequest } from './api';
import { MOCK_DEMO_PASSWORD, MOCK_USERS } from './mockData';

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getStoredSession() {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const rawUser = localStorage.getItem(USER_STORAGE_KEY);
  if (!token || !rawUser) return null;
  try {
    return { token, user: JSON.parse(rawUser) };
  } catch {
    clearSession();
    return null;
  }
}

export function saveSession({ token, user }) {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

export async function loginRequest({ email, password }) {
  if (USE_MOCK) {
    await delay(280);
    const normalized = String(email || '').trim().toLowerCase();
    const matched = MOCK_USERS.find(
      (item) =>
        item.email === normalized || item.email.split('@')[0] === normalized
    );
    if (!matched || password !== MOCK_DEMO_PASSWORD) {
      throw new ApiError('Email/username atau kata sandi tidak sesuai.', 401);
    }
    return {
      token: `mock-jwt-${matched.role}-${Date.now()}`,
      user: matched,
    };
  }

  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function getCurrentUserRequest() {
  if (USE_MOCK) {
    const stored = getStoredSession();
    if (!stored?.user) {
      throw new ApiError('Autentikasi diperlukan.', 401);
    }
    const matched = MOCK_USERS.find((item) => item.email === stored.user.email);
    if (!matched) {
      throw new ApiError('Akun tidak ditemukan atau tidak aktif.', 401);
    }
    return matched;
  }

  const payload = await apiRequest('/auth/me');
  return payload.user;
}
