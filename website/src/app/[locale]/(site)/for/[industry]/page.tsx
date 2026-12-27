import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Go, Plain, To } from '@/components/site/go';
import { Crumbs, H2, NextStop, pad, Questions, Sec } from '@/components/pages/base';
import { Drive } from '@/components/pages/drive';
import { PackArt } from '@/components/pages/pack/art';
import { Pic } from '@/components/ui/pic';
import { brand, type Locale } from '@/config/brand';
import { trades } from '@/content/trades';
import { defaultPricing, priceShipment } from '@/engines/pricing';
import { defaultTrustPolicy } from '@/engines/trust';
import type { Size } from '@/engines/parcel';
import { money, num } from '@/lib/format';
import { tFor } from '@/lib/pair';
import { pageMeta } from '@/lib/seo';

type Props = { params: Promise<{ locale: Locale; industry: string }> };
const field = { mango: 'bg-mango', sky: 'bg-sky', pistachio: 'bg-pistachio', pink: 'bg-[#f0a4d3]' } as const;
export const dynamicParams = false;
export const generateStaticParams = () => trades.map((x) => ({ industry: x.slug }));
export async function generateMetadata({ params }: Props) { const { locale: l, industry } = await params, x = trades.find((y) => y.slug === industry); if (!x) notFound(); const i = l === 'ar' ? 0 : 1; return pageMeta(l, `/for/${x.slug}`, { title: x.title[i], description: x.description[i] }, { og: 'trades' }); }
const cost = (size: Size, km: number) => priceShipment(defaultPricing, { size, km, mode: 'route', pointCount: 1, cod: 0 }).companyPrice;

export default async function Page({ params }: Props) {
  const { locale: l, industry } = await params; setRequestLocale(l); const at = trades.findIndex((y) => y.slug === industry), x = trades[at]; if (!x) notFound();
  const t = tFor(l), i = l === 'ar' ? 0 : 1, next = trades[(at + 1) % trades.length]!, level = defaultTrustPolicy.find((y) => y.maxParcelValue >= x.value)!;
  const sizeName = { S: t('صغير', 'Small'), M: t('متوسط', 'Medium'), L: t('كبير', 'Large') }, room = { S: t('جيب الشنطة الجانبي', 'A side pocket'), M: t('زي علبة جزمة', 'About a shoe box'), L: t('شنطة ضهر كاملة', 'A whole backpack') };
  const kg = x.weight < 1000 ? `${num(x.weight, l)} ${t('جرام', 'g')}` : `${num(x.weight / 1000, l, 1)} ${t('كيلو', 'kg')}`;
  return (
    <>
      <Sec className={`grid ${field[x.tone]} text-on-line lg:min-h-[calc(92svh-var(--head))] lg:grid-cols-[1fr_1.2fr]`}>
        <div className="flex flex-col justify-between gap-10 px-4 pb-12 pt-6 md:px-10 xl:px-16"><Crumbs l={l} trail={[{ name: x.name[i], path: `/for/${x.slug}` }]} /><div><h1 className="text-[clamp(2.7rem,min(5.8vw,10.5svh),6.6rem)] font-extrabold leading-[1.14]">{x.h1[i]}</h1><p className="mt-5 max-w-2xl text-xl leading-relaxed">{x.lead[i]}</p><div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-3"><Go href="/sign-in?join=company" l={l} big tone="ink" className="bg-[#2b0f25]! text-white!">{t('ابعت أول طرد', 'Send your first')}</Go><Plain href="#pack" l={l} className="decoration-white">{t('شوف بيتغلّف إزاي', 'See it packed')}</Plain></div></div></div>
        <Pic img={x.img} l={l} priority sizes="(min-width: 1024px) 55vw, 100vw" className="size-full min-h-[18rem] object-cover" />
      </Sec>
      <Sec id="pack" pin={5} label={t('التغليف خطوة خطوة', 'Packing, step by step')} className="bg-surface"><Drive pin steps={6} />
        <div className={`stage ${pad} grid gap-x-16 gap-y-4 py-12 live:grid-rows-[minmax(0,1fr)_auto] live:py-4 lg:grid-cols-[1fr_1.05fr] lg:live:grid-rows-1`}>
          <div className="min-h-0 max-lg:order-first max-lg:h-[46svh] max-lg:live:h-auto lg:order-last"><PackArt slug={x.slug} wrap={x.wrap} outer={x.outer} /></div>
          <div className="flex flex-col justify-center"><h2 className="text-[clamp(1.6rem,3.2vw,3rem)] font-extrabold leading-[1.25]">{t('ست حركات والطرد جاهز', 'Six moves and it is ready')}</h2>
            <ol className="mt-6 grid gap-5 live:block live:min-h-[10.5rem] live:relative lg:live:min-h-[21rem]">{x.steps.map(([a, b], k) => <li key={a[1]} data-at={k} className="now-in grid grid-cols-[auto_1fr] gap-x-5 live:absolute live:inset-0 live:content-start live:opacity-0 live:data-now:opacity-100"><span aria-hidden className="font-display text-[clamp(3.4rem,9vw,9rem)] font-extrabold leading-none text-mango">{num(k + 1, l)}</span><div><h3 className="text-[clamp(1.7rem,4vw,3.8rem)] font-extrabold leading-[1.2]">{a[i]}</h3><p className="mt-2 max-w-xl text-lg leading-relaxed md:text-2xl">{b[i]}</p></div></li>)}</ol>
          </div>
        </div>
      </Sec>
      <Sec className={`${pad} py-16 md:py-28`}><H2 className="max-w-4xl">{t('بياخد مكان قد إيه؟ وبكام؟', 'How much room, and how much money?')}</H2>
        <div className="mt-10 overflow-x-auto" tabIndex={0} role="region" aria-label={t('جدول الأحجام والأسعار', 'Sizes and prices')}><table className="w-full min-w-[34rem] border-collapse text-start text-lg md:text-2xl"><thead><tr className="border-b-[6px] border-ink font-display">{[t('الحجم', 'Size'), t('يعني إيه', 'What it means'), t('٨ كم', '8 km'), t('٢٠ كم', '20 km')].map((h) => <th key={h} scope="col" className="py-3 pe-4 text-start font-extrabold">{h}</th>)}</tr></thead><tbody>{(['S', 'M', 'L'] as const).map((s) => <tr key={s} className={`border-b-4 border-grout ${s === x.size ? 'bg-mango text-on-line' : ''}`}><th scope="row" className="px-3 py-4 text-start font-display text-2xl font-extrabold md:text-4xl">{sizeName[s]}{s === x.size ? <span className="block font-sans text-base font-semibold">{t('حجمك في الغالب', 'Usually yours')}</span> : null}</th><td className="py-4 pe-4">{s === x.size ? x.holds[i] : room[s]}</td><td className="py-4 pe-4 font-display font-extrabold tabular-nums">{money(cost(s, 8), l)}</td><td className="py-4 pe-4 font-display font-extrabold tabular-nums">{money(cost(s, 20), l)}</td></tr>)}</tbody></table></div>
        <p className="mt-5 max-w-3xl text-lg">{t(`وزن طرد زي ده حوالي ${kg}. أقصى وزن على الشبكة ${num(8, l)} كيلو. الأسعار من سعر الإطلاق الحالي لمشوار «على سكتي» مع نقطة شريكة واحدة.`, `A parcel like this weighs about ${kg}; the most we carry is 8 kg. Prices are at our current launch rate for an on-route trip with one partner point.`)}</p><Plain href="/pricing" l={l} className="mt-3">{t('احسب مشوار تاني', 'Work out another trip')}</Plain></Sec>
      <Sec className="bg-[#2b0f25] py-16 text-white md:py-28"><div className={pad}><H2>{t('إيه اللي بيبوّظها عادةً؟', 'What usually goes wrong?')}</H2><dl className="mt-10 grid gap-x-14 gap-y-10 lg:grid-cols-3">{x.wrong.map(([a, b]) => <div key={a[1]} className="border-t-[10px] border-bad pt-5"><dt className="font-display text-3xl font-extrabold leading-snug md:text-4xl">{a[i]}</dt><dd className="mt-3 text-xl leading-relaxed">{b[i]}</dd></div>)}</dl></div></Sec>
      <Sec className="grid lg:grid-cols-2"><div className="px-4 py-16 md:px-10 md:py-24 xl:px-16"><h2 className="text-4xl font-extrabold md:text-6xl">{t('القيمة والختم', 'Value and seal')}</h2><p className="mt-6 max-w-xl text-xl leading-relaxed">{x.worth[i]}</p><p className="mt-8 flex items-end gap-5"><b className="font-display text-7xl font-extrabold leading-none text-aubergine md:text-9xl">{num(level.level, l)}</b><span className="max-w-xs text-lg">{t(`أقل مستوى ثقة يشيل طرد بـ${money(x.value, l)}.`, `The lowest trust level that may carry ${money(x.value, l)}.`)}</span></p><Plain href="/trust" l={l} className="mt-4">{t('المستويات بتشتغل إزاي', 'How levels work')}</Plain></div>
        <div className={`${field[x.tone]} px-4 py-16 text-on-line md:px-10 md:py-24 xl:px-16`}><h2 className="text-4xl font-extrabold md:text-6xl">{t('تبعت إمتى؟', 'When to send?')}</h2><p className="mt-6 max-w-xl text-xl leading-relaxed">{x.timing[i]}</p><p className="mt-6 max-w-xl text-lg">{t('ده كلام خبرة مش وعد. الميعاد الأكيد بيظهر لك وقت الطلب، بعد ما المحرّك يلاقي ناس فعلًا.', 'That is advice, not a promise. The confirmed time appears when you order, once the engine has found real people.')}</p><Plain href="/same-day" l={l} className="mt-4 decoration-white">{t('لوحة نفس اليوم', 'The same-day board')}</Plain></div></Sec>
      <Questions l={l} className="bg-surface" title={t(`أسئلة ${x.name[0]}`, `${x.name[1]}: questions`)} items={x.questions.map(([q, a]) => ({ q: q[i], a: a[i] }))} />
      <NextStop l={l} title={t(`${brand.name.ar}، ابعتها مع حد رايح.`, 'Send it with someone already going.')} href="/sign-in?join=company" action={t('اعمل شبكتك', 'Create your network')} next={`/for/${next.slug}`} tone="aubergine"><To href="/prohibited" l={l} className="underline underline-offset-4">{t('بص على الممنوعات قبل ما تقفل العلبة.', 'Check the prohibited list before you close the box.')}</To></NextStop>
    </>
  );
}
