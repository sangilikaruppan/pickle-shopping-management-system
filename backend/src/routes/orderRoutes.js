import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  validateCartEndpoint,
  createCodOrder,
  trackOrder,
  getPublicOrderSummary,
  getAdminOrders,
  getAdminOrderById,
  updateOrderStatus,
  resendOrderWhatsApp,
} from '../controllers/orderController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

const checkoutLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many order requests. Please wait a moment and try again.' },
});

// Public customer order routes
router.post('/validate-cart', validateCartEndpoint);
router.post('/cod', checkoutLimiter, createCodOrder);
router.get('/track', trackOrder);
router.get('/public/:orderId', getPublicOrderSummary);

// Protected owner admin order routes
router.get('/admin/all', requireAdmin, getAdminOrders);
router.get('/admin/:id', requireAdmin, getAdminOrderById);
router.patch('/admin/:id/status', requireAdmin, updateOrderStatus);
router.post('/admin/:id/resend-whatsapp', requireAdmin, resendOrderWhatsApp);

export default router;
