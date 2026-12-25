'use client';
import { useEffect, useRef, useState } from 'react';
import { weave } from '@/engines/weave';
import { num } from '@/lib/format';
import { calm, useCalm } from '@/lib/motion';
import { useT } from '@/lib/t';
import { ease, progress, span } from '../stage';
import { useVisit } from '../visit';
import { LastScene } from './shell';

export default function Finale() {
  const { l, t } = useT(), v = useVisit(), still = useCalm(), ref = useRef<HTMLDivElement>(null), [said, say] = useState('');
  const words = [v.from && v.to ? t(`مشوارك: من ${v.from.ar} لحد ${v.to.ar}`, `Your trip: ${v.from.en} to ${v.to.en}`) : '', v.brand?.trim() ? t(`شبكة شحن باسم ${v.brand.trim()}`, `A network called ${v.brand.trim()}`) : '', v.people ? t(`${num(v.people, l)} راكب في المحاكاة، غطّوا ${num(weave(v.people).covered, l)} حي`, `${v.people} commuters in the simulation, covering ${weave(v.people).covered} districts`) : ''].filter(Boolean);
  useEffect(() => {
    const root = ref.current, section = root?.closest('section'); if (!root || !section || still || calm()) return;
    const arms = [...root.querySelectorAll<SVGPathElement>('[data-arm]')], bodies = [...root.querySelectorAll<SVGPathElement>('[data-body]')], a = root.querySelector<HTMLElement>('[data-gate="a"]')!, b = root.querySelector<HTMLElement>('[data-gate="b"]')!, says = [...root.querySelectorAll<HTMLElement>('[data-word]')];
    const stop = progress(section, (p) => {
      arms.forEach((e, i) => { const k = Math.floor(i / 2), d = ease(span(p, 0.01 * k, 0.24 + 0.01 * k)), gone = ease(span(p, 0.62 + 0.004 * k, 0.78)); e.style.strokeDasharray = `${Math.max(0, d - gone)} 2`; e.style.strokeDashoffset = String(-gone); });
      bodies.forEach((e, k) => { const d = ease(span(p, 0.24 + 0.01 * k, 0.5 + 0.01 * k)) / 2; e.style.strokeDasharray = d >= 0.5 ? 'none' : `${d} ${1 - 2 * d} ${d} 2`; });
      says.forEach((e, i) => { const on = ease(span(p, 0.2 + i * 0.1, 0.3 + i * 0.1)); e.style.clipPath = `inset(0 0 0 ${l === 'ar' ? (1 - on) * 100 : 0}%)`; if (l !== 'ar') e.style.clipPath = `inset(0 ${(1 - on) * 100}% 0 0)`; });
      const open = ease(span(p, 0.76, 0.93)); a.style.transform = `translateX(${-open * 101}%)`; b.style.transform = `translateX(${open * 101}%)`; a.style.visibility = b.style.visibility = open > 0.99 ? 'hidden' : '';
    });
    return () => { stop(); for (const e of [...arms, ...bodies, a, b, ...says]) e.removeAttribute('style'); };
  }, [still, l, words.length]);
  const save = () => { say(''); void import('./save').then((m) => m.saveMap(l, words)).then(() => say(t('الصورة نزلت على جهازك.', 'The picture is saved to your device.'))).catch(() => say(t('ما قدرناش نحفظ الصورة. جرّب من متصفح تاني.', 'We could not save the picture. Try another browser.'))); };
  return (
    <div ref={ref} className="contents">
      <LastScene l={l} notes={words.length ? <ul className="absolute inset-x-4 bottom-1 z-10 grid justify-items-center gap-1 text-center font-semibold md:bottom-auto md:end-10 md:start-auto md:top-[46%] md:max-w-[19rem] md:justify-items-start md:gap-3 md:text-start md:text-lg">{words.map((w) => <li key={w} data-word className="bg-ink px-3 py-1 text-bg">{w}</li>)}</ul> : null} tools={<div className="grid justify-items-center"><button type="button" onClick={save} className="min-h-11 font-display text-lg font-bold underline decoration-[4px] underline-offset-8">{t('احفظ خريطتك صورة', 'Save your map as a picture')}</button><span role="status" className="text-sm font-semibold">{said}</span></div>} />
    </div>
  );
}
