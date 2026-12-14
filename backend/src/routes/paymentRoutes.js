import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  createOnlinePaymentOrder,
  verifyOnlinePayment,
  handleOnlinePaymentFailure,
} from '../controllers/paymentController.js';

const router = Router();

const paymentLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many payment requests. Please wait a moment.' },
});

router.post('/razorpay/create-order', paymentLimiter, createOnlinePaymentOrder);
router.post('/razorpay/verify', paymentLimiter, verifyOnlinePayment);
router.post('/razorpay/fail', handleOnlinePaymentFailure);

export default router;
