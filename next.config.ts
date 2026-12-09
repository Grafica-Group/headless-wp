import type { NextConfig } from 'next';

const indexable = process.env.SITE_INDEXABLE === 'true';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
  // A preview is never indexed (gestion LA1); the header covers files the meta tag cannot (images, feeds).
  ...(indexable ? [] : [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]),
];

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  typedRoutes: true,
  images: {
    loader: 'custom',
    loaderFile: './lib/image-loader.ts',
    // Kept to the widths scripts/media.mjs writes (lib/image-loader.ts MEDIA_WIDTHS).
    deviceSizes: [640, 768, 960, 1280, 1600, 1920, 2560],
    imageSizes: [320, 480],
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // Not immutable: derivative names follow the WordPress file name, not a content hash (gestion BU9).
      { source: '/media/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' }] },
    ];
  },
};

export default config;
