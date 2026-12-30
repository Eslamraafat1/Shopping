import { here } from '@/server/site';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { To } from '@/components/site/go';
import { Crumbs, pad } from '@/components/pages/base';
import { Contents } from '@/components/pages/contents';
import { Body, day } from '@/components/pages/read';
import { ReadLine } from '@/components/pages/read-line';
import { ReadTop, type Act, type Tone } from '@/components/pages/read-top';
import type { Locale } from '@/config/brand';
import { legalPages } from '@/content/legal';
import { tFor, wordsOf } from '@/lib/pair';
import { pageMeta } from '@/lib/seo';

type Props = { params: Promise<{ locale: Locale; legal: string }> };
export const generateStaticParams = () => legalPages.map(({ slug }) => ({ legal: slug }));
const looks: Record<string, [Tone, Act]> = { privacy: ['sky', 'keep'], terms: ['mango', 'vote'], 'commuter-terms': ['pistachio', 'walk'], 'company-terms': ['aubergine', 'load'], prohibited: ['mango', 'xray'], claims: ['pistachio', 'claim'], 'delete-account': ['sky', 'leave'] }, cards = ['bg-mango', 'bg-sky', 'bg-pistachio'] as const;
const find = (slug: string) => legalPages.find((a) => a.slug === slug);
export async function generateMetadata({ params }: Props) { const { locale: l, legal } = await here(params), a = find(legal); return a ? pageMeta(l, `/${legal}`, wordsOf(l, a), { og: 'home' }) : { robots: { index: false } }; }
/** Any other single word after the language lands here too, and gets the "slept past your station" page. */
export default async function Page({ params }: Props) {
  const { locale: l, legal } = await here(params), a = find(legal), t = tFor(l); if (!a) notFound(); setRequestLocale(l); const [tone, act] = looks[legal] ?? ['mango', 'walk'];
  return (
    <>
    <ReadTop l={l} tone={tone} act={act}><Crumbs l={l} trail={[{ name: wordsOf(l, a).title, path: `/${legal}` }]} /><h1 className="mt-6 text-[clamp(2.4rem,5.4vw,5.4rem)] font-extrabold leading-[1.2]">{wordsOf(l, a).title}</h1><p className="mt-3 max-w-[44rem] text-xl leading-relaxed">{wordsOf(l, a).description}</p><p className="mt-3 font-semibold">{t('آخر تعديل:', 'Last updated:')} <time dateTime={a.updated}>{day(a.updated, l)}</time></p></ReadTop>
    <div><ReadLine of="text" />
    <div className={`${pad} grid gap-x-20 gap-y-10 pb-20 pt-16 lg:grid-cols-[19rem_1fr]`}>
      <div className="lg:sticky lg:top-28 lg:max-h-[80svh] lg:self-start lg:overflow-y-auto"><Contents of="text" /></div>
      <article id="text"><Body piece={a} l={l} /></article>
    </div></div>
    <nav aria-label={t('أوراق تانية', 'Other documents')} className="grid sm:grid-cols-2 lg:grid-cols-3"><h2 className="sr-only">{t('أوراق تانية', 'Other documents')}</h2><ul className="contents">{legalPages.filter((x) => x !== a).map((x, i) => <li key={x.slug} className={`${cards[(i + Math.floor(i / 3)) % 3]} text-on-line`}><To href={`/${x.slug}`} l={l} className="flex min-h-36 items-end px-6 py-6 font-display text-2xl font-extrabold leading-snug decoration-[5px] underline-offset-8 hover:underline md:min-h-44 md:px-10 md:text-3xl">{wordsOf(l, x).title}</To></li>)}</ul></nav>
    </>
  );
}
