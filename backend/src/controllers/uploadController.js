import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { env, isCloudinaryConfigured } from '../config/env.js';
import { uploadBufferToCloudinary } from '../config/cloudinary.js';
import { AppError } from '../middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localUploadsDir = path.resolve(__dirname, '../../uploads/products');

export const uploadProductImages = async (req, res, next) => {
  try {
    const files = req.files || [];
    if (!files.length) {
      throw new AppError('Please select at least one image file to upload.', 400);
    }

    if (isCloudinaryConfigured()) {
      const uploaded = await Promise.all(
        files.map((file) => uploadBufferToCloudinary(file.buffer, file.originalname))
      );
      return res.status(201).json({ images: uploaded, storage: 'cloudinary' });
    }

    if (env.cloudinary.allowLocalFallback && env.nodeEnv !== 'production') {
      await fs.mkdir(localUploadsDir, { recursive: true });
      const uploaded = [];
      for (const file of files) {
        const ext = path.extname(file.originalname) || '.jpg';
        const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
        await fs.writeFile(path.join(localUploadsDir, filename), file.buffer);
        uploaded.push({
          url: `/uploads/products/${filename}`,
          publicId: `local:${filename}`,
        });
      }
      return res.status(201).json({ images: uploaded, storage: 'local-dev' });
    }

    throw new AppError(
      'Cloudinary is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env.',
      503
    );
  } catch (err) {
    next(err);
  }
};
