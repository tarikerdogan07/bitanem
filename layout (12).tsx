import './globals.css';
import type { Metadata } from 'next';
import PwaRegister from './pwa-register';

export const metadata: Metadata = {
  title: 'Bitanemmmm',
  description: 'Tarık ve Şeyma için ortak anı ve yaşam alanı',
  applicationName: 'Bitanemmmm',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    title: 'Bitanemmmm',
    statusBarStyle: 'black-translucent',
  },
  formatDetection: { telephone: false },
  themeColor: '#100d12',
  viewport: {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr">
      <body>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
