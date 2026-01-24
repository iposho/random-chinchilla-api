'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';

interface ApiResponse {
  image?: string;
  author?: string;
  mediawikiUrl?: string;
  pixabayUrl?: string;
  basename?: string;
  webpFile?: string | null;
  cloudinaryUrl?: string;
  source?: 'wikimedia' | 'pixabay';
  error?: string;
  message?: string;
}

export default function Home() {
  const [response, setResponse] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [responseTime, setResponseTime] = useState<number | null>(null);
  const [activeEndpoint, setActiveEndpoint] = useState<string>('');

  const testEndpoint = async (endpoint: string) => {
    setLoading(true);
    setActiveEndpoint(endpoint);
    setResponse(null);
    setResponseTime(null);

    const startTime = performance.now();
    
    try {
      const res = await fetch(endpoint);
      const data = await res.json();
      const endTime = performance.now();
      
      setResponse(data);
      setResponseTime(endTime - startTime);
    } catch (error) {
      setResponse({
        error: 'Request failed',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    } finally {
      setLoading(false);
    }
  };

  const copyCurl = (endpoint: string) => {
    const curl = `curl ${window.location.origin}${endpoint}`;
    navigator.clipboard.writeText(curl);
    alert('Curl command copied to clipboard!');
  };

  // Auto-load on page open
  useEffect(() => {
    // Load only on client
    if (typeof window !== 'undefined') {
      testEndpoint('/api/random');
    }
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-12 max-w-5xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-4 mb-4">
            <Image
              src="/logo.png"
              alt="Chinchilla Logo"
              width={64}
              height={64}
              priority
            />
            <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Random Chinchilla API
            </h1>
          </div>
          <p className="text-xl text-gray-600 dark:text-gray-300">
            Random chinchilla images from Wikimedia Commons and Pixabay
          </p>
        </div>

        {/* Response Display */}
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg p-8 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-2xl font-bold text-gray-800 dark:text-white">
              Response
            </h3>
            {responseTime && (
              <span className="text-sm text-gray-500 dark:text-gray-400">
                ⚡ {responseTime.toFixed(0)}ms
              </span>
            )}
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="mt-4 text-gray-600 dark:text-gray-400">Loading...</p>
            </div>
          ) : response ? (
            <>
              {/* Display Image if available */}
              {response.image && (
                <div className="mb-6 rounded-lg overflow-hidden">
                  <Image
                    src={response.image}
                    alt={response.basename || 'Chinchilla'}
                    width={800}
                    height={600}
                    className="w-full h-auto max-h-96 object-contain bg-gray-100 dark:bg-slate-900"
                    unoptimized
                  />
                </div>
              )}

              {/* JSON Response */}
              <pre className="bg-gray-100 dark:bg-slate-900 p-4 rounded overflow-x-auto text-sm">
                {JSON.stringify(response, null, 2)}
              </pre>

              {/* Wikimedia/Pixabay Link */}
              {response.mediawikiUrl && (
                <div className="mt-4">
                  <a
                    href={response.mediawikiUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    View on Wikimedia Commons →
                  </a>
                </div>
              )}
              {response.pixabayUrl && (
                <div className="mt-4">
                  <a
                    href={response.pixabayUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    View on Pixabay →
                  </a>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
              <p>No response yet. Click "Test Endpoint" below to load data.</p>
            </div>
          )}
        </div>

        {/* API Documentation */}
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg p-8 mb-8">
          <h2 className="text-3xl font-bold mb-6 text-gray-800 dark:text-white">
            API Endpoints
          </h2>

          {/* Endpoint 1: /api/random */}
          <div className="mb-8 border-b border-gray-200 dark:border-gray-700 pb-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="inline-block bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 px-3 py-1 rounded font-mono text-sm font-semibold mr-3">
                  GET
                </span>
                <span className="text-lg font-mono text-gray-700 dark:text-gray-300">
                  /api/random
                </span>
              </div>
              <button
                onClick={() => copyCurl('/api/random')}
                className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
              >
                Copy curl
              </button>
            </div>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Returns a random chinchilla image with metadata including author and Wikimedia link.
            </p>
            
            <details className="mb-4">
              <summary className="cursor-pointer text-blue-600 dark:text-blue-400 font-semibold">
                Example Response
              </summary>
              <pre className="mt-2 bg-gray-100 dark:bg-slate-900 p-4 rounded overflow-x-auto text-sm">
{`{
  "image": "https://res.cloudinary.com/.../chinchilla.webp",
  "author": "Wikipedia User",
  "mediawikiUrl": "https://commons.wikimedia.org/wiki/File:...",
  "basename": "Chinchilla_1"
}`}
              </pre>
            </details>

            <button
              onClick={() => testEndpoint('/api/random')}
              disabled={loading && activeEndpoint === '/api/random'}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-semibold transition disabled:opacity-50"
            >
              {loading && activeEndpoint === '/api/random' ? 'Testing...' : 'Test Endpoint'}
            </button>
          </div>

          {/* Endpoint 2: /api/random/info */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="inline-block bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 px-3 py-1 rounded font-mono text-sm font-semibold mr-3">
                  GET
                </span>
                <span className="text-lg font-mono text-gray-700 dark:text-gray-300">
                  /api/random/info
                </span>
              </div>
              <button
                onClick={() => copyCurl('/api/random/info')}
                className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
              >
                Copy curl
              </button>
            </div>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Returns metadata only (without the image data) for a random chinchilla.
            </p>
            
            <details className="mb-4">
              <summary className="cursor-pointer text-blue-600 dark:text-blue-400 font-semibold">
                Example Response
              </summary>
              <pre className="mt-2 bg-gray-100 dark:bg-slate-900 p-4 rounded overflow-x-auto text-sm">
{`{
  "basename": "Chinchilla_1",
  "author": "Wikipedia User",
  "mediawikiUrl": "https://commons.wikimedia.org/wiki/File:...",
  "webpFile": "File_Chinchilla_1_by_User.webp",
  "cloudinaryUrl": "https://res.cloudinary.com/..."
}`}
              </pre>
            </details>

            <button
              onClick={() => testEndpoint('/api/random/info')}
              disabled={loading && activeEndpoint === '/api/random/info'}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-semibold transition disabled:opacity-50"
            >
              {loading && activeEndpoint === '/api/random/info' ? 'Testing...' : 'Test Endpoint'}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 text-center text-gray-500 dark:text-gray-400 text-sm">
          <p>
            Built with Next.js, TypeScript, and Cloudinary
          </p>
          <p className="mt-2">
            Images sourced from{' '}
            <a
              href="https://commons.wikimedia.org/wiki/Category:Domestic_chinchilla"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 dark:text-blue-400 hover:underline"
            >
              Wikimedia Commons
            </a>
            {' '}and{' '}
            <a
              href="https://pixabay.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 dark:text-blue-400 hover:underline"
            >
              Pixabay
            </a>
          </p>
          <p className="mt-4 text-gray-400 dark:text-gray-500">
            © {new Date().getFullYear()} <a
              href="https://kuzyak.in"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 dark:text-blue-400 hover:underline font-semibold"
            >
              Pavel Kuzyakin
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
