'use client';
import { useId, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { Lazy } from '@/components/ui/lazy-motion';
import { inputClass } from '@/components/ui/kit';
import { defaultPricing, priceShipment, type PricingRule } from '@/engines/pricing';
import { money, num, percent } from '@/lib/format';
import { useT } from '@/lib/t';
import { useGet } from '@/lib/use-get';

/** Each number the visitor sets prints one more line on the roll. The sum uses the same engine that pays people. */
export function TicketRoll() {
  const { l, t } = useT(), id = useId(), live = useGet<{ rule: PricingRule }>('/pricing'), rule = live.data?.rule ?? defaultPricing;
  const [km, setKm] = useState(12), [size, setSize] = useState<'S' | 'M' | 'L'>('S'), [days, setDays] = useState(5), [trips, setTrips] = useState(2), [share, setShare] = useState(40), [extra, setExtra] = useState(0);
  const each = priceShipment(rule, { size, km, mode: 'route', pointCount: 1, cod: 0 }).commuterPayout, rides = Math.round(days * 4.3 * trips), carried = Math.round((rides * share) / 100), gross = carried * each, cost = carried * extra * 100, net = gross - cost;
  const lines: [string, string, string][] = [
    ['each', t(`طرد ${size === 'S' ? 'صغير' : size === 'M' ? 'متوسط' : 'كبير'}، ${num(km, l)} كم`, `${size === 'S' ? 'Small' : size === 'M' ? 'Medium' : 'Large'} parcel, ${km} km`), money(each, l)], ['rides', t(`${num(days, l)} أيام × ${num(trips, l)} مشوار × ٤٫٣ أسبوع`, `${days} days × ${trips} trips × 4.3 weeks`), t(`${num(rides, l)} مشوار`, `${rides} trips`)], ['share', t(`${percent(share * 100, l)} منهم فيهم طرد`, `${share}% of them with a parcel`), t(`${num(carried, l)} طرد`, `${carried} parcels`)], ['gross', t(`${num(carried, l)} × ${money(each, l)}`, `${carried} × ${money(each, l)}`), money(gross, l)], ...(extra ? [['cost', t(`مصاريف زيادة: ${num(carried, l)} × ${num(extra, l)}`, `Extra costs: ${carried} × ${extra}`), `−${money(cost, l)}`] as [string, string, string]] : []),
  ];
  const slider = (k: string, text: string, shown: string, v: number, set: (n: number) => void, min: number, max: number, step = 1) => <div className="grid gap-1"><label htmlFor={`${id}-${k}`} className="flex items-baseline justify-between gap-4 text-lg font-semibold"><span>{text}</span><output className="font-display text-2xl font-extrabold">{shown}</output></label><input id={`${id}-${k}`} type="range" min={min} max={max} step={step} value={v} aria-valuetext={shown} onChange={(e) => set(Number(e.target.value))} className="range [--fill:var(--ink)] [--grout:#0003]" style={{ '--v': (v - min) / (max - min) } as React.CSSProperties} /></div>;
  return (
    <Lazy><div className="grid gap-10 lg:grid-cols-[1fr_minmax(22rem,28rem)] lg:gap-20">
      <form onSubmit={(e) => e.preventDefault()} className="grid content-start gap-7">
        {slider('km', t('طول مشوار الطرد', 'How far the parcel goes'), t(`${num(km, l)} كم`, `${km} km`), km, setKm, 3, 40)}
        <fieldset><legend className="mb-2 text-lg font-semibold">{t('حجمه', 'Its size')}</legend><div className="grid grid-cols-3 gap-2">{([['S', t('صغير', 'Small'), t('جيب الشنطة', 'A side pocket')], ['M', t('متوسط', 'Medium'), t('علبة جزمة', 'A shoebox')], ['L', t('كبير', 'Large'), t('شنطة كاملة', 'A full backpack')]] as const).map(([k, a, b]) => <button key={k} type="button" aria-pressed={size === k} onClick={() => setSize(k)} className="min-h-16 rounded-md border-4 border-ink px-2 py-2 aria-pressed:bg-ink aria-pressed:text-bg"><b className="block font-display text-xl">{a}</b><span className="text-sm">{b}</span></button>)}</div></fieldset>
        {slider('days', t('أيام في الأسبوع', 'Days a week'), num(days, l), days, setDays, 1, 7)}{slider('trips', t('مشاوير في اليوم', 'Trips a day'), num(trips, l), trips, setTrips, 1, 4)}{slider('share', t('المشاوير اللي هيبقى فيها طرد', 'Trips that will have a parcel'), percent(share * 100, l), share, setShare, 5, 100, 5)}
        <div className="grid gap-1.5"><label htmlFor={`${id}-x`} className="text-lg font-semibold">{t('مصاريف زيادة على كل طرد (جنيه)', 'Extra cost for each parcel (EGP)')}</label><input id={`${id}-x`} type="number" inputMode="numeric" min={0} max={100} value={extra} onChange={(e) => setExtra(Math.min(100, Math.max(0, Math.round(Number(e.target.value)) || 0)))} className={`${inputClass} max-w-40 text-ink`} /></div>
      </form>
      <div className="relative self-start"><div aria-hidden className="relative z-10 mx-[-1rem] h-16 rounded-t-2xl bg-ink"><i className="absolute inset-x-6 bottom-2 h-3 rounded-full bg-black/60" /></div>
        <div aria-live="polite" className="roll relative -mt-2 bg-[#fffdf6] px-6 pb-12 pt-8 font-semibold text-[#2b0f25]"><p className="border-b-2 border-dashed border-[#2b0f25] pb-3 text-center font-display text-2xl font-extrabold">{t('حساب المشوار', 'The sum')}</p>
          <AnimatePresence initial={false}>{lines.map(([k, a, b]) => <m.div key={k + b} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0, transition: { duration: 0 } }} transition={{ duration: 0.28 }} className="overflow-hidden"><p className="flex items-baseline justify-between gap-5 border-b-2 border-dotted border-[#2b0f25]/40 py-3"><span>{a}</span><b className="whitespace-nowrap font-display text-lg">{b}</b></p></m.div>)}</AnimatePresence>
          <p className="pt-5 text-center"><span className="block text-lg">{t('تقدير الشهر', 'Estimate for a month')}</span><b className="block font-display text-5xl font-extrabold leading-[1.35] md:text-6xl">{money(net, l)}</b><span className="block text-sm">{t('مش وعد بدخل. غيّر أي رقم وشوف الحساب بيتغيّر.', 'Not a promise of income. Change any number and watch the sum change.')}</span></p>
        </div>
      </div>
    </div></Lazy>
  );
}
