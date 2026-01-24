import { v2 as cloudinary } from 'cloudinary';

// Cloudinary configuration
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export default cloudinary;

/**
 * Gets optimized image URL from Cloudinary
 * @param publicId - Image ID in Cloudinary
 * @param options - Transformation options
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
 * Gets base64 preview of image
 */
export function getCloudinaryBase64(publicId: string): string {
  return cloudinary.url(publicId, {
    transformation: [
      { width: 800, crop: 'limit' },
      { quality: 'auto', fetch_format: 'webp' },
    ],
  });
}
