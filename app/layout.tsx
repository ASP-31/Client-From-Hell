import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/jetbrains-mono';
import './globals.css';

function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return /^https?:\/\//i.test(explicit) ? explicit : `https://${explicit}`;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel.replace(/^https?:\/\//i, '')}`;
  return 'http://localhost:3000';
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: 'Client From Hell — survive 10 days with three impossible clients',
  description:
    'A freelance survival game. Mr. Logo wants the logo bigger, Mrs. Next-Week will pay you next week, and Mr. Quick Call just needs five minutes. AI writes the clients and judges what you type — game code clamps every number.',
  applicationName: 'Client From Hell',
  openGraph: {
    title: 'Client From Hell',
    description:
      'Three impossible clients. Ten days. One inbox from hell. Say yes and you burn out, say no and you go broke.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Client From Hell',
    description:
      'Three impossible clients. Ten days. One inbox from hell. Say yes and you burn out, say no and you go broke.',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#F4EDE0',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
