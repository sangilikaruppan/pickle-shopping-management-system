import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.js';
import {
  getDashboardStats,
  getCustomersList,
  getCustomerDetails,
  getSalesReports,
  exportOrdersCsv,
  getNotificationLogs,
} from '../controllers/adminController.js';

const router = Router();

router.use(requireAdmin);

router.get('/dashboard', getDashboardStats);
router.get('/customers', getCustomersList);
router.get('/customers/:id', getCustomerDetails);
router.get('/reports', getSalesReports);
router.get('/reports/export.csv', exportOrdersCsv);
router.get('/notifications', getNotificationLogs);

export default router;
