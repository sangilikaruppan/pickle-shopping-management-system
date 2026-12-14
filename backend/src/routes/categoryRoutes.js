import { Router } from 'express';
import {
  getPublicCategories,
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', getPublicCategories);
router.get('/admin/all', requireAdmin, getAdminCategories);
router.post('/', requireAdmin, createCategory);
router.put('/:id', requireAdmin, updateCategory);
router.delete('/:id', requireAdmin, deleteCategory);

export default router;
