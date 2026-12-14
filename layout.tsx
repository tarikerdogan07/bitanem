import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Bitanemmmm',
  description: 'Tarık ve Şeyma için ortak anı ve yaşam alanı',
};

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
