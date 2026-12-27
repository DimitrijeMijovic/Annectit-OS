import type { Metadata } from 'next';
import './globals.css';
import AppShell from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'Annectit Procurement OS v3.0',
  description: 'Annectit Development FZCO – Dubai, UAE',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="sr">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
