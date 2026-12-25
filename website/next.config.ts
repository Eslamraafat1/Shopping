import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ['@electric-sql/pglite', 'pg', 'sharp'],
  images: { formats: ['image/avif', 'image/webp'] },
  // The build machine has 8 GB of RAM.
  experimental: { cpus: 2 },
};
export default createNextIntlPlugin('./src/i18n/request.ts')(config);
