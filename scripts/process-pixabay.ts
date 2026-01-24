import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { config as dotenvConfig } from 'dotenv';
import sharp from 'sharp';

// Настройка путей для ES модулей
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Загрузка переменных окружения из .env.local
dotenvConfig({ path: path.join(__dirname, '..', '.env.local') });

// Конфигурация Cloudinary из переменных окружения
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const PIXABAY_DIR = path.join(__dirname, '..', 'pixabay');
const PIXABAY_WEBP_DIR = path.join(__dirname, '..', 'pixabay-webp');
const METADATA_FILE = path.join(__dirname, '..', 'pixabay', 'metadata.json');
const CLOUDINARY_FOLDER = 'random-chinchilla-api/pixabay';

interface PixabayMetadata {
  id: number;
  basename: string;
  author: string;
  userId?: number;
  userURL?: string;
  pixabayUrl: string;
  type: string;
  tags: string;
  views: number;
  downloads: number;
  likes: number;
  comments: number;
  collections: number;
  imageWidth: number;
  imageHeight: number;
  imageSize: number;
  previewWidth: number;
  previewHeight: number;
  webformatWidth: number;
  webformatHeight: number;
  largeImageURL: string;
  webformatURL: string;
  previewURL: string;
  isAiGenerated: boolean;
  isLowQuality: boolean;
  isGRated: boolean;
  noAiTraining: boolean;
  webpFile?: string | null;
  cloudinaryUrl?: string;
}

interface MetadataCollection {
  [key: string]: PixabayMetadata;
}

async function loadMetadata(): Promise<MetadataCollection> {
  const content = await fs.readFile(METADATA_FILE, 'utf-8');
  return JSON.parse(content);
}

async function saveMetadata(metadata: MetadataCollection): Promise<void> {
  await fs.writeFile(METADATA_FILE, JSON.stringify(metadata, null, 2));
}

async function convertToWebP(inputPath: string, outputPath: string): Promise<void> {
  await sharp(inputPath)
    .webp({ quality: 85 })
    .toFile(outputPath);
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
  } catch (error: any) {
    if (error.http_code === 409) {
      // Файл уже существует, получаем его URL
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
  console.log('🚀 Starting Pixabay processing (WebP conversion + Cloudinary upload)...\n');

  // Проверяем конфигурацию
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    console.error('❌ Error: Cloudinary credentials not found in environment variables');
    console.error('Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET');
    process.exit(1);
  }

  console.log(`☁️  Cloud Name: ${process.env.CLOUDINARY_CLOUD_NAME}`);
  console.log(`📁 Pixabay Directory: ${PIXABAY_DIR}`);
  console.log(`📁 WebP Directory: ${PIXABAY_WEBP_DIR}`);
  console.log(`📝 Metadata File: ${METADATA_FILE}\n`);

  // Создаем директорию для WebP файлов
  try {
    await fs.mkdir(PIXABAY_WEBP_DIR, { recursive: true });
    console.log(`✅ Created WebP directory: ${PIXABAY_WEBP_DIR}\n`);
  } catch (error) {
    console.error(`❌ Could not create WebP directory: ${error}`);
    return;
  }

  // Загружаем метаданные
  const metadata = await loadMetadata();
  console.log(`📊 Loaded metadata for ${Object.keys(metadata).length} images\n`);

  // Получаем список файлов изображений из директории pixabay
  const files = await fs.readdir(PIXABAY_DIR);
  const imageFiles = files.filter(file => {
    const ext = path.extname(file).toLowerCase();
    return ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff'].includes(ext);
  });

  console.log(`🖼️  Found ${imageFiles.length} image files to process\n`);

  let converted = 0;
  let uploaded = 0;
  let skipped = 0;
  let errors = 0;

  // Шаг 1: Конвертация в WebP
  console.log('📦 Step 1: Converting images to WebP...\n');
  
  for (let i = 0; i < imageFiles.length; i++) {
    const file = imageFiles[i];
    const inputPath = path.join(PIXABAY_DIR, file);
    const baseName = path.basename(file, path.extname(file));
    const outputPath = path.join(PIXABAY_WEBP_DIR, `${baseName}.webp`);

    // Проверяем, существует ли уже WebP файл
    try {
      await fs.access(outputPath);
      console.log(`[${i + 1}/${imageFiles.length}] ⏭️  Skipping ${file} (WebP already exists)`);
      skipped++;
      continue;
    } catch (error) {
      // Файл не существует, продолжаем
    }

    try {
      console.log(`[${i + 1}/${imageFiles.length}] 🔄 Converting ${file}...`);
      await convertToWebP(inputPath, outputPath);
      console.log(`  ✅ Converted to ${baseName}.webp`);
      
      // Обновляем метаданные с webpFile
      if (metadata[file]) {
        metadata[file].webpFile = `${baseName}.webp`;
      }
      
      converted++;
    } catch (error) {
      console.error(`  ❌ Error converting ${file}:`, error instanceof Error ? error.message : error);
      errors++;
    }
  }

  console.log(`\n${'='.repeat(60)}`);
  console.log(`=== CONVERSION SUMMARY ===`);
  console.log(`${'='.repeat(60)}`);
  console.log(`✅ Converted: ${converted} images`);
  console.log(`⏭️  Skipped: ${skipped} images (already converted)`);
  console.log(`❌ Errors: ${errors} images`);
  console.log(`${'='.repeat(60)}\n`);

  // Сохраняем метаданные после конвертации
  await saveMetadata(metadata);

  // Шаг 2: Загрузка в Cloudinary
  console.log('☁️  Step 2: Uploading to Cloudinary...\n');

  // Фильтруем только изображения с webpFile и без cloudinaryUrl
  const imagesToUpload: Array<[string, PixabayMetadata]> = [];
  
  for (const [filename, data] of Object.entries(metadata)) {
    // Проверяем, что файл существует в метаданных и есть webpFile
    if (!data.webpFile) continue;
    
    // Проверяем, что еще не загружено в Cloudinary
    if (data.cloudinaryUrl) continue;
    
    // Проверяем, что WebP файл существует
    const webpPath = path.join(PIXABAY_WEBP_DIR, data.webpFile);
    try {
      await fs.access(webpPath);
      imagesToUpload.push([filename, data]);
    } catch {
      // Файл не существует, пропускаем
    }
  }

  console.log(`🖼️  Found ${imagesToUpload.length} images to upload\n`);

  uploaded = 0;
  skipped = 0;
  errors = 0;

  for (let i = 0; i < imagesToUpload.length; i++) {
    const [filename, pixabayData] = imagesToUpload[i];
    
    console.log(`\n[${i + 1}/${imagesToUpload.length}] Processing: ${pixabayData.webpFile}`);
    
    try {
      const filePath = path.join(PIXABAY_WEBP_DIR, pixabayData.webpFile!);
      
      // Проверяем существование файла
      try {
        await fs.access(filePath);
      } catch {
        console.log(`  ⚠️  File not found, skipping`);
        skipped++;
        continue;
      }

      // Создаем публичный ID из basename и id
      const publicId = `pixabay_${pixabayData.basename}_${pixabayData.id}`.replace(/[^a-zA-Z0-9_-]/g, '_');
      
      // Загружаем в Cloudinary
      const cloudinaryUrl = await uploadImage(filePath, publicId);
      
      // Обновляем метаданные
      metadata[filename].cloudinaryUrl = cloudinaryUrl;
      uploaded++;

      // Сохраняем метаданные каждые 5 загрузок
      if (uploaded % 5 === 0) {
        await saveMetadata(metadata);
        console.log(`  💾 Metadata saved (checkpoint)`);
      }

    } catch (error) {
      console.error(`  ❌ Error:`, error instanceof Error ? error.message : error);
      errors++;
    }
  }

  // Финальное сохранение метаданных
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
