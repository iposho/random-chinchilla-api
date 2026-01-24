import { MetadataCollection, ChinchillaMetadata } from '@/types/chinchilla';
import fs from 'fs';
import path from 'path';

let cachedMetadata: MetadataCollection | null = null;

interface PixabayMetadata {
  id: number;
  basename: string;
  author: string;
  pixabayUrl: string;
  webpFile?: string | null;
  cloudinaryUrl?: string;
  [key: string]: any; // Дополнительные поля
}

function loadWikimediaMetadata(): MetadataCollection {
  try {
    const metadataPath = path.join(process.cwd(), 'public', 'metadata.json');
    const fileContent = fs.readFileSync(metadataPath, 'utf-8');
    const data = JSON.parse(fileContent);
    
    // Добавляем source для всех записей
    const normalized: MetadataCollection = {};
    for (const [key, value] of Object.entries(data)) {
      normalized[key] = {
        ...(value as ChinchillaMetadata),
        source: 'wikimedia' as const,
      };
    }
    
    return normalized;
  } catch (error) {
    console.warn('Could not load Wikimedia metadata:', error);
    return {};
  }
}

function loadPixabayMetadata(): MetadataCollection {
  try {
    const metadataPath = path.join(process.cwd(), 'pixabay', 'metadata.json');
    const fileContent = fs.readFileSync(metadataPath, 'utf-8');
    const data: Record<string, PixabayMetadata> = JSON.parse(fileContent);
    
    // Нормализуем данные Pixabay в формат ChinchillaMetadata
    const normalized: MetadataCollection = {};
    for (const [key, value] of Object.entries(data)) {
      normalized[key] = {
        basename: value.basename,
        author: value.author,
        pixabayUrl: value.pixabayUrl,
        webpFile: value.webpFile || null,
        cloudinaryUrl: value.cloudinaryUrl,
        source: 'pixabay' as const,
      };
    }
    
    return normalized;
  } catch (error) {
    console.warn('Could not load Pixabay metadata:', error);
    return {};
  }
}

export function loadMetadata(): MetadataCollection {
  if (cachedMetadata) {
    return cachedMetadata;
  }

  // Загружаем метаданные из обоих источников
  const wikimediaMetadata = loadWikimediaMetadata();
  const pixabayMetadata = loadPixabayMetadata();
  
  // Объединяем метаданные (Pixabay имеет приоритет при конфликтах ключей)
  cachedMetadata = {
    ...wikimediaMetadata,
    ...pixabayMetadata,
  };
  
  return cachedMetadata;
}

export function clearMetadataCache(): void {
  cachedMetadata = null;
}

export function getRandomChinchilla(): ChinchillaMetadata | null {
  const metadata = loadMetadata();
  
  // Фильтруем только записи с webpFile
  const validEntries = Object.entries(metadata).filter(
    ([_, data]) => data.webpFile !== null
  );
  
  if (validEntries.length === 0) {
    return null;
  }
  
  const randomIndex = Math.floor(Math.random() * validEntries.length);
  const [_, chinchilla] = validEntries[randomIndex];
  
  return chinchilla;
}

export function getMetadataStats() {
  const metadata = loadMetadata();
  const total = Object.keys(metadata).length;
  const withWebp = Object.values(metadata).filter(m => m.webpFile !== null).length;
  const withCloudinary = Object.values(metadata).filter(m => m.cloudinaryUrl).length;
  const wikimedia = Object.values(metadata).filter(m => m.source === 'wikimedia').length;
  const pixabay = Object.values(metadata).filter(m => m.source === 'pixabay').length;
  
  return { total, withWebp, withCloudinary, wikimedia, pixabay };
}
