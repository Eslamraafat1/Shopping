'use client';
import { brand } from '@/config/brand';
import { useId, useState, type CSSProperties } from 'react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { Lazy } from '@/components/ui/lazy-motion';
import { defaultPricing, priceShipment, type PricingRule } from '@/engines/pricing';
import { money, num } from '@/lib/format';
import { useCalm } from '@/lib/motion';
import { useT } from '@/lib/t';
import { useGet } from '@/lib/use-get';

/** A fare gate. Every choice is a ticket fed through it: the arms turn once and the new fare comes up on the glass. */
export function FareGate() {
  const { l, t } = useT(), id = useId(), still = useCalm(), live = useGet<{ rule: PricingRule }>('/pricing'), rule = live.data?.rule ?? defaultPricing;
  const [size, setSize] = useState<'S' | 'M' | 'L'>('M'), [mode, setMode] = useState<'route' | 'on_demand'>('route'), [km, setKm] = useState(12), [shop, setShop] = useState(true), [cod, setCod] = useState(0), [turns, turn] = useState(0), pass = <T,>(f: (v: T) => void) => (v: T) => { f(v); turn((n) => n + 1); };
  const p = priceShipment(rule, { size, km, mode, pointCount: shop ? 1 : 0, cod: cod * 100 }), base = rule.base[size], far = Math.round(Math.max(0, km - rule.freeKm) * rule.perKm), rush = mode === 'on_demand' ? Math.round(((base + far) * rule.modeSurchargeBp.on_demand) / 10_000) : 0, codFee = Math.round((cod * 100 * rule.codFeeBp) / 10_000);
  const slot = (on: boolean) => `min-h-14 border-[5px] border-[#2b0f25] px-3 py-1.5 text-start font-display text-lg font-extrabold transition-colors md:text-xl ${on ? 'bg-[#2b0f25] text-white' : 'bg-[#fff8ea] hover:bg-white'}`;
  const range = (k: string, text: string, shown: string, v: number, set: (n: number) => void, min: number, max: number, step: number) => <div><label htmlFor={`${id}${k}`} className="flex items-baseline justify-between gap-4 text-lg font-semibold">{text}<output className="font-display text-2xl font-extrabold">{shown}</output></label><input id={`${id}${k}`} type="range" min={min} max={max} step={step} value={v} aria-valuetext={shown} onChange={(e) => set(Number(e.target.value))} onPointerUp={() => turn((n) => n + 1)} onKeyUp={() => turn((n) => n + 1)} className="range [--fill:#2b0f25] [--grout:#0003]" style={{ '--v': (v - min) / (max - min) } as CSSProperties} /></div>;
  return (
    <Lazy><div className="grid gap-x-14 gap-y-10 text-[#2b0f25] lg:grid-cols-[1fr_1.05fr] lg:items-end">
      <form onSubmit={(e) => e.preventDefault()} className="grid gap-6">
        <fieldset><legend className="mb-2 text-lg font-semibold">{t('حجم الطرد', 'Parcel size')}</legend><div className="grid grid-cols-3 gap-2">{([['S', t('صغير', 'Small')], ['M', t('متوسط', 'Medium')], ['L', t('كبير', 'Large')]] as const).map(([k, x]) => <button key={k} type="button" aria-pressed={size === k} onClick={() => pass(setSize)(k)} className={slot(size === k)}>{x}</button>)}</div></fieldset>
        {range('km', t('المسافة', 'Distance'), t(`${num(km, l)} كم`, `${km} km`), km, setKm, 2, 45, 1)}
        <fieldset><legend className="mb-2 text-lg font-semibold">{t('مستعجل؟', 'In a hurry?')}</legend><div className="grid grid-cols-2 gap-2"><button type="button" aria-pressed={mode === 'route'} onClick={() => pass(setMode)('route')} className={slot(mode === 'route')}>{t('مع حد معدّي', 'With someone passing')}</button><button type="button" aria-pressed={mode === 'on_demand'} onClick={() => pass(setMode)('on_demand')} className={slot(mode === 'on_demand')}>{t('عند الطلب', 'On demand')}</button></div></fieldset>
        <fieldset><legend className="mb-2 text-lg font-semibold">{t('التسليم فين؟', 'Hand-over where?')}</legend><div className="grid grid-cols-2 gap-2"><button type="button" aria-pressed={!shop} onClick={() => pass(setShop)(false)} className={slot(!shop)}>{t('نقطة لقاء', 'Meeting point')}</button><button type="button" aria-pressed={shop} onClick={() => pass(setShop)(true)} className={slot(shop)}>{t('محل شريك', 'Partner shop')}</button></div></fieldset>
        {range('cod', t('تحصيل كاش من العميل', 'Cash to collect'), cod ? money(cod * 100, l) : t('مفيش', 'None'), cod, setCod, 0, 5000, 100)}
      </form>
      <div className="gate relative mx-auto w-full max-w-xl" aria-live="polite">
        <div className="relative z-10 rounded-t-[3rem] border-[9px] border-[#2b0f25] bg-[#6a1b52] p-4 md:p-6">
          <div className="overflow-hidden rounded-xl border-[7px] border-[#2b0f25] bg-[#23303a] px-4 pb-4 pt-3 text-center text-[#ffb945]"><p className="text-lg text-white">{t('تدفع', 'You pay')}</p><div className="relative h-[1.5em] font-display text-[clamp(2.7rem,9vw,5.6rem)] font-extrabold leading-[1.5]"><AnimatePresence initial={false} mode="popLayout"><m.p key={p.companyPrice} initial={still ? false : { y: '-100%' }} animate={{ y: 0 }} exit={still ? { opacity: 0 } : { y: '100%' }} transition={{ duration: 0.32, ease: [0.3, 1.2, 0.5, 1] }} className="absolute inset-x-0">{money(p.companyPrice, l)}</m.p></AnimatePresence></div></div>
          <dl className="mt-4 grid gap-1.5 text-lg text-white">{([[t('الحجم', 'Size'), base], [t(`فوق ${num(rule.freeKm, l)} كم`, `Past ${rule.freeKm} km`), far], [t('عند الطلب', 'On demand'), rush], [t('رسم التحصيل', 'Cash handling'), codFee]] as [string, number][]).filter(([, v], i) => !i || v).map(([a, v]) => <div key={a} className="flex justify-between gap-4 border-b-2 border-dotted border-white/40 pb-1"><dt>{a}</dt><dd className="font-display font-bold tabular-nums">{money(v, l)}</dd></div>)}</dl>
        </div>
        <div aria-hidden className="relative h-56 md:h-64"><div className="absolute inset-y-0 start-0 w-[38%] border-[9px] border-t-0 border-[#2b0f25] bg-[#e6e1d6]"><i className="absolute inset-x-3 top-7 h-5 rounded-full bg-[#2b0f25]" /><AnimatePresence>{turns && !still ? <m.i key={turns} initial={{ y: -46, opacity: 1 }} animate={{ y: 24, opacity: 0 }} transition={{ duration: 0.42 }} className="absolute inset-x-7 top-4 h-12 border-4 border-[#2b0f25] bg-[#ffa91f]" /> : null}</AnimatePresence></div>
          <m.svg viewBox="-150 -150 300 300" animate={{ rotate: still ? 0 : turns * (l === 'ar' ? 120 : -120) }} transition={{ type: 'spring', stiffness: 130, damping: 14 }} className="absolute start-[16%] top-0 h-64 md:h-72" style={{ aspectRatio: '1' }}>{[90, 210, 330].map((a) => <path key={a} d="M0 0H128" transform={`rotate(${a})`} stroke="#2b0f25" strokeWidth="34" strokeLinecap="round" />)}{[90, 210, 330].map((a) => <path key={`${a}i`} d="M0 0H128" transform={`rotate(${a})`} stroke="#dfe5e6" strokeWidth="17" strokeLinecap="round" />)}<circle r="34" fill="#ffa91f" stroke="#2b0f25" strokeWidth="13" /></m.svg></div>
        <p className="border-t-[9px] border-[#2b0f25] pt-4 text-lg font-semibold">{t(`منهم ${money(p.commuterPayout, l)} للي شال${shop ? `، و${money(p.pointFee, l)} للمحل` : ''}، و${money(p.platformFee, l)} ل${brand.name.ar}.`, `Of that, ${money(p.commuterPayout, l)} goes to the carrier${shop ? `, ${money(p.pointFee, l)} to the shop` : ''} and ${money(p.platformFee, l)} to ${brand.name.en}.`)}</p>
      </div>
    </div></Lazy>
  );
}
interface Plan { slug: string; nameAr: string; nameEn: string; audience: string; monthlyPrice: number; discountBp: number; features: string[] }
const initial: Plan[] = [{ slug: 'start', nameAr: 'البداية', nameEn: 'Start', audience: 'brand', monthlyPrice: 0, discountBp: 0, features: ['open_network', 'tracking', 'cod'] }, { slug: 'network', nameAr: 'الشبكة', nameEn: 'Network', audience: 'brand', monthlyPrice: 49_900, discountBp: 1000, features: ['open_network', 'private_network', 'tracking', 'branded_tracking', 'cod', 'api'] }, { slug: 'capacity', nameAr: 'السعة', nameEn: 'Capacity', audience: 'carrier', monthlyPrice: 149_900, discountBp: 1000, features: ['overflow', 'white_label', 'forecast', 'api'] }];
/** Plans as they stand in the admin portal right now; the launch plans are in the HTML from the start. */
export function Plans() {
  const { l, t } = useT(), plans = useGet<{ plans: Plan[] }>('/pricing').data?.plans ?? initial, name: Record<string, string> = { open_network: t('الشبكة المفتوحة', 'The open network'), private_network: t('شبكتك الخاصة', 'Your private network'), tracking: t('صفحة تتبّع', 'A tracking page'), branded_tracking: t('التتبّع باسمك ولونك', 'Tracking in your name and colour'), cod: t('تحصيل كاش وكشف حساب', 'Cash on delivery and statements'), api: t('API وويب هوك', 'API and webhooks'), overflow: t('تحويل تلقائي وقت الزحمة', 'Automatic overflow'), white_label: t('كل حاجة باسم شركتك', 'Everything under your name'), forecast: t('توقّع السعة بالمنطقة واليوم', 'Capacity by area and day') }, tone = ['bg-white', 'bg-mango', 'bg-pistachio'];
  return (
    <div className="grid gap-y-10 lg:grid-cols-3">{plans.map((p, i) => <article key={p.slug} className={`${tone[i % 3]} flex flex-col border-[8px] border-[#2b0f25] p-6 text-[#2b0f25] md:p-8 ${i ? 'lg:border-s-0' : ''}`}><p className="text-lg font-semibold">{p.audience === 'carrier' ? t('لشركات الشحن', 'For shipping companies') : t('للبراندات', 'For brands')}</p><h3 className="text-5xl font-extrabold leading-snug md:text-6xl">{l === 'ar' ? p.nameAr : p.nameEn}</h3><p className="mt-2 font-display text-3xl font-bold">{p.monthlyPrice ? <>{money(p.monthlyPrice, l)}<span className="font-sans text-lg font-normal"> {t('في الشهر', 'a month')}</span></> : t('ببلاش، وتدفع بالشحنة', 'Free, pay per shipment')}</p>{p.discountBp ? <p className="mt-1 text-lg">{t(`خصم ${num(p.discountBp / 100, l)}٪ على كل شحنة، لحد قيمة عمولتنا.`, `${p.discountBp / 100}% off each shipment, up to the size of our fee.`)}</p> : null}<ul className="mt-6 grid gap-2 border-t-[5px] border-[#2b0f25] pt-4 text-lg">{p.features.map((f) => <li key={f}>{name[f] ?? f}</li>)}</ul></article>)}</div>
  );
}
