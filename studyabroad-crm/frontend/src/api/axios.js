import axios from 'axios';

const isLocalDevVite =
  typeof window !== 'undefined' &&
  (window.location.port === '5173' || window.location.port === '4173');

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || (isLocalDevVite ? 'http://localhost:5000' : '');

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sa_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !window.location.pathname.includes('/login')) {
      localStorage.removeItem('sa_token');
      localStorage.removeItem('sa_user');
    }
    return Promise.reject(error);
  }
);

export function resolveFileUrl(url) {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return `${API_BASE_URL}${url}`;
}

export function formatUZS(amount) {
  return `${Number(amount || 0).toLocaleString('en-US')} UZS`;
}

export const UZBEKISTAN_REGIONS = [
  'Tashkent City',
  'Tashkent Region',
  'Samarkand',
  'Bukhara',
  'Andijan',
  'Fergana',
  'Namangan',
  'Kashkadarya',
  'Surkhandarya',
  'Khorezm',
  'Navoi',
  'Jizzakh',
  'Syrdarya',
  'Republic of Karakalpakstan',
];

export default api;

