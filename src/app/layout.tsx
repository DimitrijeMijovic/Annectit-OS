import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Annectit Procurement OS | Dubai, UAE',
  description: 'Annectit Development FZCO — 3-Tier Procurement Control, Stage-Gate G0-G7, Strict RBAC & Loopia Mail OS',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F8FAFC] text-[#111827] antialiased">{children}</body>
    </html>
  );
}
