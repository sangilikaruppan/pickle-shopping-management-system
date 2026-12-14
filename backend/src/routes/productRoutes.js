import { Router } from 'express';
import {
  getPublicProducts,
  getPublicProductByIdOrSlug,
  getAdminProducts,
  createProduct,
  updateProduct,
  updateProductStock,
  deleteProduct,
} from '../controllers/productController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', getPublicProducts);
router.get('/admin/all', requireAdmin, getAdminProducts);
router.get('/:idOrSlug', getPublicProductByIdOrSlug);
router.post('/', requireAdmin, createProduct);
router.put('/:id', requireAdmin, updateProduct);
router.patch('/:id/stock', requireAdmin, updateProductStock);
router.delete('/:id', requireAdmin, deleteProduct);

export default router;
