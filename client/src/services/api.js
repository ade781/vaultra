import axios from 'axios';

// Determine API base URL:
// In browser on Vercel or any non-localhost host, ALWAYS use relative '/api'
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

const API_BASE_URL = getApiBaseUrl();

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 12000,
});

// Attach JWT token if available
apiClient.interceptors.request.use((config) => {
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

  if (typeof data === 'string' && data.trim()) {
    const trimmed = data.trim();
    if (trimmed.includes('FUNCTION_INVOCATION_FAILED')) {
      return VERCEL_500_FRIENDLY_MESSAGE;
    }
    return trimmed.slice(0, 200);
  }

  if (data && typeof data === 'object') {
    if (typeof data.error === 'string' && data.error.trim()) {
      const trimmed = data.error.trim();
      if (trimmed.includes('FUNCTION_INVOCATION_FAILED')) {
        return VERCEL_500_FRIENDLY_MESSAGE;
      }
      return trimmed;
    }

    if (data.error && typeof data.error === 'object' && typeof data.error.message === 'string') {
      const trimmed = data.error.message.trim();
      if (trimmed.includes('FUNCTION_INVOCATION_FAILED')) {
        return VERCEL_500_FRIENDLY_MESSAGE;
      }
      if (trimmed) {
        return trimmed;
      }
    }

    if (typeof data.message === 'string' && data.message.trim()) {
      const trimmed = data.message.trim();
      if (trimmed.includes('FUNCTION_INVOCATION_FAILED')) {
        return VERCEL_500_FRIENDLY_MESSAGE;
      }
      return trimmed;
    }
  }

  if (typeof error?.message === 'string' && error.message.trim()) {
    const trimmed = error.message.trim();
    if (trimmed.includes('FUNCTION_INVOCATION_FAILED')) {
      return VERCEL_500_FRIENDLY_MESSAGE;
    }
    return trimmed;
  }

  return 'Terjadi kesalahan pada server';
}

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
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
export async function getItems() {
  return apiClient.get('/items');
}

export async function createItem(data) {
  return apiClient.post('/items', data);
}

export async function updateItem(id, data) {
  return apiClient.put(`/items/${id}`, data);
}

export async function deleteItem(id) {
  return apiClient.delete(`/items/${id}`);
}

// Quick Links / Text Notes API (Catatan Link)
export async function getQuickLinks() {
  return apiClient.get('/quick-links');
}

export async function createQuickLink(content) {
  return apiClient.post('/quick-links', { content });
}

export async function updateQuickLink(id, content) {
  return apiClient.put(`/quick-links/${id}`, { content });
}

export async function deleteQuickLink(id) {
  return apiClient.delete(`/quick-links/${id}`);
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

export async function getUsers() {
  return apiClient.get('/auth/users');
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

export async function checkHealth() {
  return apiClient.get('/health');
}

export default apiClient;
