import sharp from 'sharp';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const INPUT_PATH = path.join(__dirname, '..', 'public', 'chinchilla-icon-original.png');
const OUTPUT_PATH = path.join(__dirname, '..', 'public', 'logo.png');

async function processLogo() {
  console.log('🎨 Processing chinchilla logo...\n');
  console.log(`📥 Input: ${INPUT_PATH}`);
  console.log(`📤 Output: ${OUTPUT_PATH}\n`);

  try {
    // Загружаем изображение
    const image = sharp(INPUT_PATH);
    const metadata = await image.metadata();
    
    console.log(`📊 Original size: ${metadata.width}x${metadata.height}`);
    console.log(`📊 Format: ${metadata.format}\n`);

    // Обрабатываем изображение:
    // 1. Обрезаем пустое пространство (trim)
    // 2. Перекрашиваем все не-прозрачные пиксели в белый цвет
    // 3. Добавляем небольшой padding для лучшего отображения
    
    // Сначала обрезаем
    const trimmed = await image
      .trim({ threshold: 10 })
      .toBuffer();
    
    const trimmedImage = sharp(trimmed);
    const trimmedMetadata = await trimmedImage.metadata();
    
    console.log(`✂️  Trimmed size: ${trimmedMetadata.width}x${trimmedMetadata.height}\n`);

    // Перекрашиваем в белый цвет
    // Используем более точный метод: создаем маску из альфа-канала и применяем белый цвет
    const { data, info } = await trimmedImage
      .ensureAlpha() // Убеждаемся, что есть альфа-канал
      .raw()
      .toBuffer({ resolveWithObject: true });

    console.log(`📊 Channels: ${info.channels}`);
    console.log(`📊 Has alpha: ${info.channels === 4 || info.channels === 2}\n`);

    // Создаем новое изображение с белыми пикселями там, где есть непрозрачные пиксели
    const pixelCount = info.width * info.height;
    const whiteData = Buffer.alloc(pixelCount * 4); // Всегда RGBA
    
    for (let y = 0; y < info.height; y++) {
      for (let x = 0; x < info.width; x++) {
        const srcIndex = (y * info.width + x) * info.channels;
        const dstIndex = (y * info.width + x) * 4;
        
        // Получаем альфа-канал
        let alpha = 255;
        if (info.channels === 4) {
          alpha = data[srcIndex + 3];
        } else if (info.channels === 2) {
          alpha = data[srcIndex + 1];
        }
        
        if (alpha > 0) {
          // Если пиксель непрозрачный, делаем его белым
          whiteData[dstIndex] = 255;     // R
          whiteData[dstIndex + 1] = 255; // G
          whiteData[dstIndex + 2] = 255; // B
          whiteData[dstIndex + 3] = alpha; // A (сохраняем альфа)
        } else {
          // Прозрачные пиксели остаются полностью прозрачными
          whiteData[dstIndex] = 0;     // R
          whiteData[dstIndex + 1] = 0; // G
          whiteData[dstIndex + 2] = 0; // B
          whiteData[dstIndex + 3] = 0; // A (полностью прозрачный)
        }
      }
    }

    // Создаем новое изображение из обработанных данных
    await sharp(whiteData, {
      raw: {
        width: info.width,
        height: info.height,
        channels: 4 // RGBA
      }
    })
      .png({ 
        compressionLevel: 9,
        adaptiveFiltering: true,
        palette: false // Не использовать палитру, чтобы сохранить прозрачность
      })
      .extend({
        top: 20,
        bottom: 20,
        left: 20,
        right: 20,
        background: { r: 0, g: 0, b: 0, alpha: 0 } // Добавляем padding с полностью прозрачным фоном
      })
      .toFile(OUTPUT_PATH);

    const outputMetadata = await sharp(OUTPUT_PATH).metadata();
    console.log(`✅ Processed logo created!`);
    console.log(`📊 Final size: ${outputMetadata.width}x${outputMetadata.height}`);
    console.log(`📁 Saved to: ${OUTPUT_PATH}\n`);

  } catch (error) {
    console.error('❌ Error processing logo:', error);
    process.exit(1);
  }
}

processLogo().catch(console.error);
