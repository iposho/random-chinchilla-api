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
