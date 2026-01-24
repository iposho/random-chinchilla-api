import { NextResponse } from 'next/server';
import { getRandomChinchilla } from '@/lib/metadata';
import { getCloudinaryUrl } from '@/lib/cloudinary';
import { ChinchillaResponse } from '@/types/chinchilla';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const chinchilla = getRandomChinchilla();
    
    if (!chinchilla) {
      return NextResponse.json(
        {
          error: 'No images available',
          message: 'No WebP images found. Please run convert-to-webp.js first.'
        },
        { status: 404 }
      );
    }

    let imageUrl: string;
    
    // Если есть Cloudinary URL, используем его
    if (chinchilla.cloudinaryUrl) {
      imageUrl = chinchilla.cloudinaryUrl;
    } else {
      // Если Cloudinary еще не настроен, возвращаем путь к локальному файлу
      // (это работает только в dev режиме)
      imageUrl = `/images-webp/${chinchilla.webpFile}`;
    }

    const response: ChinchillaResponse = {
      image: imageUrl,
      author: chinchilla.author,
      mediawikiUrl: chinchilla.mediawikiUrl,
      pixabayUrl: chinchilla.pixabayUrl,
      basename: chinchilla.basename,
      source: chinchilla.source,
    };

    return NextResponse.json(response, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    });
  } catch (error) {
    console.error('Error in /api/random:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
