import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Plain, To } from '@/components/site/go';
import { Crumbs, pad } from '@/components/pages/base';
import { Body } from '@/components/pages/read';
import type { Locale } from '@/config/brand';
import { helpPages } from '@/content/help';
import { tFor } from '@/lib/pair';
import { pageMeta } from '@/lib/seo';

type Props = { params: Promise<{ locale: Locale; slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => helpPages.map(({ slug }) => ({ slug }));
const find = (slug: string) => helpPages.find((a) => a.slug === slug);
export async function generateMetadata({ params }: Props) { const { locale: l, slug } = await params, a = find(slug); return a ? pageMeta(l, `/help/${slug}`, a[l], { og: 'help' }) : {}; }
export default async function Page({ params }: Props) {
  const { locale: l, slug } = await params, a = find(slug), t = tFor(l); if (!a) notFound(); setRequestLocale(l);
  return (
    <div className={`${pad} grid gap-x-20 gap-y-14 pb-24 pt-6 lg:grid-cols-[1fr_20rem]`}>
      <article><Crumbs l={l} trail={[{ name: t('المساعدة', 'Help'), path: '/help' }, { name: a[l].title, path: `/help/${slug}` }]} /><h1 className="mt-6 max-w-4xl text-[clamp(2.2rem,5vw,5rem)] font-extrabold leading-[1.22]">{a[l].title}</h1><p className="mb-10 mt-4 max-w-[44rem] text-xl leading-relaxed">{a[l].description}</p><Body piece={a} l={l} /></article>
      <aside aria-label={t('إجابات قريبة', 'Nearby answers')} className="border-t-[10px] border-mango pt-5 lg:sticky lg:top-28 lg:self-start"><h2 className="font-display text-2xl font-extrabold">{t('على نفس الخط', 'On the same line')}</h2><ul className="mt-3">{helpPages.filter((x) => x.group === a.group && x !== a).map((x) => <li key={x.slug} className="border-b-2 border-grout"><To href={`/help/${x.slug}`} l={l} className="flex min-h-12 items-center py-2 text-lg underline-offset-4 hover:underline">{x[l].title}</To></li>)}</ul><p className="mt-6 text-lg">{t('لسه محتاج حد؟', 'Still need a person?')}</p><Plain href="/contact?topic=problem" l={l}>{t('كلّمنا', 'Contact us')}</Plain></aside>
    </div>
  );
}
