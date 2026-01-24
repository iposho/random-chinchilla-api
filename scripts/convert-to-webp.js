const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const sharp = require('sharp');

const IMAGES_DIR = path.join(__dirname, 'images');
const WEBP_DIR = path.join(__dirname, 'images-webp');

async function convertToWebP() {
    console.log('Starting conversion to WebP...\n');
    
    // Создаем директорию для WebP файлов
    try {
        await fsp.mkdir(WEBP_DIR, { recursive: true });
    } catch (error) {
        console.error('Could not create WebP directory:', error);
        return;
    }

    // Читаем все файлы из директории images
    const files = await fsp.readdir(IMAGES_DIR);
    const imageFiles = files.filter(file => {
        const ext = path.extname(file).toLowerCase();
        return ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.webp'].includes(ext);
    });

    console.log(`Found ${imageFiles.length} image files to convert\n`);

    let converted = 0;
    let skipped = 0;
    let errors = 0;

    for (let i = 0; i < imageFiles.length; i++) {
        const file = imageFiles[i];
        const inputPath = path.join(IMAGES_DIR, file);
        const baseName = path.basename(file, path.extname(file));
        const outputPath = path.join(WEBP_DIR, `${baseName}.webp`);

        // Пропускаем, если WebP уже существует
        try {
            await fsp.access(outputPath);
            console.log(`[${i + 1}/${imageFiles.length}] ⏭️  Skipping ${file} (WebP already exists)`);
            skipped++;
            continue;
        } catch (error) {
            // Файл не существует, продолжаем
        }

        try {
            console.log(`[${i + 1}/${imageFiles.length}] 🔄 Converting ${file}...`);
            
            await sharp(inputPath)
                .webp({ quality: 85 })
                .toFile(outputPath);
            
            console.log(`  ✅ Converted to ${baseName}.webp`);
            converted++;
        } catch (error) {
            console.error(`  ❌ Error converting ${file}:`, error.message);
            errors++;
        }
    }

    console.log(`\n=== Conversion Summary ===`);
    console.log(`✅ Converted: ${converted} images`);
    console.log(`⏭️  Skipped: ${skipped} images (already converted)`);
    console.log(`❌ Errors: ${errors} images`);
}

convertToWebP().catch(console.error);
