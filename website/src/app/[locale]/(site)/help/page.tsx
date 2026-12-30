import { here } from '@/server/site';
import { setRequestLocale } from 'next-intl/server';
import { Crumbs, NextStop, pad, Sec } from '@/components/pages/base';
import { Window } from '@/components/pages/window';
import { HelpSearch } from '@/components/pages/window/search';
import { To } from '@/components/site/go';
import { helpPages } from '@/content/help';
import { tFor, wordsOf } from '@/lib/pair';
import { pageMeta } from '@/lib/seo';
import type { PageProps } from '../page-props';

export async function generateMetadata({ params }: PageProps) { const l = (await here(params)).locale, t = tFor(l); return pageMeta(l, '/help', { title: t('المساعدة: إجابات سريعة', 'Help: quick answers'), description: t('إجابات عن التوثيق والعروض والفلوس والأختام والتتبّع والحساب. دوّر بكلامك العادي.', 'Answers on verification, offers, money, seals, tracking and your account. Search in your own words.') }, { og: 'help' }); }
export default async function Page({ params }: PageProps) {
  const l = (await here(params)).locale, t = tFor(l); setRequestLocale(l);
  return (
    <>
      <Sec className="bg-pistachio text-on-line"><Window l={l}><Crumbs l={l} trail={[{ name: t('المساعدة', 'Help'), path: '/help' }]} /><h1 className="mt-5 text-[clamp(2.8rem,min(6vw,12svh),6.6rem)] font-extrabold leading-[1.16]">{t('اسأل. الشباك مفتوح.', 'Ask. The window is open.')}</h1><p className="mt-5 text-xl leading-relaxed">{t('دوّر تحت بكلامك العادي. أو ابدأ من اللي ناس كتير بتحتاجه في ساعتها:', 'Search below in your own words. Or start with what people need in the moment:')}</p><ul className="mt-5 grid gap-1 font-display text-2xl font-bold">{(['seal-does-not-match', 'recipient-absent', 'report-a-problem'] as const).map((s) => { const h = helpPages.find((x) => x.slug === s)!; return <li key={s}><To href={`/help/${s}`} l={l} className="inline-flex min-h-12 items-center underline decoration-[4px] underline-offset-8">{wordsOf(l, h).title}</To></li>; })}</ul></Window></Sec>
      <Sec className={`${pad} py-8 md:py-12`}><HelpSearch rows={helpPages.map((h) => ({ slug: h.slug, group: h.group, words: h.words, title: wordsOf(l, h).title, description: wordsOf(l, h).description }))} groups={[{ id: 'commuter', name: t('شايل طرد', 'Carrying a parcel') }, { id: 'company', name: t('ببعت طرود', 'Sending parcels') }, { id: 'recipient', name: t('مستني طرد', 'Waiting for a parcel') }, { id: 'account', name: t('حسابي', 'My account') }]} /></Sec>
      <NextStop l={l} title={t('مالقيتش إجابتك؟ اكتبلنا.', 'No answer here? Write to us.')} href="/contact" action={t('كلّمنا', 'Contact us')} next="/trust" tone="sky" ride="hands" />
    </>
  );
}
