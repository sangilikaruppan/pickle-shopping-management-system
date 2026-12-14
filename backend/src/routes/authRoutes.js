import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { adminLogin, getAdminProfile, changeAdminPassword } from '../controllers/authController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please try again in 15 minutes.' },
});

router.post('/login', authLimiter, adminLogin);
router.get('/me', requireAdmin, getAdminProfile);
router.post('/change-password', requireAdmin, changeAdminPassword);

export default router;
