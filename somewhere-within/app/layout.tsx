import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { Gate } from '@/components/Gate';

export const metadata: Metadata = { title: 'Somewhere Within', description: 'A little space for everything that makes me, me.', robots: { index: false, follow: false } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f4ecdf' };

// Sets the saved colours before anything is painted, so dark mode never flashes white.
const early = `try{var l=localStorage,d=document.documentElement.dataset;d.mode=l.getItem('mode')||'light';d.accent=l.getItem('accent')||'sage'}catch(e){}`;
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: early }} /></head>
      <body><Gate>{children}</Gate></body>
    </html>
  );
}
