'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { calm, onFirstMove, onMotionChange } from '@/lib/motion';
import { useT } from '@/lib/t';
import { ride } from './rider';
import { moods, stations } from './stations';

const StationMenu = dynamic(() => import('./station-menu'));
const digits = { ar: '٠١٢٣٤٥٦٧٨٩', en: '0123456789' } as const;

/** The line at the edge of the screen: one trip, fifteen stops, and a number that rolls from 0 to 100 as you go. */
export function Strip() {
  const { l, t } = useT(), box = useRef<HTMLDivElement>(null), [pc, setPc] = useState(0), [open, setOpen] = useState(false);
  useEffect(() => {
    const el = box.current; if (!el) return; let id = 0, tops: number[] = [], end = 1;
    const measure = () => { const s = [...document.querySelectorAll<HTMLElement>('[data-station]')]; tops = s.map((x) => x.getBoundingClientRect().top + scrollY); end = (tops.at(-1) ?? 1) + Math.max(0, (s.at(-1)?.offsetHeight ?? innerHeight) - innerHeight); read(); };
    /** Every section is one stop apart on the strip, whatever its real height. */
    const read = () => { id = 0; const y = scrollY + 1; let i = tops.findLastIndex((x) => y >= x - innerHeight * 0.35); i = Math.max(0, i); const a = Math.max(0, (tops[i] ?? 0) - innerHeight * 0.35), b = i + 1 < tops.length ? tops[i + 1]! - innerHeight * 0.35 : end, f = Math.min(1, Math.max(0, (y - a) / Math.max(1, b - a))), p = i >= tops.length - 1 ? (tops.length - 1 + f) / tops.length : (i + f) / tops.length; el.style.setProperty('--p', String(p)); setPc(y >= end - 2 ? 100 : Math.min(99, Math.round(p * 100))); };
    const ask = () => { if (!id) id = requestAnimationFrame(read); };
    measure(); const size = new ResizeObserver(measure); size.observe(document.body); window.addEventListener('scroll', ask, { passive: true });
    let stop: (() => void) | undefined; const go = () => { stop?.(); stop = calm() ? undefined : ride(); }, wait = onFirstMove(go), off = onMotionChange(() => { go(); measure(); });
    return () => { size.disconnect(); window.removeEventListener('scroll', ask); cancelAnimationFrame(id); wait(); off(); stop?.(); };
  }, []);
  const mood = moods.findLast((m) => pc >= m[0]) ?? moods[0], shown = String(pc).padStart(3, ' ');
  return (
    <>
      <div ref={box} className="strip">
        <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={t(`محطات الصفحة. وصلت ${pc}٪`, `Stops on this page. You are ${pc}% of the way`)} className="strip-line"><span className="strip-track" aria-hidden><i /></span>{stations.map((s, i) => <span key={s[0]} aria-hidden className="strip-stop" style={{ '--at': (i + 0.5) / stations.length } as React.CSSProperties} data-on={pc >= ((i + 0.35) / stations.length) * 100 || undefined} />)}<span className="strip-dot" aria-hidden /></button>
        <div className="strip-plate" aria-hidden>
          <span className="strip-number" data-full={pc === 100 || undefined} dir="ltr">{l === 'ar' ? <span>٪</span> : null}{[...shown].map((d, i) => <span key={i} className="strip-digit" data-empty={d === ' ' || undefined}><span style={{ transform: `translateY(${-(d === ' ' ? 0 : Number(d)) * 10}%)` }}>{[...digits[l]].map((x) => <b key={x}>{x}</b>)}</span></span>)}{l === 'ar' ? null : <span>%</span>}</span>
          <span className="strip-mood">{t(mood[1], mood[2])}</span>
        </div>
      </div>
      {open ? <StationMenu onClose={() => setOpen(false)} here={Math.min(stations.length - 1, Math.floor((pc / 100) * stations.length))} /> : null}
    </>
  );
}
