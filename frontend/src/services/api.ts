import axios from 'axios';

const API_URL = '/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor - attach JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor - handle 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// ─────────────────────────────────────────────────────────────
// AUTH
// ─────────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (data: { email: string; password: string; name: string; role?: string }) =>
    api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post('/auth/change-password', { currentPassword, newPassword }),
};

// ─────────────────────────────────────────────────────────────
// PARTNERS
// ─────────────────────────────────────────────────────────────
export const partnersApi = {
  list: () => api.get('/partners'),
  get: (id: string) => api.get(`/partners/${id}`),
  create: (data: Record<string, unknown>) => api.post('/partners', data),
  update: (id: string, data: Record<string, unknown>) => api.put(`/partners/${id}`, data),
  delete: (id: string) => api.delete(`/partners/${id}`),
};

// ─────────────────────────────────────────────────────────────
// UPLOAD
// ─────────────────────────────────────────────────────────────
export const uploadApi = {
  uploadFile: (file: File, partnerId: string, onProgress?: (progress: number) => void) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('partnerId', partnerId);
    return api.post('/upload/file', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (onProgress && e.total) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      },
    });
  },
  uploadGoogleSheet: (sheetUrl: string, partnerId: string) =>
    api.post('/upload/google-sheet', { sheetUrl, partnerId }),
  history: (page = 1, limit = 20) =>
    api.get('/upload/history', { params: { page, limit } }),
  status: (id: string) => api.get(`/upload/status/${id}`),
};

// ─────────────────────────────────────────────────────────────
// COMMISSIONS
// ─────────────────────────────────────────────────────────────
export const commissionsApi = {
  list: (params?: Record<string, unknown>) => api.get('/commissions', { params }),
  get: (id: string) => api.get(`/commissions/${id}`),
  update: (id: string, data: Record<string, unknown>) => api.put(`/commissions/${id}`, data),
  delete: (id: string) => api.delete(`/commissions/${id}`),
};

// ─────────────────────────────────────────────────────────────
// SEARCH
// ─────────────────────────────────────────────────────────────
export const searchApi = {
  search: (params: Record<string, unknown>) => api.get('/search', { params }),
  universities: (q?: string) => api.get('/search/universities', { params: { q } }),
  courses: (q?: string, universityId?: string) =>
    api.get('/search/courses', { params: { q, universityId } }),
  compare: (universityId: string, courseId?: string) =>
    api.get(`/search/compare/${universityId}`, { params: { courseId } }),
};

// ─────────────────────────────────────────────────────────────
// DASHBOARD
// ─────────────────────────────────────────────────────────────
export const dashboardApi = {
  stats: () => api.get('/dashboard/stats'),
  activity: () => api.get('/dashboard/activity'),
};

// ─────────────────────────────────────────────────────────────
// ADMIN
// ─────────────────────────────────────────────────────────────
export const adminApi = {
  users: () => api.get('/admin/users'),
  updateUser: (id: string, data: Record<string, unknown>) => api.put(`/admin/users/${id}`, data),
  deleteUser: (id: string) => api.delete(`/admin/users/${id}`),
  auditLogs: (page = 1, limit = 50) => api.get('/admin/audit-logs', { params: { page, limit } }),
  stats: () => api.get('/admin/stats'),
};
