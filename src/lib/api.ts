import axios from 'axios';

// Base URL untuk proxy backend
const api = axios.create({
  baseURL: '/api/proxy',
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Helper untuk extract data dari response backend.
 * Handle berbagai format response:
 * - Array langsung: [...]
 * - NestJS/Java wrapper: { statusCode, data: [...] }
 * - NestJS wrapper with items: { statusCode, data: { items: [...] } }
 * - NestJS wrapper with named key: { statusCode, data: { products: [...] } }
 * - Spring Page: { content: [...], totalElements: N, ... }
 * - Named root key: { products: [...] }, { categories: [...] }, etc.
 * - Generic: { data: [...] }
 */
function extractResponseData(responseData: any): any {
  if (!responseData || typeof responseData !== 'object') {
    return responseData;
  }

  // If it's already an array, return it directly
  if (Array.isArray(responseData)) {
    return responseData;
  }

  // Cek apakah ini response NestJS/Java wrapper: { statusCode, data: ... }
  if ('statusCode' in responseData && 'data' in responseData) {
    const innerData = responseData.data;

    if (!innerData || typeof innerData !== 'object') {
      return innerData;
    }

    // If inner data is already an array
    if (Array.isArray(innerData)) {
      return innerData;
    }

    // Handle { items: [...] } format
    if ('items' in innerData) {
      return innerData.items;
    }

    // Handle { content: [...] } (Spring Page) format
    if ('content' in innerData) {
      return innerData.content;
    }

    // Handle object that contains an array property (e.g. { products: [...] })
    const values = Object.values(innerData);
    const arrayValue = values.find((v: any) => Array.isArray(v));
    if (arrayValue) {
      return arrayValue;
    }

    return innerData;
  }

  // Handle { data: [...] } format (tanpa statusCode)
  if ('data' in responseData) {
    const innerData = responseData.data;
    if (Array.isArray(innerData)) {
      return innerData;
    }
    if (innerData && typeof innerData === 'object') {
      // Handle { data: { items: [...] } }
      if ('items' in innerData) {
        return innerData.items;
      }
      // Handle { data: { content: [...] } }
      if ('content' in innerData) {
        return innerData.content;
      }
      // Handle { data: { products: [...] } } etc
      const values = Object.values(innerData);
      const arrayValue = values.find((v: any) => Array.isArray(v));
      if (arrayValue) {
        return arrayValue;
      }
    }
    return innerData;
  }

  // Handle Spring Boot Page: { content: [...], totalElements: N, ... }
  if ('content' in responseData && Array.isArray(responseData.content)) {
    return responseData.content;
  }

  // Handle named root key (e.g. { products: [...] }, { categories: [...] })
  const values = Object.values(responseData);
  const rootArray = values.find((v: any) => Array.isArray(v));
  if (rootArray) {
    return rootArray;
  }

  return responseData;
}

// ── CSRF TOKEN INTERCEPTOR ────────────────────────────────────────
// Baca csrf_token cookie dan kirim sebagai X-CSRF-Token header
// untuk method unsafe (POST, PATCH, PUT, DELETE)
const UNSAFE_METHODS = ['post', 'patch', 'put', 'delete'];

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined' && config.method && UNSAFE_METHODS.includes(config.method)) {
    const csrfCookie = document.cookie
      .split('; ')
      .find((row) => row.startsWith('csrf_token='));
    if (csrfCookie) {
      const csrfToken = csrfCookie.split('=')[1];
      config.headers['X-CSRF-Token'] = csrfToken;
    }
  }
  return config;
});

// Response transformer untuk handle berbagai format response backend
api.interceptors.response.use(
  (response) => {
    // Extract data dari response wrapper dan assign langsung
    // Component mengakses via: const res = await service.findAll(); res.data
    response.data = extractResponseData(response.data);
    return response;
  },
  async (error) => {
    if (error.response?.status === 401) {
      await fetch('/api/auth/logout', { method: 'POST' });
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
    if (error.response?.status === 403) {
      console.warn('[CSRF] Possible CSRF validation failure:', error.response.config?.url);
    }
    return Promise.reject(error);
  }
);

export default api;
