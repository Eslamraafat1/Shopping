import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { contentSecurityPolicy, securityHeaders } from './src/config/security';

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ['@electric-sql/pglite', 'pg', 'sharp'],
  images: { formats: ['image/avif', 'image/webp'] },
  // The build machine has 8 GB of RAM.
  experimental: { cpus: 2 },
  headers: async () => [
    { source: '/:path*', headers: securityHeaders },
    // Portals set their own policy, with a nonce, in proxy.ts.
    { source: '/:path((?!(?:ar|en)/(?:company|carrier|point|admin|me|sign-in)(?:/|$)).*)', headers: [{ key: 'Content-Security-Policy', value: contentSecurityPolicy() }] },
  ],
};
export default createNextIntlPlugin('./src/i18n/request.ts')(config);
