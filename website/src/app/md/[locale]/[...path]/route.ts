import type { Locale } from '@/config/brand';
import { markdownOf, markdownPaths } from '@/lib/markdown';

export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => markdownPaths().flatMap((p) => ['ar', 'en'].map((locale) => ({ locale, path: p.slice(1).split('/') })));
/** The same words as the page, with nothing around them. Reached as `/ar/pricing.md`. */
export async function GET(_: Request, { params }: { params: Promise<{ locale: string; path: string[] }> }) {
  const { locale, path } = await params, text = await markdownOf(`/${path.join('/')}`, locale as Locale);
  return text === null ? new Response('Not found', { status: 404 }) : new Response(text, { headers: { 'content-type': 'text/markdown; charset=utf-8', 'x-robots-tag': 'noindex' } });
}
