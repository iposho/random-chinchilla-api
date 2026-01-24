const express = require('express');
const path = require('path');
const fs = require('fs');
const fsp = require('fs/promises');

const app = express();
const PORT = process.env.PORT || 3000;

const IMAGES_DIR = path.join(__dirname, 'images');
const WEBP_DIR = path.join(__dirname, 'images-webp');
const METADATA_FILE = path.join(__dirname, 'metadata.json');

// Загружаем метаданные
let metadata = {};

async function loadMetadata() {
    try {
        const data = await fsp.readFile(METADATA_FILE, 'utf8');
        metadata = JSON.parse(data);
        console.log(`Loaded metadata for ${Object.keys(metadata).length} images`);
    } catch (error) {
        console.log('Metadata file not found, will create it');
        metadata = {};
    }
}

// Инициализация метаданных из WebP файлов
async function initializeMetadata() {
    console.log('Initializing metadata from WebP files...');
    
    try {
        // Ищем WebP файлы напрямую
        const webpFiles = await fsp.readdir(WEBP_DIR);
        let initialized = 0;
        
        for (const webpFile of webpFiles) {
            if (webpFile.endsWith('.webp') && webpFile.startsWith('File_')) {
                // Извлекаем информацию из имени WebP файла
                // Формат: File_Basename_by_Author.webp
                // Используем более гибкое регулярное выражение
                const match = webpFile.match(/^File_(.+?)_by_(.+?)\.webp$/);
                if (match) {
                    const basename = match[1];
                    const author = match[2];
                    
                    // Используем полное имя файла как ключ, если basename может дублироваться
                    const key = webpFile.replace('.webp', '');
                    
                    // Пытаемся найти оригинальный файл для определения расширения
                    let originalFile = null;
                    let originalExt = '';
                    try {
                        const originalFiles = await fsp.readdir(IMAGES_DIR);
                        for (const origFile of originalFiles) {
                            if (origFile.startsWith(`File_${basename}_by_${author}.`)) {
                                originalFile = origFile;
                                originalExt = path.extname(origFile);
                                break;
                            }
                        }
                    } catch (error) {
                        // Игнорируем ошибки при поиске оригинального файла
                    }
                    
                    // Создаем ссылку на mediawiki
                    // Если есть оригинальный файл, используем его расширение, иначе пробуем найти
                    const mediawikiTitle = originalFile 
                        ? `File:${basename}${originalExt}`
                        : `File:${basename}`;
                    const mediawikiUrl = `https://commons.wikimedia.org/wiki/${encodeURIComponent(mediawikiTitle)}`;
                    
                    if (!metadata[key]) {
                        metadata[key] = {
                            basename: basename,
                            author: author,
                            mediawikiUrl: mediawikiUrl,
                            originalFile: originalFile,
                            webpFile: webpFile
                        };
                        initialized++;
                    }
                }
            }
        }
        
        // Сохраняем метаданные
        await fsp.writeFile(METADATA_FILE, JSON.stringify(metadata, null, 2));
        console.log(`Initialized metadata for ${initialized} images`);
    } catch (error) {
        console.error('Error initializing metadata:', error);
    }
}

// Получаем случайное изображение
function getRandomImage() {
    const webpFiles = Object.keys(metadata).filter(key => metadata[key] && metadata[key].webpFile);
    
    if (webpFiles.length === 0) {
        return null;
    }
    
    const randomKey = webpFiles[Math.floor(Math.random() * webpFiles.length)];
    return {
        ...metadata[randomKey],
        key: randomKey
    };
}

// Ручка /random - возвращает JSON с изображением (base64) и метаданными
app.get('/random', async (req, res) => {
    try {
        const randomImage = getRandomImage();
        
        if (!randomImage) {
            return res.status(404).json({
                error: 'No images available',
                message: 'No WebP images found. Please run convert-to-webp.js first.'
            });
        }
        
        const webpPath = path.join(WEBP_DIR, randomImage.webpFile);
        
        // Проверяем, существует ли файл
        try {
            await fsp.access(webpPath);
        } catch (error) {
            return res.status(404).json({
                error: 'Image file not found',
                message: `WebP file ${randomImage.webpFile} not found`
            });
        }
        
        // Читаем файл и конвертируем в base64
        const imageBuffer = await fsp.readFile(webpPath);
        const imageBase64 = imageBuffer.toString('base64');
        const dataUrl = `data:image/webp;base64,${imageBase64}`;
        
        // Возвращаем JSON с изображением и метаданными
        res.json({
            image: dataUrl,
            author: randomImage.author,
            mediawikiUrl: randomImage.mediawikiUrl,
            basename: randomImage.basename || randomImage.key
        });
        
    } catch (error) {
        console.error('Error in /random:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error.message
        });
    }
});

// Ручка /random/info - возвращает только метаданные без изображения
app.get('/random/info', (req, res) => {
    try {
        const randomImage = getRandomImage();
        
        if (!randomImage) {
            return res.status(404).json({
                error: 'No images available',
                message: 'No WebP images found. Please run convert-to-webp.js first.'
            });
        }
        
        res.json({
            basename: randomImage.basename,
            author: randomImage.author,
            mediawikiUrl: randomImage.mediawikiUrl,
            webpFile: randomImage.webpFile
        });
    } catch (error) {
        console.error('Error in /random/info:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error.message
        });
    }
});

// Запуск сервера
async function startServer() {
    await loadMetadata();
    console.log(`After loadMetadata: ${Object.keys(metadata).length} entries`);
    
    await initializeMetadata();
    console.log(`After initializeMetadata: ${Object.keys(metadata).length} entries`);
    
    // Проверяем, сколько файлов с WebP
    const webpCount = Object.keys(metadata).filter(key => metadata[key].webpFile).length;
    console.log(`Files with WebP: ${webpCount}`);
    
    app.listen(PORT, () => {
        console.log(`\n🚀 Chinchillas API server running on http://localhost:${PORT}`);
        console.log(`📸 Available endpoints:`);
        console.log(`   GET /random - Get random chinchilla (JSON with base64 image, author, mediawikiUrl)`);
        console.log(`   GET /random/info - Get random chinchilla metadata only (JSON)`);
        console.log(`\n📊 Metadata: ${Object.keys(metadata).length} total, ${webpCount} with WebP`);
        console.log(`\n💡 Tip: Run 'node convert-to-webp.js' to convert images to WebP format\n`);
    });
}

startServer().catch(console.error);
