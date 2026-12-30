import type { CSSProperties } from 'react';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { To } from '@/components/site/go';
import { Crumbs, Ld, NextStop, pad } from '@/components/pages/base';
import { Contents } from '@/components/pages/contents';
import { Body, day } from '@/components/pages/read';
import { ReadLine } from '@/components/pages/read-line';
import { Pic, type Img } from '@/components/ui/pic';
import { brand, type Locale } from '@/config/brand';
import { articles } from '@/content/blog';
import { num } from '@/lib/format';
import { tFor } from '@/lib/pair';
import { orgId, pageMeta, siteUrl, urlOf } from '@/lib/seo';

type Props = { params: Promise<{ locale: Locale; slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => articles.map(({ slug }) => ({ slug }));
const find = (slug: string) => articles.find((a) => a.slug === slug);
export async function generateMetadata({ params }: Props) { const { locale: l, slug } = await params, a = find(slug); return a ? pageMeta(l, `/blog/${slug}`, a[l], { og: `blog-${slug}`, article: { date: a.date } }) : {}; }
const doors = { commuter: ['/commuters', 'ضيف مشوارك', 'Add your trip', '/sign-in?join=commuter'], brand: ['/brands', 'ابعت أول أوردر', 'Send a first order', '/sign-in?join=company'], carrier: ['/shipping-companies', 'كلّمنا عن الزيادة', 'Talk to us about overflow', '/contact?topic=carrier'], everyone: ['/trust', 'شوف قواعد الأمان', 'See the safety rules', '/trust'] } as const;
const paint = { commuter: '#ffa91f', brand: '#1fa9d6', carrier: '#a4cf3f', everyone: '#f0a4d3' } as const;
export default async function Page({ params }: Props) {
  const { locale: l, slug } = await params, a = find(slug), t = tFor(l); if (!a) notFound(); setRequestLocale(l);
  const img = ((await import(`@/images/${a.img}`)) as { default: Img }).default, i = articles.indexOf(a), others = [...articles.filter((x) => x !== a && x.topic === a.topic), ...articles.slice(i + 1), ...articles.slice(0, i)].filter((x, k, all) => all.indexOf(x) === k).slice(0, 3), door = doors[a.topic];
  return (
    <>
      <article>
        <header className={`${pad} pb-8 pt-6`}><Crumbs l={l} trail={[{ name: t('الجرنال', 'Journal'), path: '/blog' }, { name: a[l].title, path: `/blog/${slug}` }]} /><h1 className="mt-6 max-w-[80rem] text-[clamp(2.4rem,min(6vw,11svh),6.8rem)] font-extrabold leading-[1.2]">{a[l].title}</h1><p className="mt-5 text-lg font-semibold">{t(`فريق ${brand.name.ar}`, `The ${brand.name.en} team`)} · <time dateTime={a.date}>{day(a.date, l)}</time> · {t(`${num(a.minutes, l)} دقايق`, `${a.minutes} minutes`)}</p></header>
        <div dir="ltr" className="relative overflow-hidden"><Pic img={img} l={l} priority sizes="100vw" className="h-[46svh] w-full object-cover md:h-[62svh]" />{[-1, 1].map((s) => <i key={s} aria-hidden className={`journal-door absolute inset-y-0 w-1/2 border-[#2b0f25] ${s < 0 ? 'left-0 border-r-[5px]' : 'right-0 border-l-[5px]'}`} style={{ '--side': s, background: paint[a.topic] } as CSSProperties}><i className="absolute inset-x-[16%] bottom-[34%] top-[12%] rounded-[2.5rem] border-[10px] border-[#2b0f25] bg-[#2b1026]" /></i>)}</div>
        <p className="bg-mango px-4 py-10 font-display text-[clamp(1.5rem,2.7vw,2.7rem)] font-bold leading-[1.55] text-on-line md:px-10 md:py-14 xl:px-16"><span className="block max-w-[74rem]">{a.answer[l]}</span></p>
        <div><ReadLine of="text" /><div className={`${pad} grid gap-x-20 gap-y-10 py-14 md:py-20 lg:grid-cols-[19rem_1fr]`}><div className="lg:sticky lg:top-28 lg:max-h-[80svh] lg:self-start lg:overflow-y-auto"><Contents of="text" /></div><div id="text"><Body piece={a} l={l} /></div></div></div>
        <Ld data={{ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: a[l].title, description: a[l].description, datePublished: a.date, dateModified: a.date, inLanguage: l, image: `${siteUrl()}/og/blog-${slug}-${l}.jpg`, mainEntityOfPage: urlOf(l, `/blog/${slug}`), author: { '@type': 'Organization', '@id': orgId(), name: brand.name[l] }, publisher: { '@id': orgId() } }} />
      </article>
      <nav aria-label={t('اقرا كمان', 'Read next')} className="border-t-4 border-grout bg-surface"><h2 className={`${pad} pt-12 text-3xl font-extrabold md:text-5xl`}>{t('اقلب الصفحة', 'Turn the page')}</h2><ul className={`${pad} grid gap-x-10 py-8 md:grid-cols-3`}>{others.map((x) => <li key={x.slug} className="border-t-[6px] border-ink py-5"><To href={`/blog/${x.slug}`} l={l} className="font-display text-2xl font-bold leading-snug underline-offset-4 hover:underline">{x[l].title}</To><p className="mt-2 text-lg">{x[l].description}</p></li>)}</ul></nav>
      <NextStop l={l} title={t('من الكلام للسكة.', 'From reading to riding.')} href={door[3]} action={t(door[1], door[2])} next={door[0]} tone="sky" ride="walk" />
    </>
  );
}
