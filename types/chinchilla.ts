export interface ChinchillaMetadata {
  basename: string;
  author: string;
  mediawikiUrl: string;
  originalFile: string;
  webpFile: string | null;
  cloudinaryUrl?: string;
}

export interface MetadataCollection {
  [key: string]: ChinchillaMetadata;
}

export interface ChinchillaResponse {
  image: string; // data URL или cloudinary URL
  author: string;
  mediawikiUrl: string;
  basename: string;
}

export interface ChinchillaInfoResponse {
  basename: string;
  author: string;
  mediawikiUrl: string;
  webpFile: string | null;
  cloudinaryUrl?: string;
}
