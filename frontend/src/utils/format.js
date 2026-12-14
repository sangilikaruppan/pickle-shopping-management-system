import { API_BASE_URL } from '../services/api';

export const formatINR = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatDateTime = (dateInput) => {
  if (!dateInput) return '—';
  return new Date(dateInput).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

export const formatDateOnly = (dateInput) => {
  if (!dateInput) return '—';
  return new Date(dateInput).toLocaleDateString('en-IN', {
    dateStyle: 'medium',
  });
};

export const resolveImageUrl = (url) => {
  if (!url) return '/images/seed/hero-spread.jpg';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  // If frontend & backend are on separate domains in production, prefix backend origin for /uploads or /images
  if (API_BASE_URL.startsWith('http')) {
    const origin = API_BASE_URL.replace(/\/api$/, '');
    if (url.startsWith('/uploads')) {
      return `${origin}${url}`;
    }
  }
  return url;
};

export const BRAND_PHONE = import.meta.env.VITE_BRAND_PHONE || '9361490993';
