import type { NextConfig } from 'next';

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const dev = process.env.NODE_ENV !== 'production';
// The browser may only talk to this app, your own Supabase project, and OpenStreetMap for the travel map.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' blob: data: https://tile.openstreetmap.org ${supabase}`,
  `connect-src 'self' data: blob: https://nominatim.openstreetmap.org ${supabase} ${supabase.replace('https', 'wss')}`,
  "font-src 'self' data:", "frame-ancestors 'none'", "form-action 'self'", "base-uri 'self'", "object-src 'none'",
].join('; ');

export default {
  distDir: process.env.WORLD_BUILD || '.next',
  poweredByHeader: false,
  turbopack: { root: __dirname },
  headers: async () => [{
    source: '/:path*',
    headers: [
      { key: 'Content-Security-Policy', value: csp },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
    ],
  }],
} satisfies NextConfig;
