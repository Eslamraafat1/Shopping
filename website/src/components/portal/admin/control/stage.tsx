'use client';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Icon } from '@/components/ui/icon';
import { num } from '@/lib/format';
import { calm, canDraw3D, onMotionChange } from '@/lib/motion';
import { useT } from '@/lib/t';
import { City, type CityArea, type CityFlow } from '../city';
import type { Night } from './night';

/** The live network at night. Where 3D is not possible, or movement is off, the same facts are drawn as a line map. */
export function NightMap({ areas, flows }: { areas: CityArea[]; flows: CityFlow[] }) {
  const { l, t } = useT(), section = useRef<HTMLElement>(null), box = useRef<HTMLDivElement>(null), live = useRef<Night>({ areas, flows, labels: new Map(), picked: null });
  const [picked, setPicked] = useState<string | null>(null), [flat, setFlat] = useState(false), shape = areas.map((a) => a.id).join() + flows.map((f) => f.from + f.to).join();
  useEffect(() => { live.current.areas = areas; live.current.flows = flows; live.current.picked = picked; });
  useEffect(() => {
    let end: (() => void) | undefined, dead = false;
    const start = (): void => { if (calm() || !canDraw3D()) { setFlat(true); return; } setFlat(false); void Promise.all([import('@/components/worlds/kit'), import('./night')]).then(([kit, n]) => { if (!dead && box.current) end = kit.open(box.current, section.current!, n.nightBuild(live), {}); }).catch(() => setFlat(true)); };
    start();
    const off = onMotionChange(() => { end?.(); end = undefined; start(); });
    return () => { dead = true; off(); end?.(); };
  }, [shape]);
  const name = (a: CityArea): string => (l === 'ar' ? a.nameAr : a.nameEn), one = areas.find((a) => a.id === picked), out = flows.filter((f) => f.from === picked).reduce((n, f) => n + f.n, 0), into = flows.filter((f) => f.to === picked).reduce((n, f) => n + f.n, 0);
  return (
    <section ref={section} aria-label={t('الشبكة في الـ ٢٤ ساعة الجاية', 'The network over the next 24 hours')} className="night relative h-[34rem] overflow-hidden xl:h-[38rem]">
      {flat ? <div className="absolute inset-x-0 bottom-0 top-24 overflow-hidden px-4" data-theme="dark"><City areas={areas} flows={flows} onPick={setPicked} label={t('خريطة المناطق: سُمك الخط هو عدد المشاوير', 'Map of areas: thicker lines carry more trips')} /></div> : (
        <><div ref={box} className="absolute inset-0" />
          <div className="absolute inset-0 overflow-hidden" dir="ltr">{areas.map((a) => { const n = (a.waiting ?? 0) + (a.moving ?? 0); return <button key={a.id} type="button" ref={(e) => { if (e) live.current.labels.set(a.id, e); else live.current.labels.delete(a.id); }} onClick={() => setPicked(picked === a.id ? null : a.id)} aria-pressed={picked === a.id} dir={l === 'ar' ? 'rtl' : 'ltr'} className={`night-tag absolute left-0 top-0 flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 font-display text-sm font-bold ${picked === a.id ? 'z-10 bg-[#ffa91f] text-[#2b0f25]' : n ? 'bg-[#fbf1f7] text-[#2b0f25]' : 'bg-[#2b0f25]/80 text-[#fbf1f7] max-md:hidden'}`}>{name(a)}{n ? <b className="tabular-nums">{num(n, l)}</b> : null}</button>; })}</div></>)}
      <AnimatePresence>{one ? (
        <motion.div key={one.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} className="absolute bottom-4 end-4 z-20 w-[min(19rem,calc(100%-2rem))] rounded-xl bg-[#fbf1f7] p-5 text-[#2b0f25]">
          <div className="flex items-start justify-between gap-3"><h2 className="text-2xl font-extrabold">{name(one)}</h2><button type="button" onClick={() => setPicked(null)} aria-label={t('اقفل', 'Close')} className="-me-2 -mt-2 grid size-11 place-items-center rounded-full hover:bg-[#2b0f25]/10"><Icon name="close" /></button></div>
          <dl className="mt-2 grid grid-cols-2 gap-3">{([[one.waiting ?? 0, t('مستنية مشوار', 'waiting for a trip')], [one.moving ?? 0, t('جاية في السكة', 'on the way here')], [out, t('مشوار طالع', 'trips leaving')], [into, t('مشوار داخل', 'trips arriving')]] as const).map(([n, x]) => <div key={x} className="grid"><dt className="order-2 text-sm">{x}</dt><dd className="font-display text-3xl font-extrabold leading-tight tabular-nums">{num(n, l)}</dd></div>)}</dl>
        </motion.div>) : null}</AnimatePresence>
      <p className="absolute bottom-4 start-4 z-10 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#fbf1f7]"><span className="inline-flex items-center gap-2"><i className="size-3 rounded-sm bg-[#ffa91f]" />{t('مستنية مشوار', 'Waiting')}</span><span className="inline-flex items-center gap-2"><i className="size-3 rounded-sm bg-[#1fa9d6]" />{t('في السكة', 'Moving')}</span><span className="max-sm:hidden">{t('القطارات: مشاوير الـ ٢٤ ساعة الجاية', 'Trains: trips in the next 24 hours')}</span></p>
    </section>
  );
}
