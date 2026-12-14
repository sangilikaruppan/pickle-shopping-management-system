import dotenv from 'dotenv';

dotenv.config();

const parseOrigins = (raw) => {
  if (!raw) return ['http://localhost:5173', 'http://localhost:4173'];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  corsOrigins: parseOrigins(process.env.CORS_ORIGINS || process.env.FRONTEND_URL),
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'test' ? 'ponpickle-test-jwt-secret-key-32chars' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminName: process.env.ADMIN_NAME || 'PONPICKLE Owner',
  adminEmail: process.env.ADMIN_EMAIL || 'owner@ponpickle.in',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'ponpickle/products',
    allowLocalFallback: process.env.ALLOW_LOCAL_UPLOAD_FALLBACK === 'true',
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
  },
  whatsapp: {
    apiVersion: process.env.WHATSAPP_API_VERSION || 'v21.0',
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
    ownerNumber: process.env.OWNER_WHATSAPP_NUMBER || '919361490993',
    useTemplate: process.env.WHATSAPP_USE_TEMPLATE === 'true',
    templateName: process.env.WHATSAPP_TEMPLATE_NAME || 'ponpickle_new_order',
    templateLanguage: process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en',
  },
  store: {
    deliveryCharge: Number(process.env.STORE_DELIVERY_CHARGE ?? 60),
    freeDeliveryThreshold: Number(process.env.STORE_FREE_DELIVERY_THRESHOLD ?? 999),
    contactPhone: process.env.STORE_CONTACT_PHONE || '9361490993',
  },
};

export const isCloudinaryConfigured = () =>
  Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);

export const isRazorpayConfigured = () =>
  Boolean(env.razorpay.keyId && env.razorpay.keySecret);

export const isWhatsAppConfigured = () =>
  Boolean(env.whatsapp.phoneNumberId && env.whatsapp.accessToken && env.whatsapp.ownerNumber);
