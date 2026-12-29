import { brand } from '@/config/brand';
import { setRequestLocale } from 'next-intl/server';
import { To } from '@/components/site/go';
import { Crumbs, NextStop, pad, Sec } from '@/components/pages/base';
import { Drive } from '@/components/pages/drive';
import { day } from '@/components/pages/read';
import { Shoulder } from '@/components/pages/paper';
import { Pic, type Img } from '@/components/ui/pic';
import { articles } from '@/content/blog';
import { num } from '@/lib/format';
import { tFor } from '@/lib/pair';
import { pageMeta } from '@/lib/seo';
import type { PageProps } from '../page-props';

const picture = async (name: string) => ((await import(`@/images/${name}`)) as { default: Img }).default;
export async function generateMetadata({ params }: PageProps) { const l = (await params).locale, t = tFor(l); return pageMeta(l, '/blog', { title: t(`جرنال ${brand.name.ar}: شحن وتوصيل من غير وجع دماغ`, `The ${brand.name.en} journal: delivery, made practical`), description: t('مقالات عملية عن التوصيل في نفس اليوم، والدفع عند الاستلام، وتغليف الطرود، والمواسم، وأول طرد تشيله.', 'Practical articles on same-day delivery, cash on delivery, packing, busy seasons and carrying your first parcel.') }, { og: 'blog' }); }
export default async function Page({ params }: PageProps) {
  const l = (await params).locale, t = tFor(l); setRequestLocale(l);
  const side = { commuter: t('للي ماشي', 'For commuters'), brand: t('للبراندات', 'For brands'), carrier: t('لشركات الشحن', 'For shipping companies'), everyone: t('للكل', 'For everyone') }, [first, ...more] = articles, img = await picture(first!.img), two = await Promise.all(more.slice(0, 3).map((a) => picture(a.img)));
  return (
    <>
      <Sec className="overflow-clip bg-sky pb-[14svh] pt-5 text-on-line"><Drive /><div className={pad}><Crumbs l={l} trail={[{ name: t('الجرنال', 'Journal'), path: '/blog' }]} /></div>
        <div className="paper relative mx-3 mt-5 bg-[#f8f4ea] px-4 pb-10 pt-5 text-[#2b0f25] md:mx-10 md:px-10 xl:mx-20">
          <header className="border-b-[10px] border-[#2b0f25] pb-3"><div className="flex flex-wrap items-end justify-between gap-x-10"><h1 className="font-display text-[clamp(3.4rem,13vw,13rem)] font-extrabold leading-[1.15]">{t('الجرنال', 'The Journal')}</h1><p className="max-w-xs pb-4 text-lg font-semibold">{t('بص من فوق كتف اللي قدامك. كلام عملي، من غير حشو.', 'Read it over the next person’s shoulder. Practical, and nothing else.')}</p></div></header>
          <div className="grid gap-x-10 lg:grid-cols-[1.7fr_1fr]">
            <article className="border-[#2b0f25] py-6 lg:border-e-4 lg:pe-10"><Pic img={img} l={l} alt="" priority sizes="(min-width: 1024px) 55vw, 95vw" className="aspect-[16/9] w-full object-cover" /><p className="mt-4 font-bold">{side[first!.topic]} · {day(first!.date, l)}</p><h2 className="mt-1 font-display text-[clamp(2.2rem,5vw,5rem)] font-extrabold leading-[1.22]"><To href={`/blog/${first!.slug}`} l={l} className="underline-offset-8 hover:underline">{first![l].title}</To></h2><p className="mt-3 text-xl leading-relaxed md:columns-2 md:gap-10">{first!.answer[l]}</p></article>
            <div>{more.slice(0, 3).map((a, i) => <article key={a.slug} className="grid grid-cols-[1fr_7rem] gap-4 border-b-4 border-[#2b0f25] py-6 last:border-0"><div><p className="font-bold">{side[a.topic]}</p><h2 className="mt-1 font-display text-2xl font-extrabold leading-snug md:text-3xl md:leading-snug"><To href={`/blog/${a.slug}`} l={l} className="underline-offset-4 hover:underline">{a[l].title}</To></h2><p className="mt-2 text-base">{t(`${num(a.minutes, l)} دقايق قراية`, `${a.minutes} min read`)}</p></div><Pic img={two[i]!} l={l} alt="" sizes="7rem" className="size-28 object-cover" /></article>)}</div>
          </div>
          <div className="mt-2 grid gap-x-10 border-t-[10px] border-[#2b0f25] md:grid-cols-2 xl:grid-cols-4">{more.slice(3).map((a) => <article key={a.slug} className="border-[#2b0f25] py-6 max-xl:border-b-4"><p className="font-bold">{side[a.topic]}</p><h2 className="mt-1 font-display text-2xl font-extrabold leading-snug"><To href={`/blog/${a.slug}`} l={l} className="underline-offset-4 hover:underline">{a[l].title}</To></h2><p className="mt-3 text-lg leading-relaxed">{a[l].description}</p></article>)}</div>
        </div>
        <Shoulder />
      </Sec>
      <NextStop l={l} title={t('قريت؟ جرّب بإيدك.', 'Read enough? Try it.')} href="/earnings" action={t('احسب مشوارك', 'Work out your trip')} next="/help" tone="mango" ride="walk" />
    </>
  );
}
