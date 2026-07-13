import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    
    // Handle 401 Unauthorized - token expired or invalid
    if (status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    
    // Handle 500 Server Error
    if (status === 500) {
      console.error('Server error:', error.response.data);
    }

    return Promise.reject(error);
  }
);

// Generic API service methods
export const apiService = {
  get: (url, params) => api.get(url, { params }),
  post: (url, data) => api.post(url, data),
  put: (url, data) => api.put(url, data),
  delete: (url) => api.delete(url),
  patch: (url, data) => api.patch(url, data),
};

// Slogan API calls
export const sloganApi = {
  getAll: (params) => api.get('/slogans', { params }),
  create: (data) => api.post('/slogans', data),
  update: (id, data) => api.put(`/slogans/${id}`, data),
  delete: (id) => api.delete(`/slogans/${id}`),
};

// Group API calls
export const groupApi = {
  getAll: (params) => api.get('/groups', { params }),
  create: (data) => api.post('/groups', data),
  update: (id, data) => api.put(`/groups/${id}`, data),
  delete: (id) => api.delete(`/groups/${id}`),
};

// Display API calls
export const displayApi = {
  getByGroup: (groupId) => api.get(`/displays/group/${groupId}`),
  save: (data) => api.post('/displays', data),
  preview: (type, data) => api.post(`/displays/${type}/preview`, data),
  sync: (groupId) => api.post(`/displays/sync/${groupId}`),
};
// Settings API calls
export const settingsApi = {
  get: () => api.get('/settings'),
  save: (data) => api.post('/settings', data),
  getLanguages: () => api.get('/settings/languages'),
  saveLanguages: (data) => api.post('/settings/languages', data),
};

// Hardware/Communication API calls
export const hardwareApi = {
  getStatus: () => api.get('/hardware/status'),
  connect: (data) => api.post('/hardware/connect', data),
  disconnect: () => api.post('/hardware/disconnect'),
  sendRouteFile: (data) => api.post('/hardware/send-route-file', data),
  syncData: () => api.post('/hardware/sync-data'),
  sendGroupToDisplay: (data) => api.post('/hardware/send-group-to-display', data),
};

// Translation API calls
export const translateApi = {
  translate: (text) => api.post('/translate', { text }),
};

// CurNxtArrStop API calls
export const curNxtArrApi = {
  get: () => api.get('/settings/cur-nxt-arr'),
  save: (data) => api.post('/settings/cur-nxt-arr', data),
};

// Stop Labels API calls
export const stopLabelsApi = {
  getAll: () => api.get('/settings/stop-labels'),
  save: (data) => api.post('/settings/stop-labels', data),
};

// Font Config API calls
export const fontConfigApi = {
  get: () => api.get('/settings/font-config'),
  save: (data) => api.post('/settings/font-config', data),
};

export default api;