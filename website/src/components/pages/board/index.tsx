'use client';
import { useState } from 'react';
import type { Locale } from '@/config/brand';
import { day, num, time } from '@/lib/format';
import { tFor } from '@/lib/pair';
import { useGet } from '@/lib/use-get';

type Name = { ar: string; en: string };
interface Row { fromPointId: string; toPointId: string; from: Name; to: Name; cutOff: string; arrivesBy: string }
/** A split-flap cell: Arabic letters join, so whole words turn, never single letters. */
const Flap = ({ children, i, className = '' }: { children: string; i: number; className?: string }) => <span className={`flap ${className}`} style={{ '--i': i } as React.CSSProperties}><span key={children}>{children}</span></span>;
/** The departures the matching engine can really promise at this minute. */
export function Board({ l }: { l: Locale }) {
  const t = tFor(l), { data, error, again } = useGet<{ asOf: string; items: Row[]; next: { day: string; items: Row[] } | null }>('/same-day', 60_000), [from, pick] = useState('');
  const all = data?.items.length ? data.items : data?.next?.items ?? [], later = data && !data.items.length && data.next, places = [...new Map(all.map((r) => [r.from.en, r.from])).values()], rows = all.filter((r) => !from || r.from.en === from).slice(0, 10), chip = (on: boolean) => `min-h-11 rounded-full border-2 px-5 font-display text-lg font-bold ${on ? 'border-[#ffa91f] bg-[#ffa91f] text-[#2b0f25]' : 'border-white/50 text-white'}`;
  return (
    <div className="board mx-auto max-w-[92rem] bg-[#17141b] p-3 text-[#fff8ea] md:p-8" data-ready={data ? '' : undefined}>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4"><p className="font-display text-xl font-extrabold md:text-3xl">{later ? t(`النهارده الناس قليلة على الخط. مواعيد ${day(later.day, l)}:`, `Too few riders today. Opening ${day(later.day, l)}:`) : data ? t(`محسوبة الساعة ${time(data.asOf, l)}`, `Worked out at ${time(data.asOf, l)}`) : t('بنحسب المشاوير…', 'Working out the trips…')}</p>{places.length > 1 ? <div role="group" aria-label={t('طالع من', 'Leaving from')} className="flex flex-wrap gap-2"><button type="button" className={chip(!from)} aria-pressed={!from} onClick={() => pick('')}>{t('من كل حتة', 'From anywhere')}</button>{places.slice(0, 7).map((p) => <button key={p.en} type="button" className={chip(from === p.en)} aria-pressed={from === p.en} onClick={() => pick(p.en)}>{p[l]}</button>)}</div> : null}</div>
      <div role="table" aria-label={t('لوحة توصيل نفس اليوم', 'Same-day departures')} aria-busy={!data && !error}>
        <div role="row" className="board-row pb-2 text-sm font-semibold text-[#d7ccd9] md:text-lg"><span role="columnheader">{t('من', 'From')}</span><span role="columnheader">{t('إلى', 'To')}</span><span role="columnheader">{t('آخر ميعاد للتسليم لينا', 'Hand it over by')}</span><span role="columnheader">{t('يوصل قبل', 'Arrives by')}</span></div>
        {rows.map((r, i) => <div role="row" key={`${from}${r.fromPointId}${r.toPointId}`} className="board-row"><span role="cell"><Flap i={i}>{r.from[l]}</Flap></span><span role="cell"><Flap i={i + 1}>{r.to[l]}</Flap></span><span role="cell"><Flap i={i + 2} className="text-[#ffa91f]">{time(r.cutOff, l)}</Flap></span><span role="cell"><Flap i={i + 3}>{time(r.arrivesBy, l)}</Flap></span></div>)}
        {!data && !error ? Array.from({ length: 5 }, (_, i) => <div key={i} aria-hidden className="board-row"><span className="flap h-12" /><span className="flap h-12" /><span className="flap h-12" /><span className="flap h-12" /></div>) : null}
        {data && !rows.length ? <div role="row"><p role="cell" className="border-y-4 border-[#ffa91f] px-2 py-8 font-display text-2xl font-extrabold leading-snug md:py-14 md:text-5xl md:leading-snug">{t('مفيش «نفس اليوم» نقدر نوعد بيه دلوقتي. الطرد يخرج أول مشوار جاي.', 'No same-day we can promise right now. Your parcel leaves on the next trip.')}</p></div> : null}
        {error ? <div role="row"><p role="cell" className="flex flex-wrap items-center gap-5 py-8 text-xl">{t('اللوحة مش قادرة توصل لينا.', 'The board cannot reach us.')}<button type="button" onClick={again} className={chip(true)}>{t('جرّب تاني', 'Try again')}</button></p></div> : null}
      </div>
      {later ? <p className="pt-3 text-lg">{t('دي مشاوير متسجّلة لليوم ده، ومش محجوزة لك لسه. الميعاد بيتأكد وقت الطلب.', 'These trips are planned for that day and are not held for you. The time is confirmed when you order.')}</p> : null}
      {all.length > rows.length ? <p className="pt-3 text-lg">{t(`${num(all.length, l)} خط على اللوحة. اختار منطقة تشوف الباقي.`, `${all.length} pairs on the board. Pick an area to see the rest.`)}</p> : null}
    </div>
  );
}
