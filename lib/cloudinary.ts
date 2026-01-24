import { v2 as cloudinary } from 'cloudinary';

// Конфигурация Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export default cloudinary;

/**
 * Получает оптимизированный URL изображения из Cloudinary
 * @param publicId - ID изображения в Cloudinary
 * @param options - Опции трансформации
 */
export function getCloudinaryUrl(
  publicId: string,
  options: {
    width?: number;
    height?: number;
    quality?: string | number;
    format?: string;
  } = {}
): string {
  const {
    width = 800,
    quality = 'auto',
    format = 'webp',
  } = options;

  return cloudinary.url(publicId, {
    transformation: [
      { width, crop: 'limit' },
      { quality, fetch_format: format },
    ],
  });
}

/**
 * Получает base64 превью изображения
 */
export function getCloudinaryBase64(publicId: string): string {
  return cloudinary.url(publicId, {
    transformation: [
      { width: 800, crop: 'limit' },
      { quality: 'auto', fetch_format: 'webp' },
    ],
  });
}
