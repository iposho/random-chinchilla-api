import { NextResponse } from 'next/server';
import { getRandomChinchilla } from '@/lib/metadata';
import { ChinchillaInfoResponse } from '@/types/chinchilla';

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

    const response: ChinchillaInfoResponse = {
      basename: chinchilla.basename,
      author: chinchilla.author,
      mediawikiUrl: chinchilla.mediawikiUrl,
      pixabayUrl: chinchilla.pixabayUrl,
      webpFile: chinchilla.webpFile,
      cloudinaryUrl: chinchilla.cloudinaryUrl,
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
    console.error('Error in /api/random/info:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
