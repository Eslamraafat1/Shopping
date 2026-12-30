'use client';
import './pass.css';
import { useEffect, useRef, type CSSProperties } from 'react';
import { LogoMark } from '@/components/brand/logo';
import { calm } from '@/lib/motion';
import { useT } from '@/lib/t';

export type Holder = 'commuter' | 'company' | 'carrier';
const lines = { commuter: ['#ffa91f', '#f59a12'], company: ['#1fa9d6', '#1690b8'], carrier: ['#a4cf3f', '#8ab72d'] } as const;
/** The visitor's own pass on its strap. It takes the name while they type it, the colour of their line, and swings when it is touched. */
export function Pass({ name, role, known, wrong }: { name: string; role: Holder; known: boolean; wrong: boolean }) {
  const { t } = useT(), swing = useRef<HTMLDivElement>(null), push = useRef(0), [back, dark] = lines[role];
  useEffect(() => { push.current += name.length % 2 ? 0.35 : -0.35; }, [name]);
  useEffect(() => { push.current += wrong ? 5 : 1.6; }, [wrong, role]);
  useEffect(() => {
    const e = swing.current; if (!e) return; const room = e.parentElement!, s = { a: 0.12, v: 0, turn: 0, tv: 0, held: false, x: 0, last: 0 }; let id = 0, before = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.04, (now - before) / 1000); before = now; const r = room.getBoundingClientRect(), goal = s.held ? Math.max(-0.7, Math.min(0.7, -Math.atan2(s.x - r.left - r.width / 2, r.height * 0.55))) : Math.sin(now / 1900) * 0.018;
      s.v += ((goal - s.a) * (s.held ? 90 : 17) - s.v * (s.held ? 12 : 1.15)) * dt + push.current * 0.35; s.tv += (-s.turn * 22 - s.tv * 2.1) * dt + push.current * 0.9 - s.v * dt * 3; push.current = 0; s.a += s.v * dt; s.turn += s.tv * dt; s.a = Math.max(-0.9, Math.min(0.9, s.a)); s.turn = Math.max(-1.1, Math.min(1.1, s.turn));
      e.style.transform = `rotateZ(${s.a.toFixed(4)}rad) rotateY(${s.turn.toFixed(4)}rad)`; id = requestAnimationFrame(step);
    };
    const down = (x: PointerEvent) => { s.held = true; s.x = x.clientX; }, move = (x: PointerEvent) => { if (s.held) s.x = x.clientX; else if (x.pointerType === 'mouse') push.current += Math.max(-0.12, Math.min(0.12, x.movementX * -0.004)); }, up = () => { s.held = false; };
    const set = () => { cancelAnimationFrame(id); if (!calm() && !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.hidden) { before = performance.now(); id = requestAnimationFrame(step); } }; set();
    e.addEventListener('pointerdown', down); room.addEventListener('pointermove', move); window.addEventListener('pointerup', up); document.addEventListener('visibilitychange', set);
    return () => { cancelAnimationFrame(id); e.removeEventListener('pointerdown', down); room.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); document.removeEventListener('visibilitychange', set); };
  }, []);
  const what = { commuter: t('ماشي بالمرّة', 'Commuter'), company: t('براند', 'Brand'), carrier: t('شركة شحن', 'Shipping company') }[role], shown = name.trim() || t('اسمك هنا', 'Your name here');
  return (
    <div aria-hidden className="pass-room relative h-44 overflow-hidden text-[#2b0f25] lg:h-auto" style={{ background: back, '--aubergine': '#6a1b52', '--mango': '#ffa91f' } as CSSProperties}>
      <LogoMark className="absolute -bottom-[12%] w-[125%] max-w-none -start-[12%] opacity-20 max-lg:hidden" />
      <div ref={swing} className="pass-swing absolute inset-x-0 -top-[17rem] mx-auto w-64 cursor-grab select-none active:cursor-grabbing lg:-top-4 lg:w-[min(23rem,66%)]">
        <i className="mx-auto block h-44 w-9 border-x-[5px] border-[#2b0f25] lg:h-[24svh] lg:w-12" style={{ background: `repeating-linear-gradient(180deg, ${dark} 0 1.4rem, #fff 1.4rem 1.7rem)` }} /><i className="mx-auto -mt-1 block h-8 w-16 rounded-md border-[5px] border-[#2b0f25] bg-white" />
        <div className="pass-card relative -mt-3 h-52 lg:h-[min(33rem,56svh)]" data-turned={known ? '' : undefined}>
          <div className="pass-face absolute inset-0 flex flex-col overflow-hidden rounded-3xl border-[8px] border-[#2b0f25] bg-[#fffaf0]">
            <i className="mx-auto mt-4 h-4 w-20 shrink-0 rounded-full bg-[#2b0f25]" /><div className="grid flex-1 place-items-center max-lg:hidden"><LogoMark className="h-[70%] max-h-44 w-auto" /></div>
            <div className="mt-auto border-t-[8px] border-[#2b0f25] px-5 py-3 lg:py-4" style={{ background: back }}><b className="block font-display text-lg lg:text-xl">{what}</b><span className="block truncate font-display text-3xl font-extrabold leading-[1.5] lg:text-4xl lg:leading-[1.5]" dir="auto">{shown}</span></div>
            <i className="mx-5 my-3 block h-8 shrink-0 lg:my-4 lg:h-12" style={{ background: 'repeating-linear-gradient(90deg, #2b0f25 0 3px, transparent 3px 7px, #2b0f25 7px 13px, transparent 13px 16px, #2b0f25 16px 18px, transparent 18px 25px)' }} />
          </div>
          <div className="pass-face absolute inset-0 grid place-content-center justify-items-center gap-4 rounded-3xl border-[8px] border-[#2b0f25] bg-[#6a1b52] p-6 text-center text-white [transform:rotateY(180deg)]"><b className="font-display text-3xl font-extrabold leading-snug lg:text-5xl lg:leading-snug">{t('فاضل خطوة', 'One step left')}</b><span className="text-lg">{t('اختار خطك', 'Choose your line')}</span></div>
        </div>
      </div>
    </div>
  );
}
