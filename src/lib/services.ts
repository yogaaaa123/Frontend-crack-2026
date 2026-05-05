import api from './api';

// Auth
export const authService = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }),
};

// Users
export const userService = {
  findAll: (skip?: number, take?: number) =>
    api.get('/users', { params: { skip, take } }),
  findOne: (id: string) => api.get(`/users/${id}`),
  create: (data: any) => api.post('/users', data),
  update: (id: string, data: any) => api.patch(`/users/${id}`, data),
  remove: (id: string) => api.delete(`/users/${id}`),
  changePassword: (id: string, data: { currentPassword: string; newPassword: string }) =>
    api.patch(`/users/${id}/change-password`, data),
};

// Categories
export const categoryService = {
  findAll: () => api.get('/categories'),
  findOne: (id: string) => api.get(`/categories/${id}`),
  create: (data: any) => api.post('/categories', data),
  update: (id: string, data: any) => api.patch(`/categories/${id}`, data),
  remove: (id: string) => api.delete(`/categories/${id}`),
};

// Suppliers
export const supplierService = {
  findAll: () => api.get('/suppliers'),
  findOne: (id: string) => api.get(`/suppliers/${id}`),
  create: (data: any) => api.post('/suppliers', data),
  update: (id: string, data: any) => api.patch(`/suppliers/${id}`, data),
  remove: (id: string) => api.delete(`/suppliers/${id}`),
};

// Products
export const productService = {
  findAll: () => api.get('/products'),
  findOne: (id: string) => api.get(`/products/${id}`),
  create: (data: any) => api.post('/products', data),
  update: (id: string, data: any) => api.patch(`/products/${id}`, data),
  remove: (id: string) => api.delete(`/products/${id}`),
};

// Inventory
export const inventoryService = {
  adjustStock: (data: any) => api.post('/inventory/adjust', data),
  getLowStock: () => api.get('/inventory/low-stock'),
  checkReorder: (productId: string) => api.get(`/inventory/check-reorder/${productId}`),
};

// Sales
export const salesService = {
  create: (data: any) => api.post('/sales', data),
  createPending: (data: any) => api.post('/sales/pending', data),
  findAll: (params?: any) => api.get('/sales', { params }),
  findOne: (id: string) => api.get(`/sales/${id}`),
  complete: (id: string) => api.patch(`/sales/${id}/complete`),
  cancel: (id: string) => api.patch(`/sales/${id}/cancel`),
};

// Purchase
export const purchaseService = {
  create: (data: any) => api.post('/purchase', data),
  createPending: (data: any) => api.post('/purchase/pending', data),
  findAll: (params?: any) => api.get('/purchase', { params }),
  findOne: (id: string) => api.get(`/purchase/${id}`),
  receive: (id: string) => api.patch(`/purchase/${id}/receive`),
  cancel: (id: string) => api.patch(`/purchase/${id}/cancel`),
  supplierSummary: (supplierId: string) =>
    api.get(`/purchase/supplier-summary/${supplierId}`),
};

// Returns
export const returnService = {
  create: (data: any) => api.post('/returns', data),
  findAll: () => api.get('/returns'),
  findOne: (id: string) => api.get(`/returns/${id}`),
};

// AI Chat — uses raw axios to bypass response interceptor
import axios from 'axios';

const aiApi = axios.create({
  baseURL: '/api/proxy',
  headers: { 'Content-Type': 'application/json' },
});

export const aiChatService = {
  sendMessage: (message: string, history?: { role: string; content: string }[]) =>
    aiApi.post('/ai/chat', { message, history: history || [] }),
  getHistory: () => aiApi.get('/ai/chat/history'),
  clearHistory: () => aiApi.delete('/ai/chat/history'),
};

// Health
export const healthService = {
  check: () => api.get('/health'),
};
