import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Random Chinchilla API",
  description: "API for random chinchilla images from Wikimedia Commons and Pixabay",
  authors: [{ name: "Pavel Kuzyakin", url: "https://kuzyak.in" }],
  icons: {
    icon: '/logo.png',
    apple: '/logo.png',
  },
  viewport: {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 5,
  },
  openGraph: {
    title: "Random Chinchilla API",
    description: "Random chinchilla images from Wikimedia Commons and Pixabay",
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Random Chinchilla API',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "Random Chinchilla API",
    description: "Random chinchilla images from Wikimedia Commons and Pixabay",
    images: ['/og-image.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
