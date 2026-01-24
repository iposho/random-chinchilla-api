const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const https = require('https');
const http = require('http');

// Pixabay API Configuration
const PIXABAY_API_KEY = '54350648-8bbef47a7d0ef364c12228734';
const PIXABAY_API_ENDPOINT = 'https://pixabay.com/api/';
// Уточненный поиск: домашняя шиншилла, грызун
// Фильтрация по тегам исключит котов, собак, шубы
const SEARCH_QUERY = 'chinchilla rodent pet domestic';
const IMAGE_LIMIT = 333;
const PER_PAGE = 200; // Максимум изображений за один запрос в Pixabay
const IMAGES_DIR = path.join(__dirname, '..', 'pixabay');

// Теги для исключения (минимальный список - только критичные)
// Исключаем только котов и собак - самое критичное
const EXCLUDE_TAGS = [
    'cat', 'cats', 'kitten', 'kittens', 'feline',
    'dog', 'dogs', 'puppy', 'puppies', 'canine'
];

// Теги для обязательного включения (должны присутствовать)
const REQUIRED_TAGS = ['chinchilla'];

// Теги, указывающие на животное (опционально - бонус, но не обязательны)
const ANIMAL_INDICATORS = [
    'rodent', 'pet', 'animal', 'mammal', 'domestic animal',
    'wildlife', 'creature', 'fur', 'cute', 'fluffy', 'small animals'
];

// Rate Limiting: 100 запросов в 60 секунд
const API_RATE_LIMIT_PER_MINUTE = 100;
const API_RATE_LIMIT_SAFE = 90; // Используем 90% лимита для безопасности
const REQUEST_DELAY_MS = 700; // ~700ms между запросами = ~85 запросов/минуту (безопасно)

// User Agent для запросов
const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

/**
 * Rate Limiter для Pixabay API
 * Лимит: 100 запросов в 60 секунд
 */
class RateLimiter {
    constructor(maxRequestsPerMinute, safeLimit) {
        this.maxRequests = maxRequestsPerMinute;
        this.safeLimit = safeLimit;
        this.requests = []; // Массив временных меток запросов
        this.minuteInMs = 60 * 1000; // 1 минута в миллисекундах
    }

    // Проверяем, можно ли сделать запрос
    canMakeRequest() {
        const now = Date.now();
        // Удаляем запросы старше минуты
        this.requests = this.requests.filter(timestamp => now - timestamp < this.minuteInMs);
        
        return this.requests.length < this.safeLimit;
    }

    // Регистрируем запрос
    recordRequest() {
        this.requests.push(Date.now());
    }

    // Получаем время до следующего доступного слота
    getWaitTime() {
        const now = Date.now();
        this.requests = this.requests.filter(timestamp => now - timestamp < this.minuteInMs);
        
        if (this.requests.length < this.safeLimit) {
            return 0;
        }

        // Находим самый старый запрос
        const oldestRequest = Math.min(...this.requests);
        const timeUntilOldestExpires = this.minuteInMs - (now - oldestRequest);
        
        return Math.max(0, timeUntilOldestExpires);
    }

    // Получаем статистику
    getStats() {
        const now = Date.now();
        this.requests = this.requests.filter(timestamp => now - timestamp < this.minuteInMs);
        
        return {
            requestsInLastMinute: this.requests.length,
            maxRequests: this.maxRequests,
            safeLimit: this.safeLimit,
            remaining: this.safeLimit - this.requests.length
        };
    }
}

const rateLimiter = new RateLimiter(API_RATE_LIMIT_PER_MINUTE, API_RATE_LIMIT_SAFE);

/**
 * Скачивает изображение по URL
 */
async function downloadImage(url, filename, directory) {
    return new Promise((resolve, reject) => {
        try {
            const urlObj = new URL(url);
            const isHttps = urlObj.protocol === 'https:';
            const httpModule = isHttps ? https : http;
            
            const filePath = path.join(directory, filename);
            const fileStream = fs.createWriteStream(filePath);

            const options = {
                hostname: urlObj.hostname,
                port: urlObj.port || (isHttps ? 443 : 80),
                path: urlObj.pathname + urlObj.search,
                method: 'GET',
                headers: {
                    'User-Agent': USER_AGENT,
                    'Accept': '*/*'
                }
            };

            const req = httpModule.request(options, (res) => {
                if (res.statusCode !== 200) {
                    fileStream.close();
                    fs.unlink(filePath, () => {});
                    reject(new Error(`Failed to download ${filename}: ${res.statusCode} ${res.statusMessage}`));
                    return;
                }

                res.pipe(fileStream);

                fileStream.on('finish', () => {
                    fileStream.close();
                    resolve(true);
                });
            });

            req.on('error', (error) => {
                fileStream.close();
                fs.unlink(filePath, () => {});
                reject(error);
            });

            req.end();
        } catch (error) {
            reject(error);
        }
    });
}

/**
 * Очищает имя файла от недопустимых символов
 */
function sanitizeFilename(filename) {
    return filename.replace(/[<>:"/\\|?*]/g, '_').replace(/\s+/g, '_');
}

/**
 * Фильтрует изображения по тегам
 * Минимальная фильтрация - только критичные проверки
 * Пропускает все изображения с тегом "chinchilla", кроме котов и собак
 */
function filterImage(image) {
    if (!image.tags) {
        return false; // Нет тегов - пропускаем
    }

    const tagsLower = image.tags.toLowerCase();
    
    // 1. Обязательно должен быть тег "chinchilla"
    const hasRequiredTag = REQUIRED_TAGS.some(tag => 
        tagsLower.includes(tag.toLowerCase())
    );
    
    if (!hasRequiredTag) {
        return false; // Нет обязательного тега "chinchilla"
    }

    // 2. Проверяем исключающие теги (только коты и собаки)
    const hasExcludedTag = EXCLUDE_TAGS.some(tag => 
        tagsLower.includes(tag.toLowerCase())
    );
    
    if (hasExcludedTag) {
        return false; // Есть тег кота или собаки
    }

    // 3. Дополнительная проверка: если в URL есть "castle" и нет признаков животного - исключаем
    const pageUrl = (image.pageURL || '').toLowerCase();
    if (pageUrl.includes('castle') && pageUrl.includes('chinchilla')) {
        // Проверяем, есть ли признаки животного в тегах
        const hasAnimalIndicator = ANIMAL_INDICATORS.some(indicator => 
            tagsLower.includes(indicator.toLowerCase())
        );
        
        // Если нет признаков животного, но есть "castle" в URL - вероятно, это место
        if (!hasAnimalIndicator) {
            return false; // Вероятно, географическое название
        }
    }

    return true; // Изображение прошло фильтры
}

/**
 * Получает изображения с Pixabay API с учетом rate limiting
 */
async function fetchImagesFromPixabay(page = 1, perPage = PER_PAGE) {
    // Проверяем rate limit перед запросом
    const waitTime = rateLimiter.getWaitTime();
    if (waitTime > 0) {
        console.log(`  ⏳ Rate limit: waiting ${Math.ceil(waitTime / 1000)}s before request...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
    }

    const params = new URLSearchParams({
        key: PIXABAY_API_KEY,
        q: SEARCH_QUERY,
        image_type: 'photo',
        per_page: perPage.toString(),
        page: page.toString(),
        safesearch: 'true',
        order: 'popular' // Сначала популярные изображения
    });

    const url = `${PIXABAY_API_ENDPOINT}?${params.toString()}`;
    
    const stats = rateLimiter.getStats();
    console.log(`  📡 Fetching page ${page} (${perPage} images per page)...`);
    console.log(`  📊 Rate limit: ${stats.requestsInLastMinute}/${stats.safeLimit} requests used (${stats.remaining} remaining)`);
    
    return new Promise((resolve, reject) => {
        https.get(url, {
            headers: {
                'User-Agent': USER_AGENT
            }
        }, (res) => {
            // Читаем заголовки для информации о rate limit
            const rateLimitRemaining = res.headers['x-ratelimit-remaining'];
            const rateLimitReset = res.headers['x-ratelimit-reset'];
            
            if (rateLimitRemaining !== undefined) {
                console.log(`  🔢 Rate limit remaining: ${rateLimitRemaining}`);
            }
            if (rateLimitReset !== undefined) {
                console.log(`  🔄 Rate limit resets at: ${new Date(parseInt(rateLimitReset) * 1000).toLocaleTimeString()}`);
            }

            // Проверяем статус ответа
            if (res.statusCode === 429) {
                reject(new Error('Rate limit exceeded. Please wait before making more requests.'));
                return;
            }

            if (res.statusCode !== 200) {
                reject(new Error(`API request failed with status ${res.statusCode}`));
                return;
            }

            let data = '';

            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                try {
                    const json = JSON.parse(data);
                    if (json.error) {
                        reject(new Error(`Pixabay API error: ${json.error}`));
                    } else {
                        // Регистрируем успешный запрос
                        rateLimiter.recordRequest();
                        resolve(json);
                    }
                } catch (error) {
                    reject(new Error(`Failed to parse JSON: ${error.message}`));
                }
            });
        }).on('error', (error) => {
            reject(error);
        });
    });
}

/**
 * Основная функция
 */
async function main() {
    console.log('🚀 Starting Pixabay parser...\n');
    console.log(`📊 Target: ${IMAGE_LIMIT} images`);
    console.log(`🔍 Search query: "${SEARCH_QUERY}"`);
    console.log(`📁 Output directory: ${IMAGES_DIR}\n`);
    console.log(`📋 Rate Limiting:`);
    console.log(`  - Limit: ${API_RATE_LIMIT_PER_MINUTE} requests per 60 seconds`);
    console.log(`  - Safe limit: ${API_RATE_LIMIT_SAFE} requests per 60 seconds (90%)`);
    console.log(`  - Delay between requests: ${REQUEST_DELAY_MS}ms\n`);

    // Создаем директорию для изображений
    try {
        await fsp.mkdir(IMAGES_DIR, { recursive: true });
        console.log(`✅ Created directory: ${IMAGES_DIR}\n`);
    } catch (error) {
        console.error(`❌ Could not create directory: ${error.message}`);
        return;
    }

    // Загружаем список существующих файлов
    let existingFiles = new Set();
    try {
        const files = await fsp.readdir(IMAGES_DIR);
        for (const file of files) {
            if (file.endsWith('.jpg') || file.endsWith('.png') || file.endsWith('.webp')) {
                existingFiles.add(file);
            }
        }
        console.log(`📋 Found ${existingFiles.size} existing files to skip\n`);
    } catch (error) {
        console.log(`📋 No existing files found\n`);
    }

    let allImages = [];
    let page = 1;
    let totalFetched = 0;
    let totalFiltered = 0;

    console.log(`🔍 Filtering settings (minimal):`);
    console.log(`  ✅ Required: ${REQUIRED_TAGS.join(', ')}`);
    console.log(`  ❌ Excluded: ${EXCLUDE_TAGS.join(', ')}`);
    console.log(`  📝 Note: All images with "chinchilla" tag will pass (except cats/dogs)\n`);

    // Получаем изображения постранично
    while (totalFetched < IMAGE_LIMIT) {
        try {
            const remaining = IMAGE_LIMIT - totalFetched;
            const perPage = Math.min(PER_PAGE, remaining);
            
            const response = await fetchImagesFromPixabay(page, perPage);
            
            if (!response.hits || response.hits.length === 0) {
                console.log(`\n⚠️  No more images found. Total available: ${response.totalHits || 0}`);
                break;
            }

            console.log(`  ✅ Received ${response.hits.length} images (Total available: ${response.totalHits || 0})`);
            
            // Фильтруем изображения
            const filteredHits = response.hits.filter(image => {
                const passed = filterImage(image);
                if (!passed) {
                    totalFiltered++;
                }
                return passed;
            });
            
            console.log(`  🔍 Filtered: ${filteredHits.length} passed, ${response.hits.length - filteredHits.length} excluded`);
            
            allImages = allImages.concat(filteredHits);
            totalFetched += filteredHits.length;

            // Если получили меньше чем запрашивали, значит больше нет
            if (response.hits.length < perPage) {
                break;
            }

            // Задержка между запросами для соблюдения rate limit
            if (totalFetched < IMAGE_LIMIT) {
                const waitTime = rateLimiter.getWaitTime();
                if (waitTime > 0) {
                    console.log(`  ⏳ Waiting ${Math.ceil(waitTime / 1000)}s (rate limit)...`);
                    await new Promise(resolve => setTimeout(resolve, waitTime));
                } else {
                    // Минимальная задержка для вежливости
                    await new Promise(resolve => setTimeout(resolve, REQUEST_DELAY_MS));
                }
            }

            page++;
        } catch (error) {
            if (error.message.includes('Rate limit')) {
                console.error(`❌ Rate limit exceeded! Waiting 60 seconds...`);
                await new Promise(resolve => setTimeout(resolve, 60000)); // Ждем минуту
                // Продолжаем с той же страницы
                continue;
            }
            console.error(`❌ Error fetching page ${page}:`, error.message);
            break;
        }
    }

    console.log(`\n📊 Fetching Summary:`);
    console.log(`  ✅ Images passed filter: ${allImages.length}`);
    console.log(`  ❌ Images filtered out: ${totalFiltered}`);
    console.log(`  📈 Total processed: ${allImages.length + totalFiltered}\n`);

    if (allImages.length === 0) {
        console.log('❌ No images to download after filtering');
        console.log(`💡 Try adjusting search query or filter settings`);
        return;
    }

    // Скачиваем изображения
    console.log('📥 Starting download...\n');
    const startTime = Date.now();

    let downloadedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;

    for (let i = 0; i < allImages.length; i++) {
        const image = allImages[i];
        const imageId = image.id;
        const imageUrl = image.largeImageURL || image.webformatURL || image.previewURL;
        
        if (!imageUrl) {
            console.log(`[${i + 1}/${allImages.length}] ⚠️  Skipping image ${imageId} (no URL)`);
            skippedCount++;
            continue;
        }

        // Определяем расширение файла
        const urlPath = new URL(imageUrl).pathname;
        const extension = path.extname(urlPath) || '.jpg';
        
        // Создаем имя файла
        const author = image.user || 'Unknown';
        const basename = image.tags ? image.tags.split(',')[0].trim() : `chinchilla_${imageId}`;
        const filename = sanitizeFilename(`Pixabay_${basename}_by_${author}_${imageId}${extension}`);
        const filePath = path.join(IMAGES_DIR, filename);

        // Проверяем, существует ли файл
        if (existingFiles.has(filename)) {
            console.log(`[${i + 1}/${allImages.length}] ⏭️  Skipping ${filename} (already exists)`);
            skippedCount++;
            continue;
        }

        try {
            await fsp.access(filePath);
            console.log(`[${i + 1}/${allImages.length}] ⏭️  Skipping ${filename} (already exists)`);
            skippedCount++;
            continue;
        } catch (error) {
            // Файл не существует, продолжаем скачивание
        }

        try {
            console.log(`[${i + 1}/${allImages.length}] 📥 Downloading: ${filename}`);
            console.log(`  🔗 URL: ${imageUrl.substring(0, 80)}...`);
            console.log(`  👤 Author: ${author} (ID: ${image.user_id || 'N/A'})`);
            console.log(`  📊 Views: ${image.views || 0}, Downloads: ${image.downloads || 0}, Likes: ${image.likes || 0}`);
            console.log(`  📐 Size: ${image.imageWidth || 0}x${image.imageHeight || 0} (${Math.round((image.imageSize || 0) / 1024)}KB)`);
            if (image.isAiGenerated) {
                console.log(`  🤖 AI Generated: Yes`);
            }
            if (image.isLowQuality) {
                console.log(`  ⚠️  Low Quality: Yes`);
            }
            
            await downloadImage(imageUrl, filename, IMAGES_DIR);
            
            console.log(`  ✅ Downloaded successfully\n`);
            downloadedCount++;
            existingFiles.add(filename);

            // Небольшая задержка между скачиваниями
            if (i < allImages.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 500));
            }
        } catch (error) {
            console.error(`  ❌ Error: ${error.message}\n`);
            errorCount++;
        }
    }

    const totalTime = Math.floor((Date.now() - startTime) / 1000);
    const minutes = Math.floor(totalTime / 60);
    const seconds = totalTime % 60;

    console.log(`${'='.repeat(60)}`);
    console.log(`=== DOWNLOAD SUMMARY ===`);
    console.log(`${'='.repeat(60)}`);
    console.log(`Total time: ${minutes}m ${seconds}s`);
    console.log(`Images processed: ${allImages.length}`);
    console.log(`✅ Downloaded: ${downloadedCount} images`);
    console.log(`⏭️  Skipped: ${skippedCount} images (already exists)`);
    console.log(`❌ Errors: ${errorCount} images`);
    console.log(`${'='.repeat(60)}\n`);

    // Сохраняем метаданные в JSON файл
    const metadata = {};
    for (const image of allImages) {
        const imageId = image.id;
        const author = image.user || 'Unknown';
        const basename = image.tags ? image.tags.split(',')[0].trim() : `chinchilla_${imageId}`;
        const extension = path.extname(new URL(image.largeImageURL || image.webformatURL || '').pathname) || '.jpg';
        const filename = sanitizeFilename(`Pixabay_${basename}_by_${author}_${imageId}${extension}`);
        
        metadata[filename] = {
            id: imageId,
            basename: basename,
            author: author,
            userId: image.user_id || null,
            userURL: image.userURL || null,
            pixabayUrl: image.pageURL,
            type: image.type || 'photo',
            tags: image.tags,
            views: image.views || 0,
            downloads: image.downloads || 0,
            likes: image.likes || 0,
            comments: image.comments || 0,
            collections: image.collections || 0,
            imageWidth: image.imageWidth || 0,
            imageHeight: image.imageHeight || 0,
            imageSize: image.imageSize || 0,
            previewWidth: image.previewWidth || 0,
            previewHeight: image.previewHeight || 0,
            webformatWidth: image.webformatWidth || 0,
            webformatHeight: image.webformatHeight || 0,
            largeImageURL: image.largeImageURL,
            webformatURL: image.webformatURL,
            previewURL: image.previewURL,
            isAiGenerated: image.isAiGenerated || false,
            isLowQuality: image.isLowQuality || false,
            isGRated: image.isGRated || false,
            noAiTraining: image.noAiTraining || false
        };
    }

    const metadataPath = path.join(IMAGES_DIR, 'metadata.json');
    await fsp.writeFile(metadataPath, JSON.stringify(metadata, null, 2));
    console.log(`💾 Metadata saved to: ${metadataPath}`);
    console.log(`📊 Total entries: ${Object.keys(metadata).length}\n`);

    console.log('✨ Done!');
}

main().catch(console.error);
