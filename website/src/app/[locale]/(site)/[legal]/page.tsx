import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { To } from '@/components/site/go';
import { Crumbs, pad } from '@/components/pages/base';
import { Contents } from '@/components/pages/contents';
import { Body, day } from '@/components/pages/read';
import type { Locale } from '@/config/brand';
import { legalPages } from '@/content/legal';
import { tFor } from '@/lib/pair';
import { pageMeta } from '@/lib/seo';

type Props = { params: Promise<{ locale: Locale; legal: string }> };
export const generateStaticParams = () => legalPages.map(({ slug }) => ({ legal: slug }));
const find = (slug: string) => legalPages.find((a) => a.slug === slug);
export async function generateMetadata({ params }: Props) { const { locale: l, legal } = await params, a = find(legal); return a ? pageMeta(l, `/${legal}`, a[l], { og: 'home' }) : { robots: { index: false } }; }
/** Any other single word after the language lands here too, and gets the "slept past your station" page. */
export default async function Page({ params }: Props) {
  const { locale: l, legal } = await params, a = find(legal), t = tFor(l); if (!a) notFound(); setRequestLocale(l);
  return (
    <div className={`${pad} grid gap-x-20 gap-y-10 pb-24 pt-6 lg:grid-cols-[19rem_1fr]`}>
      <div className="lg:col-span-2"><Crumbs l={l} trail={[{ name: a[l].title, path: `/${legal}` }]} /><h1 className="mt-6 text-[clamp(2.4rem,5.4vw,5.4rem)] font-extrabold leading-[1.2]">{a[l].title}</h1><p className="mt-3 max-w-[44rem] text-xl leading-relaxed">{a[l].description}</p><p className="mt-3 font-semibold">{t('آخر تعديل:', 'Last updated:')} <time dateTime={a.updated}>{day(a.updated, l)}</time></p></div>
      <div className="lg:sticky lg:top-28 lg:max-h-[80svh] lg:self-start lg:overflow-y-auto"><Contents of="text" /></div>
      <article id="text"><Body piece={a} l={l} /><nav aria-label={t('أوراق تانية', 'Other documents')} className="mt-16 max-w-[44rem] border-t-[8px] border-ink pt-5"><ul className="flex flex-wrap gap-x-8">{legalPages.filter((x) => x !== a).map((x) => <li key={x.slug}><To href={`/${x.slug}`} l={l} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{x[l].title}</To></li>)}</ul></nav></article>
    </div>
  );
}
