'use client';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { Lazy } from '@/components/ui/lazy-motion';
import { Plain } from '@/components/site/go';
import { clock } from '@/lib/format';
import { useT } from '@/lib/t';
import { useGet } from '@/lib/use-get';
import { useCalm } from '@/lib/motion';

const LineMap = dynamic(() => import('@/components/ui/line-map'), { ssr: false, loading: () => <div className="tiles size-full bg-grout" /> });
interface Point { id: string; areaId: string; kind: 'meeting' | 'partner_shop'; nameAr: string; nameEn: string; directionsAr: string | null; directionsEn: string | null; lat: number; lng: number; opensMin: number; closesMin: number; isDemo: boolean }
const none: Point[] = [], line: { lat: number; lng: number }[] = [];
/** The map of points. A pin opens like a small kiosk: shutter up, awning out, and what you can do there written on the counter. */
export function Kiosks() {
  const { l, t } = useT(), still = useCalm(), { data, error, again } = useGet<{ items: Point[] }>('/points'), [kind, show] = useState<'all' | Point['kind']>('all'), [open, pick] = useState<string | null>(null);
  const all = data?.items ?? none, list = all.filter((p) => kind === 'all' || p.kind === kind), p = all.find((x) => x.id === open), name = (x: Point) => (l === 'ar' ? x.nameAr : x.nameEn), shop = p?.kind === 'partner_shop', colour = shop ? '#1fa9d6' : '#ffa91f';
  return (
    <Lazy><div className="grid lg:h-[calc(100svh-var(--head))] lg:min-h-[44rem] lg:grid-cols-[1fr_24rem]">
      <div className="relative h-[72svh] lg:h-auto"><div className="absolute inset-0"><LineMap line={line} points={list.map((x) => ({ id: x.id, lat: x.lat, lng: x.lng, name: name(x), kind: x.kind === 'partner_shop' ? 'shop' : 'ring' }))} label={t('خريطة النقط والمحلات', 'Map of points and shops')} onPick={pick} className="size-full" /></div>
        <AnimatePresence mode="popLayout">{p ? (
          <m.section key={p.id} aria-live="polite" initial={still ? false : { y: '110%' }} animate={{ y: 0 }} exit={still ? { opacity: 0 } : { y: '110%' }} transition={{ type: 'spring', stiffness: 260, damping: 28 }} className="absolute inset-x-3 bottom-0 z-10 mx-auto max-w-md text-[#2b0f25]">
            <div className="relative border-x-[12px] border-[#2b0f25] bg-[#fff8ea]">
              <m.div aria-hidden initial={still ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.28, type: 'spring', stiffness: 220, damping: 15 }} className="absolute -inset-x-8 -top-2 z-10 h-20 origin-top border-[7px] border-[#2b0f25] [clip-path:polygon(4%_0,96%_0,100%_100%,0_100%)]" style={{ background: `repeating-linear-gradient(90deg,${colour} 0 2.2rem,#fff 0 4.4rem)` }} />
              <m.div aria-hidden initial={still ? false : { scaleY: 1 }} animate={{ scaleY: 0 }} transition={{ delay: 0.18, duration: 0.45 }} className="absolute inset-0 z-[5] origin-top bg-[repeating-linear-gradient(#9aa3a8_0_.7rem,#7c858b_.7rem_.9rem)]" />
              <button type="button" onClick={() => pick(null)} aria-label={t('اقفل', 'Close')} className="absolute end-1 top-20 z-[6] grid size-11 place-items-center font-display text-3xl font-bold">×</button>
              <div className="px-5 pb-5 pt-24"><h2 className="pe-9 font-display text-3xl font-extrabold leading-snug">{name(p)}</h2><p className="mt-1 text-lg font-semibold">{t(`مفتوحة من ${clock(p.opensMin, l)} لـ${clock(p.closesMin, l)}`, `Open ${clock(p.opensMin, l)} to ${clock(p.closesMin, l)}`)}</p><p className="mt-2 text-lg">{shop ? t('تسيب طرد، تستلم طرد، أو تورّد تحصيل. الطرد بيفضل على الرف لحد ما صاحبه ييجي بالكود.', 'Leave a parcel, collect one, or hand in collected cash. A parcel stays on the shelf until its owner brings the code.') : t('نقطة لقاء بين اتنين، من غير رف. تتقابلوا، تراجعوا الختم، والكود يقفل التسليم.', 'A place for two people to meet, with no shelf. You check the seal and the code closes the hand-over.')}</p>{(l === 'ar' ? p.directionsAr : p.directionsEn) ? <p className="mt-2 border-s-8 border-[#6a1b52] ps-3">{l === 'ar' ? p.directionsAr : p.directionsEn}</p> : null}{p.isDemo ? <p className="mt-3 font-semibold">{t('نقطة تجريبية: المكان تقريبي ولسه متحددش.', 'Demo point: the place is approximate and not yet fixed.')}</p> : null}<Plain href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=17/${p.lat}/${p.lng}`} l={l}>{t('افتحها في خريطة', 'Open in a map')}</Plain></div>
            </div><div aria-hidden className="-mx-5 h-7 border-[7px] border-b-0 border-[#2b0f25]" style={{ background: colour }} />
          </m.section>) : null}</AnimatePresence></div>
      <div className="flex min-h-0 flex-col bg-surface"><div role="group" aria-label={t('نوع النقطة', 'Kind of point')} className="grid grid-cols-3 border-b-4 border-ink font-display text-lg font-bold">{([['all', t('الكل', 'All')], ['meeting', t('لقاء', 'Meeting')], ['partner_shop', t('محلات', 'Shops')]] as const).map(([k, x]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { show(k); pick(null); }} className="min-h-14 aria-pressed:bg-ink aria-pressed:text-bg">{x}</button>)}</div>
        <ul className="min-h-0 flex-1 overflow-y-auto max-lg:max-h-[50svh]" data-own-scroll>{list.map((x) => <li key={x.id}><button type="button" aria-pressed={open === x.id} onClick={() => pick(x.id)} className="flex min-h-16 w-full items-center gap-4 border-b-2 border-grout px-4 py-2 text-start hover:bg-bg aria-pressed:bg-mango aria-pressed:text-on-line"><span aria-hidden className={`size-6 shrink-0 border-[6px] border-ink ${x.kind === 'partner_shop' ? 'rounded-md bg-sky' : 'rounded-full bg-white'}`} /><span className="font-display text-lg font-bold leading-snug">{name(x)}</span></button></li>)}{!data && !error ? Array.from({ length: 6 }, (_, i) => <li key={i} aria-hidden className="m-3 h-11 animate-pulse rounded bg-grout motion-reduce:animate-none" />) : null}{error ? <li className="p-5 text-lg">{t('النقط ماجتش.', 'The points did not load.')} <button type="button" onClick={again} className="min-h-11 font-bold underline">{t('جرّب تاني', 'Try again')}</button></li> : null}</ul></div>
    </div></Lazy>
  );
}
