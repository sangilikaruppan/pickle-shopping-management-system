import { v2 as cloudinary } from 'cloudinary';
import { env, isCloudinaryConfigured } from './env.js';

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

export const uploadBufferToCloudinary = (buffer, originalName = 'pickle-image') => {
  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary credentials are not configured on the server.');
  }

  return new Promise((resolve, reject) => {
    const safeName = originalName.replace(/[^a-zA-Z0-9-_]/g, '_').slice(0, 40);
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: env.cloudinary.folder,
        public_id: `${Date.now()}-${safeName}`,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
        });
      }
    );
    stream.end(buffer);
  });
};

export { cloudinary };
