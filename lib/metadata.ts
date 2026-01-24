import { MetadataCollection, ChinchillaMetadata } from '@/types/chinchilla';
import fs from 'fs';
import path from 'path';

let cachedMetadata: MetadataCollection | null = null;

export function loadMetadata(): MetadataCollection {
  if (cachedMetadata) {
    return cachedMetadata;
  }

  const metadataPath = path.join(process.cwd(), 'public', 'metadata.json');
  const fileContent = fs.readFileSync(metadataPath, 'utf-8');
  cachedMetadata = JSON.parse(fileContent);
  
  return cachedMetadata as MetadataCollection;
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
  
  return { total, withWebp, withCloudinary };
}
