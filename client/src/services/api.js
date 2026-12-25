import axios from 'axios';
import { updateServerTimeFromHeaders } from '../utils/serverTime';

const getApiBaseUrl = () => {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    const isLocalhost = host === 'localhost' || host === '127.0.0.1';
    if (!isLocalhost) {
      return '/api';
    }
  }
  return import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api');
};

export const API_BASE_URL = getApiBaseUrl();

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 12000,
});

apiClient.interceptors.request.use((config) => {
  config._reqStartMs = Date.now();
  const token = localStorage.getItem('vaultra_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const VERCEL_500_FRIENDLY_MESSAGE =
  'Layanan server sedang bermasalah (500). Periksa konfigurasi DATABASE_URL di server.';

export function extractErrorMessage(error) {
  const data = error?.response?.data;
  const candidates = [
    typeof data === 'string' ? data : null,
    data?.error,
    data?.error?.message,
    data?.message,
    error?.message,
  ];

  for (const raw of candidates) {
    if (typeof raw === 'string' && raw.trim()) {
      const trimmed = raw.trim();
      if (trimmed.includes('FUNCTION_INVOCATION_FAILED')) {
        return VERCEL_500_FRIENDLY_MESSAGE;
      }
      if (
        trimmed === 'Network Error' ||
        trimmed.includes('ERR_CONNECTION_REFUSED') ||
        trimmed.startsWith('timeout of ')
      ) {
        return 'Tidak dapat terhubung ke server brankas. Pastikan koneksi atau backend aktif.';
      }
      return trimmed.slice(0, 200);
    }
  }

  return 'Terjadi kesalahan pada server';
}

apiClient.interceptors.response.use(
  (response) => {
    const startMs = Number(response?.config?._reqStartMs);
    const rttMs = Number.isFinite(startMs) ? Math.max(0, Date.now() - startMs) : null;
    updateServerTimeFromHeaders(response?.headers, Date.now(), { rttMs, source: 'api' });
    return response.data;
  },
  (error) => {
    const startMs = Number(error?.config?._reqStartMs);
    const rttMs = Number.isFinite(startMs) ? Math.max(0, Date.now() - startMs) : null;
    updateServerTimeFromHeaders(error?.response?.headers, Date.now(), { rttMs, source: 'api' });
    const message = String(extractErrorMessage(error));

    if (error?.response?.status === 401) {
      const reqUrl = String(error?.config?.url || '');
      const isAuthAttempt = reqUrl.includes('/auth/login') || reqUrl.includes('/auth/register');
      if (typeof window !== 'undefined' && !isAuthAttempt && localStorage.getItem('vaultra_token')) {
        window.dispatchEvent(new CustomEvent('vaultra:unauthorized'));
      }
    }

    const enhancedError = new Error(message);
    enhancedError.normalizedMessage = message;
    enhancedError.status = error?.response?.status;
    enhancedError.response = error?.response;
    return Promise.reject(enhancedError);
  }
);

// Items API
export async function getItems(params = null) {
  return apiClient.get('/items', params ? { params } : undefined);
}

export async function getItemById(id) {
  return apiClient.get(`/items/${id}`);
}

export async function createItem(data) {
  return apiClient.post('/items', data);
}

export async function importItems(items, guestCreator = '') {
  return apiClient.post('/items/import', { items, guestCreator });
}

export async function updateItem(id, data) {
  return apiClient.put(`/items/${id}`, data);
}

export async function deleteItem(id) {
  return apiClient.delete(`/items/${id}`);
}

export function deleteItemKeepalive(id, explicitToken = null) {
  const token =
    explicitToken ??
    (typeof localStorage !== 'undefined' ? localStorage.getItem('vaultra_token') : null);
  fetch(`${API_BASE_URL}/items/${id}`, {
    method: 'DELETE',
    keepalive: true,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  }).catch(() => {});
}

// Quick Links / Text Notes API (Catatan Link)
export async function getQuickLinks(params = null) {
  return apiClient.get('/quick-links', params ? { params } : undefined);
}

export async function createQuickLink(content, isPrivate = false, groupId = null) {
  return apiClient.post('/quick-links', {
    content,
    isPrivate: groupId ? false : Boolean(isPrivate),
    ...(groupId ? { groupId } : {}),
  });
}

export async function updateQuickLink(id, content, isPrivate, groupId) {
  const payload = { content };
  if (isPrivate !== undefined) payload.isPrivate = Boolean(isPrivate);
  if (groupId !== undefined) payload.groupId = groupId || null;
  return apiClient.put(`/quick-links/${id}`, payload);
}

export async function deleteQuickLink(id) {
  return apiClient.delete(`/quick-links/${id}`);
}

export function deleteQuickLinkKeepalive(id, explicitToken = null) {
  const token =
    explicitToken ??
    (typeof localStorage !== 'undefined' ? localStorage.getItem('vaultra_token') : null);
  fetch(`${API_BASE_URL}/quick-links/${id}`, {
    method: 'DELETE',
    keepalive: true,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  }).catch(() => {});
}

// Auth API
export async function register({ username, name, password }) {
  const data = await apiClient.post('/auth/register', { username, name, password });
  if (data.token) {
    localStorage.setItem('vaultra_token', data.token);
    localStorage.setItem('vaultra_user', JSON.stringify(data.user));
  }
  return data;
}

export async function login({ username, password }) {
  const data = await apiClient.post('/auth/login', { username, password });
  if (data.token) {
    localStorage.setItem('vaultra_token', data.token);
    localStorage.setItem('vaultra_user', JSON.stringify(data.user));
  }
  return data;
}

export async function replaceInitialAdmin({ newUsername, newName, newPassword }) {
  const data = await apiClient.post('/auth/replace-initial-admin', {
    newUsername,
    newName,
    newPassword,
  });
  if (data.token) {
    localStorage.setItem('vaultra_token', data.token);
    localStorage.setItem('vaultra_user', JSON.stringify(data.user));
  }
  return data;
}

export async function getMe() {
  return apiClient.get('/auth/me');
}

export async function updateMe({ name, currentPassword, newPassword }) {
  const payload = {};
  if (name !== undefined) payload.name = name;
  if (currentPassword) payload.currentPassword = currentPassword;
  if (newPassword) payload.newPassword = newPassword;

  const data = await apiClient.put('/auth/me', payload);
  if (data?.token) {
    localStorage.setItem('vaultra_token', data.token);
  }
  if (data?.user) {
    localStorage.setItem('vaultra_user', JSON.stringify(data.user));
  }
  return data;
}

export async function getUsers() {
  return apiClient.get('/auth/users');
}

// Admin User Management API
export async function createUserByAdmin({ username, name, password, role = 'user' }) {
  return apiClient.post('/auth/users', { username, name, password, role });
}

export async function resetUserPasswordByAdmin(id, password) {
  return apiClient.patch(`/auth/users/${id}/password`, { password });
}

export async function deleteUserByAdmin(id) {
  return apiClient.delete(`/auth/users/${id}`);
}

export function logout() {
  localStorage.removeItem('vaultra_token');
  localStorage.removeItem('vaultra_user');
}

export function getCurrentUser() {
  try {
    const userStr = localStorage.getItem('vaultra_user');
    return userStr ? JSON.parse(userStr) : null;
  } catch {
    return null;
  }
}

// Groups API (Grup Terpadu)
export async function getGroups() {
  return apiClient.get('/groups');
}

export async function createGroup(data) {
  return apiClient.post('/groups', data);
}

export async function joinGroup({ identifier, password }) {
  return apiClient.post('/groups/join', { identifier, password });
}

export async function updateGroup(id, data) {
  return apiClient.put(`/groups/${id}`, data);
}

export async function deleteGroup(id) {
  return apiClient.delete(`/groups/${id}`);
}

export async function getGroupMembers(id) {
  return apiClient.get(`/groups/${id}/members`);
}

export async function addGroupMember(id, username) {
  return apiClient.post(`/groups/${id}/members`, { username });
}

export async function removeGroupMember(groupId, userId) {
  return apiClient.delete(`/groups/${groupId}/members/${userId}`);
}

// File Notes API (Catatan File)
export async function getFiles(params = null) {
  return apiClient.get('/files', params ? { params } : undefined);
}

export async function uploadFile({ file, title = '', isPrivate = false, groupId = null }) {
  const formData = new FormData();
  formData.append('file', file);
  if (title && title.trim()) formData.append('title', title.trim());
  formData.append('isPrivate', groupId ? 'false' : String(Boolean(isPrivate)));
  if (groupId) formData.append('groupId', String(groupId));

  return apiClient.post('/files', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000,
  });
}

export async function updateFile(id, data) {
  return apiClient.put(`/files/${id}`, data);
}

export async function deleteFile(id) {
  return apiClient.delete(`/files/${id}`);
}

export async function fetchFileBlob(id, { preview = false } = {}) {
  const token =
    typeof localStorage !== 'undefined' ? localStorage.getItem('vaultra_token') : null;
  const query = preview ? '?preview=1' : '';
  const response = await axios.get(`${API_BASE_URL}/files/${id}/download${query}`, {
    responseType: 'blob',
    timeout: 60000,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  return response.data;
}

export async function checkHealth() {
  return apiClient.get('/health');
}

export default apiClient;
