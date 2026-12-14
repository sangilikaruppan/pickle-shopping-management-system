import axios from 'axios';

const rawBase = import.meta.env.VITE_API_BASE_URL || '/api';
export const API_BASE_URL = rawBase.replace(/\/+$/, '');

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ponpickle_admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401 && window.location.pathname.startsWith('/admin')) {
      localStorage.removeItem('ponpickle_admin_token');
      localStorage.removeItem('ponpickle_admin_user');
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (err, fallback = 'Something went wrong. Please try again.') =>
  err?.response?.data?.message || err?.message || fallback;
