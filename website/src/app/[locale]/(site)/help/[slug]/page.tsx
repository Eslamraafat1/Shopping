import { here } from '@/server/site';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { To } from '@/components/site/go';
import { Crumbs, NextStop, pad } from '@/components/pages/base';
import { Body } from '@/components/pages/read';
import { ReadLine } from '@/components/pages/read-line';
import { ReadTop, type Act, type Tone } from '@/components/pages/read-top';
import type { Locale } from '@/config/brand';
import { helpPages } from '@/content/help';
import { tFor, wordsOf } from '@/lib/pair';
import { pageMeta } from '@/lib/seo';

type Props = { params: Promise<{ locale: Locale; slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => helpPages.map(({ slug }) => ({ slug }));
const looks: Record<string, [Tone, Act]> = { commuter: ['mango', 'ride'], company: ['sky', 'load'], recipient: ['pistachio', 'claim'], account: ['aubergine', 'vote'] }, own: Record<string, [Tone, Act]> = { 'add-or-pause-a-trip': ['mango', 'walk'], 'recipient-absent': ['mango', 'walk'], 'delete-my-account': ['aubergine', 'leave'] };
const find = (slug: string) => helpPages.find((a) => a.slug === slug);
export async function generateMetadata({ params }: Props) { const { locale: l, slug } = await here(params), a = find(slug); return a ? pageMeta(l, `/help/${slug}`, wordsOf(l, a), { og: 'help' }) : {}; }
export default async function Page({ params }: Props) {
  const { locale: l, slug } = await here(params), a = find(slug), t = tFor(l); if (!a) notFound(); setRequestLocale(l); const [tone, act] = own[slug] ?? looks[a.group]!;
  return (
    <>
    <ReadTop l={l} tone={tone} act={act} n={helpPages.indexOf(a)}><Crumbs l={l} trail={[{ name: t('المساعدة', 'Help'), path: '/help' }, { name: wordsOf(l, a).title, path: `/help/${slug}` }]} /><h1 className="mt-6 max-w-4xl text-[clamp(2.2rem,5vw,5rem)] font-extrabold leading-[1.22]">{wordsOf(l, a).title}</h1><p className="mt-4 max-w-[44rem] text-xl leading-relaxed">{wordsOf(l, a).description}</p></ReadTop>
    <div><ReadLine of="text" />
    <div className={`${pad} grid gap-x-20 gap-y-14 pb-24 pt-16 lg:grid-cols-[1fr_20rem]`}>
      <article id="text"><Body piece={a} l={l} /></article>
      <aside aria-label={t('إجابات قريبة', 'Nearby answers')} className="border-t-[10px] border-mango pt-5 lg:sticky lg:top-28 lg:self-start"><h2 className="font-display text-2xl font-extrabold">{t('على نفس الخط', 'On the same line')}</h2><ul className="mt-3">{helpPages.filter((x) => x.group === a.group && x !== a).map((x) => <li key={x.slug} className="border-b-2 border-grout"><To href={`/help/${x.slug}`} l={l} className="flex min-h-12 items-center py-2 text-lg underline-offset-4 hover:underline">{wordsOf(l, x).title}</To></li>)}</ul></aside>
    </div></div>
    <NextStop l={l} title={t('لسه محتاج حد؟', 'Still need a person?')} href="/contact?topic=problem" action={t('كلّمنا', 'Contact us')} next="/help" tone="aubergine" ride="hands" />
    </>
  );
}
