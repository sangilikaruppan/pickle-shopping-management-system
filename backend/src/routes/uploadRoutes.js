import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.js';
import { uploadMiddleware } from '../middleware/upload.js';
import { uploadProductImages } from '../controllers/uploadController.js';

const router = Router();

router.post('/', requireAdmin, uploadMiddleware.array('images', 6), uploadProductImages);

export default router;
