import { here } from '@/server/site';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { setRequestLocale } from 'next-intl/server';
import { cache } from 'react';
import { Go, Plain } from '@/components/site/go';
import { Crumbs, H2, Ld, NextStop, pad, Sec } from '@/components/pages/base';
import { Drive } from '@/components/pages/drive';
import { Pic, type Img } from '@/components/ui/pic';
import type { Locale } from '@/config/brand';
import { distanceMeters } from '@/engines/geo';
import { defaultPricing, priceShipment } from '@/engines/pricing';
import bus from '@/images/line-bus';
import metro from '@/images/line-metro';
import micro from '@/images/line-microbus';
import train from '@/images/line-train';
import { clock, money, num } from '@/lib/format';
import { tFor, toPlace } from '@/lib/pair';
import { pageMeta, urlOf } from '@/lib/seo';
import { modeName, publicLines } from '@/server/network-read';

type Props = { params: Promise<{ locale: Locale; slug: string }> };
const read = cache(async (slug: string) => { await connection(); const all = await publicLines(); return { line: all.find((x) => x.slug === slug), others: all.filter((x) => x.slug !== slug) }; });
const pictures: Record<string, Img> = { metro, bus, microbus: micro, train }, paint = { aubergine: '#6a1b52', mango: '#ffa91f', sky: '#1fa9d6', pistachio: '#a4cf3f' } as const, fill = { aubergine: 'bg-[#6a1b52] text-white', mango: 'bg-mango text-on-line', sky: 'bg-sky text-on-line', pistachio: 'bg-pistachio text-on-line' } as const;
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: l, slug } = await here(params), t = tFor(l), { line } = await read(slug); if (!line) return {}; const name = l === 'ar' ? line.nameAr : line.nameEn, ends = [line.stops[0]?.[l], line.stops.at(-1)?.[l]];
  return pageMeta(l, `/lines/${slug}`, { title: t(`توصيل من ${ends[0]} ${toPlace(ends[1] ?? '')}: المحطات والسعر`, `Delivery from ${ends[0]} to ${ends[1]}: stops and price`), description: t(`خط ${name} بالـ${modeName(line.mode, l)}: ${num(line.stops.length, l)} محطات، ${num(line.stops.at(-1)?.minute ?? 0, l)} دقيقة ركوب، وسعر الطرد الصغير والمتوسط.`, `The ${name} line by ${modeName(line.mode, l).toLowerCase()}: ${line.stops.length} stops, ${line.stops.at(-1)?.minute ?? 0} minutes riding, and prices for small and medium parcels.`) }, { og: 'lines', index: line.published && !!line.content?.[l] });
}
export default async function Page({ params }: Props) {
  const { locale: l, slug } = await here(params), t = tFor(l); setRequestLocale(l); const { line, others } = await read(slug); if (!line || line.stops.length < 2) notFound();
  const name = l === 'ar' ? line.nameAr : line.nameEn, stops = line.stops, first = stops[0]!, last = stops.at(-1)!, text = (line.published ? line.content?.[l] ?? '' : '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean), intro = text[0];
  const km = (a: typeof first, b: typeof first) => (distanceMeters(a, b) * 1.3) / 1000, cost = (a: typeof first, b: typeof first, size: 'S' | 'M' | 'L') => priceShipment(defaultPricing, { size, km: km(a, b), mode: 'route', pointCount: 0, cod: 0 }).companyPrice, pairs = stops.flatMap((a, i) => stops.slice(i + 1).map((b) => [a, b] as const));
  return (
    <>
      <Sec className={`grid ${fill[line.color]} lg:min-h-[calc(80svh-var(--head))] lg:grid-cols-[1.25fr_1fr]`}><div className="flex flex-col justify-between gap-10 px-4 pb-12 pt-6 md:px-10 xl:px-16"><Crumbs l={l} trail={[{ name: t('الخطوط', 'Lines'), path: '/lines' }, { name, path: `/lines/${slug}` }]} /><div><h1 className="text-[clamp(2.8rem,min(7.4vw,13svh),8.4rem)] font-extrabold leading-[1.13]">{t(`من ${first.ar} ${toPlace(last.ar)}`, `${first.en} to ${last.en}`)}</h1><p className="mt-4 font-display text-2xl font-bold md:text-4xl md:leading-normal">{t(`${modeName(line.mode, l)}، ${num(stops.length, l)} محطات، حوالي ${num(last.minute, l)} دقيقة`, `${modeName(line.mode, l)}, ${stops.length} stops, about ${last.minute} minutes`)}</p>{intro ? <p className="mt-6 max-w-2xl text-xl leading-relaxed">{intro}</p> : null}</div></div><Pic img={pictures[line.mode] ?? metro} l={l} priority sizes="(min-width: 1024px) 45vw, 100vw" className="size-full object-cover" /></Sec>
      <Sec className="overflow-hidden bg-surface py-16 md:py-28"><Drive />
        <div className={`${pad} relative`}><h2 className="text-4xl font-extrabold md:text-6xl">{t('محطة محطة', 'Stop by stop')}</h2>
          <ol className="grow-line relative mt-12 grid gap-16 md:gap-28" style={{ '--c': paint[line.color] } as React.CSSProperties}>{stops.map((s, i) => { const shop = s.shops[0]; return <li key={s.pointId} className="relative grid gap-x-10 ps-20 md:grid-cols-[11rem_1fr] md:ps-36"><span aria-hidden className="grow-stop" /><p className="font-display text-4xl font-extrabold leading-none text-ink-muted md:pt-3 md:text-5xl">{i ? <>+{num(s.minute, l)}<small className="block pt-2 text-lg">{t('دقيقة', 'min')}</small></> : <span className="text-2xl md:text-3xl">{t('البداية', 'Start')}</span>}</p><div><h3 className="font-display text-[clamp(2.4rem,6vw,6rem)] font-extrabold leading-[1.25]">{s[l]}</h3>{text[i + 1] ? <p className="mt-2 max-w-2xl text-xl leading-relaxed">{text[i + 1]}</p> : null}<p className="mt-4 font-semibold">{t(`نقطة لقاء عامة، من ${clock(s.opens, l)} لـ${clock(s.closes, l)}`, `Public meeting point, ${clock(s.opens, l)} to ${clock(s.closes, l)}`)}{shop ? t('، ومحل شريك يحتفظ بالطرد', ', and a partner shop that can hold a parcel') : ''}</p></div></li>; })}</ol>
        </div></Sec>
      <Sec className={`${pad} py-16 md:py-28`}><H2 className="max-w-4xl">{t('بكام بين كل محطتين؟', 'What does each pair cost?')}</H2><div className="mt-8 overflow-x-auto" tabIndex={0} role="region" aria-label={t('جدول الأسعار بين المحطات', 'Prices between stops')}><table className="w-full min-w-[36rem] border-collapse text-start text-lg md:text-xl"><thead><tr className="border-b-[6px] border-ink font-display text-xl">{[t('من', 'From'), t('إلى', 'To'), t('ركوب', 'Riding'), t('صغير', 'Small'), t('متوسط', 'Medium'), t('كبير', 'Large')].map((h) => <th key={h} scope="col" className="py-3 pe-4 text-start">{h}</th>)}</tr></thead><tbody>{pairs.map(([a, b]) => <tr key={a.pointId + b.pointId} className="border-b-2 border-grout"><td className="py-3 pe-4 font-semibold">{a[l]}</td><td className="py-3 pe-4 font-semibold">{b[l]}</td><td className="py-3 pe-4 tabular-nums">{t(`${num(b.minute - a.minute, l)} د`, `${b.minute - a.minute} min`)}</td>{(['S', 'M', 'L'] as const).map((s) => <td key={s} className="py-3 pe-4 font-display font-bold tabular-nums">{money(cost(a, b, s), l)}</td>)}</tr>)}</tbody></table></div><p className="mt-4 max-w-3xl">{t('سعر مشوار «على سكتي» من نقطة لنقطة بسعر الإطلاق. الاستلام من محل شريك بيزوّد أجرته. ووقت الركوب مش وقت التوصيل: الميعاد بيظهر لما نلاقي راكب.', 'On-route price from point to point at launch rates. Using a partner shop adds its fee. Riding time is not delivery time: that appears once we find a rider.')}</p></Sec>
      <Sec className="bg-[#2b0f25] py-16 text-white md:py-24"><div className={`${pad} grid gap-10 md:grid-cols-2`}><div><h2 className="text-4xl font-extrabold md:text-6xl">{t('بتركبه كل يوم؟', 'Do you ride it daily?')}</h2><p className="my-5 text-xl">{t(`أجرة الطرد الصغير من أول الخط لآخره ${money(priceShipment(defaultPricing, { size: 'S', km: km(first, last), mode: 'route', pointCount: 0, cod: 0 }).commuterPayout, l)}. تقدير بسعر الإطلاق، مش وعد بعدد طرود.`, `A small parcel end to end pays ${money(priceShipment(defaultPricing, { size: 'S', km: km(first, last), mode: 'route', pointCount: 0, cod: 0 }).commuterPayout, l)}. An estimate at launch rates, not a promise of how many you will get.`)}</p><Go href="/sign-in?join=commuter" l={l} big tone="mango" className="text-[#2b0f25]!">{t('ضيف مشوارك', 'Add your trip')}</Go></div><div><h2 className="text-4xl font-extrabold md:text-6xl">{t('بتبعت عليه؟', 'Sending on it?')}</h2><p className="my-5 text-xl">{t('شوف لو متاح النهارده وآخر ميعاد للتسليم لينا، من لوحة المواعيد.', 'See whether it is open today and the cut-off on the departures board.')}</p><Go href="/same-day" l={l} big tone="sky" className="text-[#2b0f25]!">{t('افتح اللوحة', 'Open the board')}</Go></div></div></Sec>
      <Sec className={`${pad} py-16 md:py-24`}><h2 className="text-4xl font-extrabold md:text-6xl">{t('خطوط تانية', 'Other lines')}</h2><ul className="mt-8 grid gap-3">{others.map((x) => <li key={x.id}><Plain href={`/lines/${x.slug}`} l={l} className="text-2xl md:text-4xl md:leading-loose">{l === 'ar' ? x.nameAr : x.nameEn}</Plain></li>)}</ul></Sec>
      <Ld data={{ '@context': 'https://schema.org', '@type': 'Service', name, url: urlOf(l, `/lines/${slug}`), serviceType: t('توصيل طرود صغيرة', 'Small parcel delivery'), areaServed: stops.map((s) => ({ '@type': 'Place', name: s[l] })) }} />
      <NextStop l={l} title={t('المحطة الجاية نقطة لقاء.', 'Next, the meeting points.')} href="/points" action={t('شوف النقط على الخريطة', 'See points on the map')} next="/lines" tone={line.color === 'mango' ? 'sky' : 'mango'} ride={line.mode === 'metro' || line.mode === 'train' ? 'metro' : 'bus'} />
    </>
  );
}
