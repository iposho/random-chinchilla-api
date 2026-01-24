export interface ChinchillaMetadata {
  basename: string;
  author: string;
  mediawikiUrl?: string; // For Wikimedia Commons
  pixabayUrl?: string; // For Pixabay
  originalFile?: string; // For Wikimedia Commons
  webpFile: string | null;
  cloudinaryUrl?: string;
  // Additional fields from Pixabay (optional)
  source?: 'wikimedia' | 'pixabay';
}

export interface MetadataCollection {
  [key: string]: ChinchillaMetadata;
}

export interface ChinchillaResponse {
  image: string; // data URL or cloudinary URL
  author: string;
  mediawikiUrl?: string; // For Wikimedia Commons
  pixabayUrl?: string; // For Pixabay
  basename: string;
  source?: 'wikimedia' | 'pixabay';
}

export interface ChinchillaInfoResponse {
  basename: string;
  author: string;
  mediawikiUrl?: string; // For Wikimedia Commons
  pixabayUrl?: string; // For Pixabay
  webpFile: string | null;
  cloudinaryUrl?: string;
  source?: 'wikimedia' | 'pixabay';
}
