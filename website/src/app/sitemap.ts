import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { allStops } from '@/config/nav';
import { helpPages } from '@/content/help';
import { legalPages } from '@/content/legal';
import { urlOf } from '@/lib/seo';
import { publicLines } from '@/server/network-read';
import { journal } from '@/server/site';

/** Both languages of every page that may be indexed. Lines come from the database, and only the published ones with their own text. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const articles = await journal();
  const lines: { path: string }[] = (await publicLines()).filter((x) => x.published && x.content?.ar && x.content.en).map((x) => ({ path: `/lines/${x.slug}` })), dated = new Map<string, string>([...articles.map((a) => [`/blog/${a.slug}`, a.date] as const), ...legalPages.map((x) => [`/${x.slug}`, x.updated] as const)]);
  const paths = [...new Set([...allStops.map((x) => x.path), ...articles.map((a) => `/blog/${a.slug}`), ...helpPages.map((h) => `/help/${h.slug}`), ...lines.map((x) => x.path)])];
  return paths.flatMap((path) => (['ar', 'en'] as const).map((l) => ({ url: urlOf(l, path), alternates: { languages: { ar: urlOf('ar', path), en: urlOf('en', path), 'x-default': urlOf('ar', path) } }, ...(dated.has(path) ? { lastModified: dated.get(path)! } : {}) })));
}
