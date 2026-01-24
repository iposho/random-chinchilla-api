export interface ChinchillaMetadata {
  basename: string;
  author: string;
  mediawikiUrl?: string; // Для Wikimedia Commons
  pixabayUrl?: string; // Для Pixabay
  originalFile?: string; // Для Wikimedia Commons
  webpFile: string | null;
  cloudinaryUrl?: string;
  // Дополнительные поля из Pixabay (опционально)
  source?: 'wikimedia' | 'pixabay';
}

export interface MetadataCollection {
  [key: string]: ChinchillaMetadata;
}

export interface ChinchillaResponse {
  image: string; // data URL или cloudinary URL
  author: string;
  mediawikiUrl?: string; // Для Wikimedia Commons
  pixabayUrl?: string; // Для Pixabay
  basename: string;
  source?: 'wikimedia' | 'pixabay';
}

export interface ChinchillaInfoResponse {
  basename: string;
  author: string;
  mediawikiUrl?: string; // Для Wikimedia Commons
  pixabayUrl?: string; // Для Pixabay
  webpFile: string | null;
  cloudinaryUrl?: string;
  source?: 'wikimedia' | 'pixabay';
}
