import type { Metadata } from 'next';
import { brand, type Locale } from '@/config/brand';
import { legalStops, stopName } from '@/config/nav';
import { answers } from '@/content/answers';

export const siteUrl = (): string => (process.env.APP_URL ?? `https://${brand.domain}`).replace(/\/$/, '');
export const urlOf = (l: Locale, path: string): string => `${siteUrl()}/${l}${path === '/' ? '' : path}`;
const hasMarkdown = (path: string): boolean => /^\/(blog|help)\/./.test(path) || answers.some((x) => x.path === path) || legalStops.some((x) => x.path === path);
export interface PageWords { title: string; description: string }
/** Title, canonical, both languages and the share picture. `og` is the name of a picture made by `npm run og`. */
export function pageMeta(l: Locale, path: string, w: PageWords, o: { og?: string; index?: boolean; absolute?: boolean; article?: { date: string } } = {}): Metadata {
  const image = { url: `/og/${o.og ?? 'home'}-${l}.jpg`, width: 1200, height: 630, alt: w.title };
  return {
    title: o.absolute ? { absolute: w.title } : w.title, description: w.description,
    alternates: { canonical: urlOf(l, path), languages: { ar: urlOf('ar', path), en: urlOf('en', path), 'x-default': urlOf('ar', path) }, ...(hasMarkdown(path) ? { types: { 'text/markdown': `${urlOf(l, path === '/' ? '/home' : path)}.md` } } : {}) },
    openGraph: { title: w.title, description: w.description, url: urlOf(l, path), siteName: brand.name[l], locale: l === 'ar' ? 'ar_EG' : 'en_US', images: [image], ...(o.article ? { type: 'article' as const, publishedTime: o.article.date } : { type: 'website' as const }) },
    twitter: { card: 'summary_large_image', title: w.title, description: w.description, images: [image.url] },
    ...(o.index === false ? { robots: { index: false, follow: true } } : {}),
  };
}
export const orgId = (): string => `${siteUrl()}/#organization`;
export function organization(l: Locale) {
  const c = brand.contacts, s = Object.values(brand.socials).filter(Boolean);
  return { '@type': 'Organization', '@id': orgId(), name: brand.name[l], alternateName: brand.name[l === 'ar' ? 'en' : 'ar'], url: siteUrl(), logo: `${siteUrl()}/icons/icon-512.png`, slogan: brand.tagline[l], areaServed: { '@type': 'City', name: l === 'ar' ? 'القاهرة الكبرى' : 'Greater Cairo' }, ...(c.email ? { email: c.email } : {}), ...(c.phone ? { telephone: c.phone } : {}), ...(s.length ? { sameAs: s } : {}) };
}
export const crumbs = (l: Locale, trail: { name: string; path: string }[]) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ name: stopName('/', l)!, path: '/' }, ...trail].map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, item: urlOf(l, x.path) })) });
export const service = (l: Locale, path: string, name: string) => ({ '@context': 'https://schema.org', '@type': 'Service', name, serviceType: name, url: urlOf(l, path), description: answers.find((x) => x.path === path)!.a[l === 'ar' ? 0 : 1], provider: organization(l), areaServed: { '@type': 'City', name: l === 'ar' ? 'القاهرة الكبرى' : 'Greater Cairo' } });
