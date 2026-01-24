import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { config as dotenvConfig } from 'dotenv';

// Setup paths for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from .env.local
dotenvConfig({ path: path.join(__dirname, '..', '.env.local') });

// Cloudinary configuration from environment variables
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const IMAGES_DIR = path.join(__dirname, '..', 'images-webp');
const METADATA_FILE = path.join(__dirname, '..', 'public', 'metadata.json');
const CLOUDINARY_FOLDER = 'random-chinchilla-api';

interface ChinchillaMetadata {
  basename: string;
  author: string;
  mediawikiUrl: string;
  originalFile: string;
  webpFile: string | null;
  cloudinaryUrl?: string;
}

interface MetadataCollection {
  [key: string]: ChinchillaMetadata;
}

async function loadMetadata(): Promise<MetadataCollection> {
  const content = await fs.readFile(METADATA_FILE, 'utf-8');
  return JSON.parse(content);
}

async function saveMetadata(metadata: MetadataCollection): Promise<void> {
  await fs.writeFile(METADATA_FILE, JSON.stringify(metadata, null, 2));
}

async function uploadImage(filePath: string, publicId: string): Promise<string> {
  try {
    console.log(`  📤 Uploading ${path.basename(filePath)}...`);
    
    const result = await cloudinary.uploader.upload(filePath, {
      folder: CLOUDINARY_FOLDER,
      public_id: publicId,
      resource_type: 'image',
      overwrite: false,
    });

    console.log(`  ✅ Uploaded successfully`);
    return result.secure_url;
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'http_code' in error && error.http_code === 409) {
      // File already exists, get its URL
      console.log(`  ⏭️  Already exists, fetching URL...`);
      const url = cloudinary.url(`${CLOUDINARY_FOLDER}/${publicId}`, {
        secure: true,
        resource_type: 'image',
      });
      return url;
    }
    throw error;
  }
}

async function main() {
  console.log('🚀 Starting Cloudinary upload...\n');

  // Check configuration
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    console.error('❌ Error: Cloudinary credentials not found in environment variables');
    console.error('Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET');
    process.exit(1);
  }

  console.log(`☁️  Cloud Name: ${process.env.CLOUDINARY_CLOUD_NAME}`);
  console.log(`📁 Images Directory: ${IMAGES_DIR}`);
  console.log(`📝 Metadata File: ${METADATA_FILE}\n`);

  // Load metadata
  const metadata = await loadMetadata();
  console.log(`📊 Loaded metadata for ${Object.keys(metadata).length} images\n`);

  // Filter only images with webpFile
  const imagesToUpload = Object.entries(metadata).filter(
    ([_, data]) => data.webpFile !== null && !data.cloudinaryUrl
  );

  console.log(`🖼️  Found ${imagesToUpload.length} images to upload\n`);

  let uploaded = 0;
  let skipped = 0;
  let errors = 0;

  for (let i = 0; i < imagesToUpload.length; i++) {
    const [key, chinchilla] = imagesToUpload[i];
    
    console.log(`\n[${i + 1}/${imagesToUpload.length}] Processing: ${chinchilla.webpFile}`);
    
    try {
      const filePath = path.join(IMAGES_DIR, chinchilla.webpFile!);
      
      // Check file existence
      try {
        await fs.access(filePath);
      } catch {
        console.log(`  ⚠️  File not found, skipping`);
        skipped++;
        continue;
      }

      // Create public ID from basename
      const publicId = chinchilla.basename.replace(/[^a-zA-Z0-9_-]/g, '_');
      
      // Upload to Cloudinary
      const cloudinaryUrl = await uploadImage(filePath, publicId);
      
      // Update metadata
      metadata[key].cloudinaryUrl = cloudinaryUrl;
      uploaded++;

      // Save metadata every 5 uploads
      if (uploaded % 5 === 0) {
        await saveMetadata(metadata);
        console.log(`  💾 Metadata saved (checkpoint)`);
      }

    } catch (error) {
      console.error(`  ❌ Error:`, error instanceof Error ? error.message : error);
      errors++;
    }
  }

  // Final metadata save
  await saveMetadata(metadata);

  console.log(`\n${'='.repeat(60)}`);
  console.log(`=== UPLOAD SUMMARY ===`);
  console.log(`${'='.repeat(60)}`);
  console.log(`✅ Uploaded: ${uploaded} images`);
  console.log(`⏭️  Skipped: ${skipped} images`);
  console.log(`❌ Errors: ${errors} images`);
  console.log(`${'='.repeat(60)}\n`);

  console.log(`✨ Done! Metadata updated in ${METADATA_FILE}`);
}

main().catch(console.error);
