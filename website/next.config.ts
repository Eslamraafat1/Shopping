import type { NextConfig } from 'next';
import createMDX from '@next/mdx';
import createNextIntlPlugin from 'next-intl/plugin';
import { contentSecurityPolicy, mapWorkerPolicy, securityHeaders } from './src/config/security';

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The Dockerfile asks for a folder that runs without node_modules.
  ...(process.env.STANDALONE === '1' ? { output: 'standalone' as const } : {}),
  serverExternalPackages: ['@electric-sql/pglite', 'pg', 'sharp'],
  images: { formats: ['image/avif', 'image/webp'] },
  // The build machine has 8 GB of RAM.
  experimental: { cpus: 2 },
  // The Markdown copy of a page: its address plus .md
  rewrites: async () => [{ source: '/:l(ar|en)/:path*.md', destination: '/md/:l/:path*' }],
  headers: async () => [
    { source: '/:path*', headers: securityHeaders },
    { source: '/:path((?!(?:ar|en)/(?:company|carrier|point|admin|me|sign-in)(?:/|$)).*)', headers: [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }] },
    // A trial address should not show up in search results.
    ...(process.env.NOINDEX === '1' ? [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] }] : []),
    // Portals set their own policy, with a nonce, in proxy.ts.
    { source: '/:path((?!(?:ar|en)/(?:company|carrier|point|admin|me|sign-in)(?:/|$)).*)', headers: [{ key: 'Content-Security-Policy', value: contentSecurityPolicy() }] },
    // The map's worker joins Arabic letters with a script it evaluates. Only the worker may do that, never a page.
    { source: '/vendor/map-worker.mjs', headers: [{ key: 'Content-Security-Policy', value: mapWorkerPolicy }] },
    // The one page our own portal shows inside a frame: a preview of the shop widget.
    { source: '/widget-preview.html', headers: [{ key: 'Content-Security-Policy', value: contentSecurityPolicy() }] },
  ],
};
export default createNextIntlPlugin('./src/i18n/request.ts')(createMDX({ options: { remarkPlugins: ['remark-gfm'] } })(config));
