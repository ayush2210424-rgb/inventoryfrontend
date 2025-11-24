import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  // Use a fresh request without Authorization header for login
  login: (credentials) => axios.post(`${API_BASE_URL}/auth/login`, credentials, {
    headers: { 'Content-Type': 'application/json' },
  }),
  getMe: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
};

// Products API
export const productsAPI = {
  getAll: (params) => api.get('/products', { params }),
  getById: (id) => api.get(`/products/${id}`),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
  getLowStock: (threshold) => api.get('/products/low-stock', { params: { threshold } }),
  getCategories: () => api.get('/products/categories/list'),
};

// Sales API
export const salesAPI = {
  getAll: (params) => api.get('/sales', { params }),
  getById: (id) => api.get(`/sales/${id}`),
  create: (data) => api.post('/sales', data),
  getStats: (period) => api.get('/sales/stats/summary', { params: { period } }),
};

// Stock Entries API
export const stockEntriesAPI = {
  getAll: (params) => api.get('/stock-entries', { params }),
  getById: (id) => api.get(`/stock-entries/${id}`),
  create: (data) => api.post('/stock-entries', data),
  getStats: (period) => api.get('/stock-entries/stats/summary', { params: { period } }),
};

// Dashboard API
export const dashboardAPI = {
  getStats: () => api.get('/dashboard/stats'),
  getSalesChart: () => api.get('/dashboard/sales-chart'),
  getCategoryDistribution: () => api.get('/dashboard/category-distribution'),
  getLowStockAlerts: () => api.get('/dashboard/low-stock-alerts'),
};

// Settings API
export const settingsAPI = {
  get: () => api.get('/settings'),
  update: (data) => api.put('/settings', data),
  updateLowStockThreshold: (threshold) => api.put('/settings/low-stock-threshold', { threshold }),
  toggleEmailNotifications: (enabled) => api.put('/settings/email-notifications', { enabled }),
};

export default api;
