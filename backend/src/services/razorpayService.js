import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env, isRazorpayConfigured } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

let razorpayInstance = null;

export const getRazorpayClient = () => {
  if (!isRazorpayConfigured()) {
    throw new AppError(
      'Razorpay payment gateway is not configured. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
      503
    );
  }
  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: env.razorpay.keyId,
      key_secret: env.razorpay.keySecret,
    });
  }
  return razorpayInstance;
};

export const createRazorpayOrder = async ({ amountInRupees, receipt, notes = {} }) => {
  const client = getRazorpayClient();
  const amountInPaise = Math.round(Number(amountInRupees) * 100);
  if (!Number.isFinite(amountInPaise) || amountInPaise < 100) {
    throw new AppError('Invalid payment amount for Razorpay order.', 400);
  }

  return client.orders.create({
    amount: amountInPaise,
    currency: 'INR',
    receipt,
    notes,
  });
};

export const verifyRazorpaySignature = ({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
}) => {
  if (!isRazorpayConfigured()) return false;
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) return false;

  const expected = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(String(razorpaySignature), 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
};
