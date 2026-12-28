import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/seo';

/** Portals and tracking pages carry `noindex`, so they stay open here: a crawler must be able to read it. */
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/api/v1/', '/api/auth/', '/api/live', '/api/identity', '/api/company-papers', '/api/photo'] }, { userAgent: ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'CCBot'], allow: '/', disallow: ['/api/'] }], sitemap: `${siteUrl()}/sitemap.xml` };
}
