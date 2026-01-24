
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const { Readable } = require('stream');
const { finished } = require('stream/promises');
const https = require('https');
const http = require('http');

const API_ENDPOINT = 'https://commons.wikimedia.org/w/api.php';
// Поиск только по категории Category:Domestic_chinchilla (домашние шиншиллы)
const SDC_SEARCH = 'incategory:Domestic_chinchilla';
const IMAGE_LIMIT = 100;
const MAX_WIDTH = 800;
// Лимиты API Wikimedia Commons:
// - Анонимные запросы: 500 запросов в час
// - Это примерно 8.3 запроса в минуту или 1 запрос каждые 7.2 секунды
const API_RATE_LIMIT_PER_HOUR = 500;
const API_RATE_LIMIT_SAFE = 450; // Используем 90% лимита для безопасности
const REQUEST_DELAY_MS = 8000; // 8 секунд между запросами для безопасного использования лимита
// Фильтр по дате: только файлы, загруженные после этой даты (в формате YYYYMMDDHHMMSS)
// Например, для файлов с 2020 года: '20200101000000'
// Для файлов с 2015 года: '20150101000000'
// null = без ограничения по дате
const MIN_UPLOAD_DATE = null; // Без ограничения по дате
const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

// Система отслеживания лимитов API
class RateLimiter {
    constructor(maxRequestsPerHour, safeLimit) {
        this.maxRequests = maxRequestsPerHour;
        this.safeLimit = safeLimit;
        this.requests = []; // Массив временных меток запросов
        this.hourInMs = 60 * 60 * 1000; // 1 час в миллисекундах
    }

    // Проверяем, можно ли сделать запрос
    canMakeRequest() {
        const now = Date.now();
        // Удаляем запросы старше часа
        this.requests = this.requests.filter(timestamp => now - timestamp < this.hourInMs);
        
        return this.requests.length < this.safeLimit;
    }

    // Регистрируем запрос
    recordRequest() {
        this.requests.push(Date.now());
    }

    // Получаем время до следующего доступного слота
    getWaitTime() {
        const now = Date.now();
        this.requests = this.requests.filter(timestamp => now - timestamp < this.hourInMs);
        
        if (this.requests.length < this.safeLimit) {
            return 0;
        }

        // Находим самый старый запрос
        const oldestRequest = Math.min(...this.requests);
        const timeUntilOldestExpires = this.hourInMs - (now - oldestRequest);
        
        return Math.max(0, timeUntilOldestExpires);
    }

    // Получаем статистику
    getStats() {
        const now = Date.now();
        this.requests = this.requests.filter(timestamp => now - timestamp < this.hourInMs);
        
        return {
            requestsInLastHour: this.requests.length,
            maxRequests: this.maxRequests,
            safeLimit: this.safeLimit,
            remaining: this.safeLimit - this.requests.length
        };
    }
}

const rateLimiter = new RateLimiter(API_RATE_LIMIT_PER_HOUR, API_RATE_LIMIT_SAFE);

async function searchFilesBySDC(limit) {
    let files = [];
    let gsrOffset = 0;
    const gsrLimit = 500; // Максимум результатов за один запрос

    do {
        try {
            // Проверяем лимиты API перед запросом
            const waitTime = rateLimiter.getWaitTime();
            if (waitTime > 0) {
                console.log(`Rate limit: waiting ${Math.ceil(waitTime / 1000)}s before next request...`);
                await new Promise(resolve => setTimeout(resolve, waitTime));
            }

            const params = new URLSearchParams({
                action: 'query',
                generator: 'search',
                gsrsearch: SDC_SEARCH,
                gsrnamespace: '6', // Только файлы (namespace 6)
                gsrlimit: gsrLimit.toString(),
                gsroffset: gsrOffset.toString(),
                prop: 'info', // Получаем базовую информацию о страницах
                format: 'json',
                origin: '*',
            });

            rateLimiter.recordRequest();
            const response = await fetch(`${API_ENDPOINT}?${params.toString()}`, {
                headers: { 'User-Agent': USER_AGENT },
            });

            if (!response.ok) {
                throw new Error(`API request failed with status ${response.status}`);
            }

            const data = await response.json();
            
            if (!data.query || !data.query.pages) {
                break;
            }

            // Преобразуем объект pages в массив
            const pages = Object.values(data.query.pages);
            
            for (const page of pages) {
                if (files.length >= limit) break;
                
                // Проверяем, что это файл (namespace 6)
                if (page.ns === 6) {
                    files.push({
                        title: page.title,
                        pageid: page.pageid
                    });
                }
            }

            // Проверяем, есть ли еще результаты
            if (data.continue && data.continue.gsroffset) {
                gsrOffset = data.continue.gsroffset;
            } else {
                break;
            }

        } catch (error) {
            console.error(`Error searching files by SDC:`, error.message);
            break;
        }
    } while (files.length < limit);

    return files.slice(0, limit);
}


async function getImageInfo(title) {
    try {
        // Проверяем лимиты API перед запросом
        const waitTime = rateLimiter.getWaitTime();
        if (waitTime > 0) {
            console.log(`Rate limit: waiting ${Math.ceil(waitTime / 1000)}s before next request...`);
            await new Promise(resolve => setTimeout(resolve, waitTime));
        }

        const params = new URLSearchParams({
            action: 'query',
            titles: title,
            prop: 'imageinfo',
            iiprop: 'url|user|extmetadata|timestamp',
            iiurlwidth: MAX_WIDTH,
            format: 'json',
            origin: '*',
        });

        rateLimiter.recordRequest();
        const response = await fetch(`${API_ENDPOINT}?${params.toString()}`, {
            headers: { 'User-Agent': USER_AGENT },
        });

        if (!response.ok) {
            throw new Error(`API request failed with status ${response.status}`);
        }

        const data = await response.json();
        const pages = data.query.pages;
        const page = Object.values(pages)[0];
        if (page.imageinfo && page.imageinfo.length > 0) {
            return page.imageinfo[0];
        }
    } catch (error) {
        console.error(`Error fetching image info for ${title}:`, error.message);
    }
    return null;
}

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
                if (res.statusCode === 403) {
                    fileStream.close();
                    fs.unlink(filePath, () => {}); // Удаляем пустой файл
                    reject(new Error(`403 Forbidden: Failed to download ${filename} from ${url}. This may be due to access restrictions.`));
                    return;
                }

                if (res.statusCode === 429) {
                    fileStream.close();
                    fs.unlink(filePath, () => {}); // Удаляем пустой файл
                    // Возвращаем специальный код '429' для обработки
                    reject('429');
                    return;
                }

                if (res.statusCode !== 200) {
                    fileStream.close();
                    fs.unlink(filePath, () => {}); // Удаляем пустой файл
                    reject(new Error(`Failed to download ${filename}: ${res.statusCode} ${res.statusMessage}`));
                    return;
                }

                res.pipe(fileStream);

                fileStream.on('finish', () => {
                    fileStream.close();
                    console.log(`Downloaded: ${filename}`);
                    resolve(true);
                });
            });

            req.on('error', (error) => {
                fileStream.close();
                fs.unlink(filePath, () => {}); // Удаляем пустой файл
                reject(error);
            });

            req.end();
        } catch (error) {
            reject(error);
        }
    }).catch((error) => {
        // Если это специальный код 429, возвращаем его для обработки
        if (error === '429') {
            console.error(`Error downloading ${filename}: 429 Too Many Requests. Rate limited by Wikimedia.`);
            return '429';
        }
        console.error(`Error downloading ${filename}:`, error.message || error);
        return false;
    });
}


function sanitizeFilename(filename) {
    return filename.replace(/[<>:"/\\|?*]/g, '_');
}

function convertThumbUrlToDirectUrl(thumbUrl) {
    // Преобразуем thumb URL в прямой URL
    // Пример: /thumb/4/43/file.jpg/960px-file.jpg -> /4/43/file.jpg
    if (!thumbUrl) return null;
    
    try {
        const url = new URL(thumbUrl);
        let pathname = url.pathname;
        
        // Если это thumb URL (содержит /thumb/)
        if (pathname.includes('/thumb/')) {
            // Убираем /thumb/ и последнюю часть после последнего /
            // /thumb/4/43/file.jpg/960px-file.jpg -> /4/43/file.jpg
            pathname = pathname.replace('/thumb/', '/');
            const parts = pathname.split('/');
            // Убираем последнюю часть (размер превью)
            if (parts.length > 0) {
                parts.pop();
            }
            pathname = parts.join('/');
            url.pathname = pathname;
            return url.toString();
        }
        
        return thumbUrl;
    } catch (error) {
        return thumbUrl;
    }
}

async function main() {
    console.log(`Searching for chinchilla images in Category:Domestic_chinchilla...`);
    console.log(`Search query: ${SDC_SEARCH}`);
    console.log(`  - Категория: Category:Domestic_chinchilla (домашние шиншиллы)`);
    console.log(`\nAPI Rate Limits:`);
    console.log(`  - Лимит: ${API_RATE_LIMIT_PER_HOUR} запросов/час`);
    console.log(`  - Безопасный лимит: ${API_RATE_LIMIT_SAFE} запросов/час (90%)`);
    console.log(`  - Задержка между запросами: ${REQUEST_DELAY_MS / 1000}с\n`);

    const imagesDir = path.join(__dirname, 'images');
    try {
        await fsp.mkdir(imagesDir, { recursive: true });
    } catch (error) {
        console.error('Could not create images directory:', error);
        return;
    }

    const members = await searchFilesBySDC(IMAGE_LIMIT);
    if (!members || members.length === 0) {
        console.log('No images found in Category:Domestic_chinchilla.');
        return;
    }

    console.log(`Found ${members.length} images. Starting download...\n`);
    const startTime = Date.now();

    // Загружаем список существующих файлов для быстрой проверки без API
    console.log(`Checking existing files in ${imagesDir}...`);
    let existingFiles = new Set();
    try {
        const files = await fsp.readdir(imagesDir);
        for (const file of files) {
            if (file.startsWith('File_')) {
                // Извлекаем базовое имя файла (без автора и расширения)
                // Формат: File_Basename_by_Author.ext
                const match = file.match(/^File_(.+?)_by_/);
                if (match) {
                    const basename = match[1].toLowerCase();
                    existingFiles.add(basename);
                } else {
                    // Если нет "_by_", значит это просто File_Basename.ext
                    const basename = file.replace(/^File_/, '').replace(/\.[^.]+$/, '').toLowerCase();
                    existingFiles.add(basename);
                }
            }
        }
        console.log(`Found ${existingFiles.size} existing files to skip`);
        if (existingFiles.size > 0 && existingFiles.size <= 10) {
            console.log(`  Sample: ${Array.from(existingFiles).slice(0, 5).join(', ')}`);
        }
        console.log('');
    } catch (error) {
        console.log(`Could not read existing files directory: ${error.message}\n`);
    }

    let downloadedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;
    let rateLimitedCount = 0;
    let alreadyExistsCount = 0;

    for (let i = 0; i < members.length; i++) {
        const member = members[i];
        const stats = rateLimiter.getStats();
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        
        // Показываем прогресс и статистику лимитов каждые 5 файлов
        if (i % 5 === 0 || i === 0) {
            console.log(`\n[${new Date().toLocaleTimeString()}] Progress: ${i + 1}/${members.length} files (${elapsed}s elapsed)`);
            console.log(`  Downloaded: ${downloadedCount} | Skipped: ${skippedCount} | Exists: ${alreadyExistsCount} | Errors: ${errorCount} | Rate Limited: ${rateLimitedCount}`);
            console.log(`  API Stats: ${stats.requestsInLastHour}/${stats.safeLimit} requests used (${stats.remaining} remaining)`);
        }
        
        console.log(`\n[${i + 1}/${members.length}] Processing: ${member.title}`);
        
        // Проверяем существование файла по базовому имени без обращения к API
        // Убираем префикс "File:" если есть
        let baseTitle = member.title;
        if (baseTitle.startsWith('File:')) {
            baseTitle = baseTitle.substring(5); // Убираем "File:"
        }
        baseTitle = path.basename(baseTitle, path.extname(baseTitle));
        const baseTitleLower = baseTitle.toLowerCase();
        
        // Отладочный вывод для проверки
        if (existingFiles.size > 0) {
            console.log(`  🔍 Checking if "${baseTitleLower}" exists in ${existingFiles.size} known files...`);
        }
        
        // Проверяем, есть ли файл с таким базовым именем
        if (existingFiles.has(baseTitleLower)) {
            console.log(`  ⏭️  File with base name "${baseTitle}" already exists, skipping (no API call needed)`);
            alreadyExistsCount++;
            continue;
        }
        
        console.log(`  ✅ File not found locally, will fetch from API`);
        
        // Используем систему лимитов вместо фиксированной задержки
        const waitTime = rateLimiter.getWaitTime();
        if (waitTime > 0) {
            console.log(`  Rate limit: waiting ${Math.ceil(waitTime / 1000)}s before API request...`);
            await new Promise(resolve => setTimeout(resolve, waitTime));
        } else {
            // Минимальная задержка для вежливости
            await new Promise(resolve => setTimeout(resolve, REQUEST_DELAY_MS));
        }
        
        console.log(`  Fetching image info...`);
        const imageInfo = await getImageInfo(member.title);

        if (imageInfo) {
            // Фильтруем по дате загрузки, если указана минимальная дата
            if (MIN_UPLOAD_DATE && imageInfo.timestamp) {
                const uploadTimestamp = imageInfo.timestamp.replace(/[^0-9]/g, '').substring(0, 14);
                if (uploadTimestamp < MIN_UPLOAD_DATE) {
                    console.log(`  ⏭️  Skipping: uploaded ${imageInfo.timestamp} (before ${MIN_UPLOAD_DATE})`);
                    skippedCount++;
                    continue;
                }
            }
            
            console.log(`  📅 Upload date: ${imageInfo.timestamp || 'unknown'}`);
            console.log(`  👤 Author: ${imageInfo.user || 'Unknown'}`);
            
            // Проверяем на признаки домашних животных через метаданные
            // Ищем ключевые слова в описании или названии файла
            const titleLower = member.title.toLowerCase();
            const isLikelyPet = titleLower.includes('pet') || 
                               titleLower.includes('domestic') || 
                               titleLower.includes('cage') ||
                               titleLower.includes('home') ||
                               titleLower.includes('owner') ||
                               titleLower.includes('hand') ||
                               titleLower.includes('cute') ||
                               titleLower.includes('fluffy');
            
            // Если хотим только домашних, пропускаем файлы без признаков
            // Можно раскомментировать следующую строку для строгой фильтрации:
            // if (!isLikelyPet) continue;
            // Используем прямой url (полный размер), если доступен
            // Если нет, преобразуем thumburl в прямой URL
            let url = imageInfo.url;
            
            if (!url && imageInfo.thumburl) {
                url = convertThumbUrlToDirectUrl(imageInfo.thumburl);
            }
            
            if (url) {
                const author = imageInfo.user || 'Unknown';
                const extension = path.extname(new URL(url).pathname);
                const baseTitle = path.basename(member.title, path.extname(member.title));
                const filename = sanitizeFilename(`${baseTitle}_by_${author}${extension}`);
                const filePath = path.join(imagesDir, filename);

                // Проверяем, существует ли файл уже
                try {
                    await fsp.access(filePath);
                    // Файл существует, пропускаем
                    console.log(`  ⏭️  File already exists, skipping: ${filename}`);
                    alreadyExistsCount++;
                    continue;
                } catch (error) {
                    // Файл не существует, продолжаем скачивание
                }

                console.log(`  📥 Downloading: ${filename}`);
                console.log(`  🔗 URL: ${url.substring(0, 80)}...`);
                
                // Пробуем скачать с повторными попытками при 429 ошибке
                let success = false;
                let retries = 0;
                const maxRetries = 3;
                let got429 = false;
                
                while (!success && retries < maxRetries) {
                    if (retries > 0) {
                        // При повторной попытке увеличиваем задержку экспоненциально
                        // Начинаем с 30 секунд, затем 60, затем 120
                        const delay = Math.min(30000 * Math.pow(2, retries - 1), 300000); // Максимум 5 минут
                        console.log(`  🔄 Retry ${retries}/${maxRetries - 1}: waiting ${delay/1000}s before next attempt...`);
                        await new Promise(resolve => setTimeout(resolve, delay));
                    }
                    
                    const result = await downloadImage(url, filename, imagesDir);
                    success = result === true;
                    
                    // Проверяем, была ли это 429 ошибка
                    if (!success && result === '429') {
                        got429 = true;
                        rateLimitedCount++;
                        console.log(`  ⚠️  Rate limited (429) - attempt ${retries + 1}/${maxRetries}`);
                    } else if (!success) {
                        console.log(`  ❌ Download failed - attempt ${retries + 1}/${maxRetries}`);
                    }
                    
                    if (!success) {
                        retries++;
                    }
                }
                
                if (success) {
                    console.log(`  ✅ Successfully downloaded: ${filename}`);
                    downloadedCount++;
                } else {
                    errorCount++;
                    if (got429) {
                        console.log(`  🛑 Failed after ${maxRetries} attempts due to rate limiting`);
                    } else {
                        console.log(`  🛑 Failed after ${maxRetries} attempts`);
                    }
                }
                
                // Если получили 429 ошибку, делаем длительную паузу перед следующим файлом
                if (got429 && !success) {
                    const backoffDelay = 60000; // 1 минута пауза после 429
                    console.log(`  ⏸️  Rate limit backoff: waiting ${backoffDelay/1000}s before next file...`);
                    await new Promise(resolve => setTimeout(resolve, backoffDelay));
                }
                
                if (success) {
                    downloadedCount++;
                }
                
                // Используем систему лимитов для задержки между скачиваниями
                const waitTime = rateLimiter.getWaitTime();
                if (waitTime > 0) {
                    console.log(`  ⏳ Waiting ${Math.ceil(waitTime / 1000)}s (rate limit)...`);
                    await new Promise(resolve => setTimeout(resolve, waitTime));
                } else {
                    console.log(`  ⏳ Waiting ${REQUEST_DELAY_MS / 1000}s before next file...`);
                    await new Promise(resolve => setTimeout(resolve, REQUEST_DELAY_MS));
                }
            }
        }
    }

    const finalStats = rateLimiter.getStats();
    const totalTime = Math.floor((Date.now() - startTime) / 1000);
    const minutes = Math.floor(totalTime / 60);
    const seconds = totalTime % 60;
    
    console.log(`\n${'='.repeat(60)}`);
    console.log(`=== FINAL SUMMARY ===`);
    console.log(`${'='.repeat(60)}`);
    console.log(`Total time: ${minutes}m ${seconds}s`);
    console.log(`Files processed: ${members.length}`);
    console.log(`✅ Downloaded: ${downloadedCount} images`);
    console.log(`⏭️  Skipped: ${skippedCount} images (old date)`);
    console.log(`📁 Already exists: ${alreadyExistsCount} images (resumed from previous run)`);
    console.log(`❌ Errors: ${errorCount} images`);
    console.log(`⚠️  Rate limited: ${rateLimitedCount} images`);
    console.log(`📊 API Requests used: ${finalStats.requestsInLastHour}/${finalStats.safeLimit} (${finalStats.remaining} remaining)`);
    console.log(`${'='.repeat(60)}`);
}

main();
