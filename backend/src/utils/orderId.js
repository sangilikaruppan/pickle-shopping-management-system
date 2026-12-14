import crypto from 'crypto';

export const generateOrderId = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  const timeSuffix = String(now.getTime()).slice(-4);
  return `PP-${y}${m}${d}-${timeSuffix}${rand}`;
};
