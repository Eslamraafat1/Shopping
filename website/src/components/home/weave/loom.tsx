'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CITY, districts, thread, weave } from '@/engines/weave';
import { num } from '@/lib/format';
import { useCalm } from '@/lib/motion';
import { useT } from '@/lib/t';
import { note } from '../visit';
import { openCloth, type Cloth } from './cloth';
import { START, threadColours } from './look';

/** The slider is logarithmic: the first hundred people change as much as the last few thousand. */
const toPeople = (v: number) => { const n = 100 * Math.pow(100, v / 100); return n < 1000 ? Math.max(100, Math.round(n / 50) * 50) : Math.round(n / 100) * 100; };
export default function Loom() {
  const { l, t } = useT(), id = useId(), still = useCalm(), [v, setV] = useState(Math.round(Math.log(START / 100) / Math.log(100) * 100)), [plain, setPlain] = useState(false), [flip, setFlip] = useState(false), field = useRef<HTMLDivElement>(null), cloth = useRef<Cloth | null>(null);
  const people = toPeople(v), now = useMemo(() => weave(people), [people]), latest = useRef(people);
  useEffect(() => { const box = field.current; if (!box) return; const c = document.createElement('canvas'); c.className = 'absolute inset-0 size-full'; box.prepend(c); const made = openCloth(c, still); if (!made) { c.remove(); const id2 = requestAnimationFrame(() => setPlain(true)); return () => cancelAnimationFrame(id2); } cloth.current = made; made.set(latest.current); return () => { made.stop(); c.remove(); cloth.current = null; }; }, [still]);
  useEffect(() => { latest.current = people; cloth.current?.set(people); }, [people]);
  useEffect(() => { const c = field.current; if (!c) return; const r = new ResizeObserver(() => setFlip(c.clientWidth < c.clientHeight * 1.05)); r.observe(c); return () => r.disconnect(); }, []);
  const pos = (d: { x: number; y: number }) => { const [x, y, w, h] = flip ? [d.y, d.x, CITY.h, CITY.w] : [d.x, d.y, CITY.w, CITY.h]; return { left: `${((x + 0.6) / (w + 1.2)) * 100}%`, top: `${((y + 0.6) / (h + 1.2)) * 100}%` }; };
  return (
    <div className="relative mt-8 grid h-[38rem] grid-rows-[1fr_13rem] md:h-[46rem]">
      <div ref={field} className="relative" role="img" aria-label={t(`خريطة مدينة تخيلية: ${num(now.covered, l)} حي منوّر من ${num(districts.length, l)}`, `Map of an invented city: ${now.covered} of ${districts.length} districts lit`)}>
        {plain ? <svg viewBox={`-.6 -.6 ${CITY.w + 1.2} ${CITY.h + 1.2}`} preserveAspectRatio="none" className="absolute inset-0 size-full" fill="none">{Array.from({ length: Math.min(420, people) }, (_, i) => { const h = thread(i), a = districts[h.from]!, b = districts[h.to]!; return <path key={i} d={`M${a.x} ${a.y}L${h.bend[0]} ${h.bend[1]}L${b.x} ${b.y}`} stroke={threadColours[i % 4]} strokeWidth=".05" opacity=".7" />; })}</svg> : null}
        {districts.map((d, i) => <span key={i} aria-hidden className={`absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[#22101e] transition-all duration-500 ${now.sameDay[i] ? 'size-9 border-[7px] bg-mango md:size-12 md:border-[9px]' : 'size-5 border-[5px] bg-white md:size-6'}`} style={pos(d)} />)}
      </div>
      <div className="grid content-center gap-x-12 gap-y-1 bg-mango px-4 text-[#2b0f25] md:grid-cols-[auto_1fr_auto] md:items-center md:px-10">
        <p className="font-display text-5xl font-extrabold leading-[1.25] tabular-nums md:min-w-64 md:text-7xl"><output htmlFor={id}>{num(people, l)}</output> <span className="text-xl md:text-2xl">{t('راكب', 'commuters')}</span></p>
        <div className="order-3 md:order-none"><label htmlFor={id} className="sr-only">{t('عدد الركاب', 'Number of commuters')}</label><input id={id} type="range" min={0} max={100} value={v} aria-valuetext={t(`${num(people, l)} راكب، ${num(now.covered, l)} حي نفس اليوم`, `${people} commuters, ${now.covered} districts same day`)} onChange={(e) => { setV(Number(e.target.value)); note({ people: toPeople(Number(e.target.value)) }); }} className="range [--fill:#6a1b52] [--grout:#d98a0f]" style={{ '--v': v / 100 } as React.CSSProperties} /><p className="flex justify-between text-sm font-semibold"><span>{num(100, l)}</span><span>{t('محاكاة', 'Simulation')}</span><span>{num(10_000, l)}</span></p></div>
        <p className="font-semibold md:max-w-56 md:text-lg"><b className="font-display text-2xl md:text-3xl">{t(`${num(now.covered, l)} من ${num(districts.length, l)} حي`, `${now.covered} of ${districts.length} districts`)}</b><br />{now.covered === 0 ? t('لسه مش كفاية لنفس اليوم', 'Not enough for same day yet') : now.covered < districts.length ? t('يوصلهم نفس اليوم', 'reachable the same day') : t('كلهم يوصلهم نفس اليوم', 'all reachable the same day')}</p>
      </div>
    </div>
  );
}
