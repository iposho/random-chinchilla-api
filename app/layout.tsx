import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chinchilla Wiki API",
  description: "API for random chinchilla images from Wikimedia Commons",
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
