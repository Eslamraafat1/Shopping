'use client';
import { useEffect, useRef, useState } from 'react';
import { calm, onMotionChange } from '@/lib/motion';
import { digits } from '@/lib/format';
import { useT } from '@/lib/t';

/** Runs `draw` each frame while the element is on screen and movement is allowed. `once` paints the still picture. */
function useFrames<E extends Element>(draw: (e: E, time: number) => void, once?: (e: E) => void) {
  const ref = useRef<E>(null), f = useRef({ draw, once });
  useEffect(() => { f.current = { draw, once }; });
  useEffect(() => {
    const e = ref.current; if (!e) return; let id = 0, near = false;
    const step = (time: number) => { f.current.draw(e, time); id = requestAnimationFrame(step); }, stop = () => { cancelAnimationFrame(id); id = 0; };
    const set = () => { const go = near && !calm() && !document.hidden; if (go && !id) id = requestAnimationFrame(step); else if (!go) stop(); if (calm()) f.current.once?.(e); };
    const see = new IntersectionObserver(([x]) => { near = !!x?.isIntersecting; set(); }); see.observe(e); const off = onMotionChange(set); document.addEventListener('visibilitychange', set); set();
    return () => { stop(); see.disconnect(); off(); document.removeEventListener('visibilitychange', set); };
  }, []);
  return ref;
}

/** Three pairs of eyes that never leave the parcel. It rides its own line until the pointer picks it up. */
export function Eyes({ names }: { names: string[] }) {
  const at = useRef({ x: 0, y: 0, until: 0, px: 0, py: 0 });
  const ref = useFrames<HTMLDivElement>((box, time) => {
    const r = box.getBoundingClientRect(), p = at.current, held = p.until > time, a = time / 2600, tx = held ? p.px - r.left : r.width * (.5 + .46 * Math.sin(a)), ty = held ? p.py - r.top : r.height * (.47 + .43 * Math.sin(a * 2 + .6));
    p.x += (tx - p.x) * .09; p.y += (ty - p.y) * .09;
    box.querySelector<HTMLElement>('[data-box]')!.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) rotate(${(tx - p.x) * .06}deg)`;
    box.querySelectorAll<HTMLElement>('[data-pupil]').forEach((e) => { const o = e.parentElement!.getBoundingClientRect(), dx = p.x + r.left - o.left - o.width / 2, dy = p.y + r.top - o.top - o.height / 2, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / o.width) * .27; e.style.transform = `translate(${dx / d * k * o.width}px, ${dy / d * k * o.height}px)`; });
  });
  useEffect(() => { const e = ref.current; if (!e) return; const move = (x: PointerEvent) => { at.current.px = x.clientX; at.current.py = x.clientY; at.current.until = performance.now() + 1600; }; e.addEventListener('pointermove', move); return () => e.removeEventListener('pointermove', move); }, [ref]);
  return (
    <div ref={ref} aria-hidden className="relative grid min-h-[19rem] touch-pan-y grid-cols-3 items-center gap-3 overflow-hidden px-3 py-8 md:h-[44svh] md:gap-10 md:px-16">
      {names.map((n, i) => <div key={n} className="grid justify-items-center gap-4 md:gap-7"><div className="flex gap-1 md:gap-3">{[0, 1].map((k) => <span key={k} className="eye relative grid aspect-[5/7] w-[13vw] md:max-w-[17svh] place-items-center overflow-hidden rounded-[50%] border-[5px] border-[#2b0f25] bg-white md:w-[10.5vw] md:border-[9px]" style={{ '--k': i } as React.CSSProperties}><i data-pupil className="block aspect-square w-[52%] rounded-full border-[4px] border-[#2b0f25] md:border-[8px]" style={{ background: ['#ffa91f', '#1fa9d6', '#a4cf3f'][i] }}><i className="mx-auto mt-[22%] block size-[52%] rounded-full bg-[#2b0f25]" /></i></span>)}</div><b className="rounded-full border-[4px] border-[#2b0f25] px-4 py-0.5 font-display text-lg font-extrabold text-[#2b0f25] md:border-[6px] md:px-7 md:text-3xl" style={{ background: ['#ffa91f', '#1fa9d6', '#a4cf3f'][i] }}>{n}</b></div>)}
      <span data-box className="pointer-events-none absolute left-0 top-0 w-24 [transform:translate(38vw,2rem)] md:w-44">{/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/cut-parcel-550.webp" width={550} height={430} alt="" /></span>
    </div>
  );
}

const COLS = 160, ROWS = 63;
/** Ten thousand dots, really: 160 by 63. Wherever you point, each one says who has it. */
export function Field({ who }: { who: string[] }) {
  const { l, t } = useT(), tag = useRef<HTMLParagraphElement>(null), at = useRef({ x: -1, y: 0, until: 0, w: 0, h: 0, base: null as HTMLCanvasElement | null });
  const paint = (c: HTMLCanvasElement, x: number, y: number) => {
    const p = at.current, k = Math.min(2, devicePixelRatio), w = c.clientWidth, h = c.clientHeight, tall = w < 700, cols = tall ? 80 : COLS, rows = tall ? 126 : ROWS, gx = w / cols, gy = h / rows, ink = ['#ffa91f', '#1fa9d6', '#a4cf3f', '#f0a4d3'];
    if (!p.base || p.w !== w || p.h !== h) { p.w = w; p.h = h; c.width = w * k; c.height = h * k; p.base = document.createElement('canvas'); p.base.width = c.width; p.base.height = c.height; const g = p.base.getContext('2d')!; g.scale(k, k); for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { g.fillStyle = ink[(q * 7 + r * 13 + ((q * r) % 5)) % 4]!; g.globalAlpha = .85; g.beginPath(); g.arc((q + .5) * gx, (r + .5) * gy, Math.min(gx, gy) * .27, 0, 7); g.fill(); } }
    const g = c.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); if (p.base.width && p.base.height) g.drawImage(p.base, 0, 0); g.setTransform(k, 0, 0, k, 0, 0);
    const R = tall ? 70 : 130, q0 = Math.max(0, Math.floor((x - R) / gx)), q1 = Math.min(cols - 1, Math.ceil((x + R) / gx)), r0 = Math.max(0, Math.floor((y - R) / gy)), r1 = Math.min(rows - 1, Math.ceil((y + R) / gy));
    for (let r = r0; r <= r1; r++) for (let q = q0; q <= q1; q++) { const cx = (q + .5) * gx, cy = (r + .5) * gy, d = Math.hypot(cx - x, cy - y); if (d > R) continue; const s = 1 - d / R; g.globalAlpha = .85 + s * .15; g.fillStyle = ink[(q * 7 + r * 13 + ((q * r) % 5)) % 4]!; g.beginPath(); g.arc(cx + (cx - x) * s * .35, cy + (cy - y) * s * .35, Math.min(gx, gy) * (.27 + s * s * .75), 0, 7); g.fill(); }
    const q = Math.min(cols - 1, Math.max(0, Math.floor(x / gx))), r = Math.min(rows - 1, Math.max(0, Math.floor(y / gy))), n = r * cols + q + 1; g.globalAlpha = 1; g.fillStyle = '#fff'; g.beginPath(); g.arc((q + .5) * gx, (r + .5) * gy, 11, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#ffa91f'; g.stroke();
    const e = tag.current; if (e) { const wide = e.offsetWidth, left = x > w / 2 ? x - 22 - wide : x + 22; e.style.transform = `translate(${Math.max(6, Math.min(w - wide - 6, left))}px, ${Math.max(30, Math.min(h - 40, y))}px) translateY(-50%)`; const text = `${t('طرد', 'Parcel')} ${digits(n, l)}: ${who[(q * 5 + r * 3) % who.length]}`; if (e.textContent !== text) e.textContent = text; }
  };
  const ref = useFrames<HTMLCanvasElement>((c, time) => {
    const p = at.current, w = c.clientWidth, h = c.clientHeight, a = time / 4200; let x = w * (.5 + .4 * Math.sin(a)), y = h * (.5 + .36 * Math.sin(a * 1.7)); if (p.until > time) { x = p.x; y = p.y; }
    paint(c, x, y);
  }, (c) => paint(c, c.clientWidth * .36, c.clientHeight * .5));
  const point = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); at.current.x = e.clientX - r.left; at.current.y = e.clientY - r.top; at.current.until = performance.now() + 2500; };
  return <div aria-hidden className="relative h-[52svh] min-h-[20rem] overflow-hidden" onPointerMove={point} onPointerDown={point} dir="ltr"><canvas ref={ref} className="size-full" /><p ref={tag} className="pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-xl border-[5px] border-[#ffa91f] bg-white px-4 py-1 font-display text-lg font-extrabold text-[#2b0f25] md:text-2xl" dir={l === 'ar' ? 'rtl' : 'ltr'} /></div>;
}

const cairo = (): { h: number; m: number } => { const x = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()).split(':').map(Number); return { h: x[0]! % 24, m: x[1]! }; };
/** The real sky over Cairo at this minute, and what is left of today. */
export function Today() {
  const { l, t } = useT(), [now, set] = useState<{ h: number; m: number } | null>(null);
  useEffect(() => { const tick = () => set(cairo()); const first = setTimeout(tick, 0), id = setInterval(tick, 5000); return () => { clearTimeout(first); clearInterval(id); }; }, []);
  const min = now ? now.h * 60 + now.m : 13 * 60, day = min >= 330 && min < 1110, part = day ? (min - 330) / 780 : ((min < 330 ? min + 1440 : min) - 1110) / 660, x = 6 + part * 88, y = 78 - Math.sin(part * Math.PI) * 62, dusk = (min >= 330 && min < 420) || (min >= 1000 && min < 1140), sky = day || dusk ? (dusk ? ['#ff9d5c', '#ffd48a'] : ['#7fd0ec', '#dff3f8']) : ['#1c0a18', '#4a2a5c'], left = 1440 - min, two = (n: number) => digits(String(n).padStart(2, '0'), l), dark = !day && !dusk;
  return (
    <div className="relative h-[52svh] min-h-[21rem] overflow-hidden border-y-[8px] border-[#2b0f25] transition-colors duration-1000" style={{ background: `linear-gradient(${sky[0]}, ${sky[1]})`, color: dark ? '#fff' : '#2b0f25' }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mir absolute inset-0 size-full" aria-hidden><path d={`M6 78${Array.from({ length: 24 }, (_, i) => { const q = (i + 1) / 24; return `L${6 + q * 88} ${78 - Math.sin(q * Math.PI) * 62}`; }).join('')}`} fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="4 9" vectorEffect="non-scaling-stroke" opacity=".6" /></svg>
      <div className="mir absolute inset-0" dir="ltr" aria-hidden><i className="absolute -ml-10 -mt-10 size-20 rounded-full border-[8px] border-[#2b0f25] transition-[left,top] duration-1000 md:-ml-16 md:-mt-16 md:size-32" style={{ left: `${x}%`, top: `${y}%`, background: day || dusk ? '#ffa91f' : '#f6f3ec' }} /></div>
      <div className="absolute inset-x-4 bottom-[7%] flex flex-wrap items-end justify-between gap-x-10 gap-y-1 md:inset-x-10 xl:inset-x-16"><p><span className="block text-lg font-bold md:text-2xl">{t('الساعة في القاهرة دلوقتي', 'Cairo time now')}</span><b className="font-display text-[clamp(4.6rem,15vw,14rem)] font-extrabold leading-none tabular-nums" dir="ltr">{now ? <>{two(now.h)}<span className="blink">:</span>{two(now.m)}</> : t('--:--', '--:--')}</b></p>
        <p className="max-w-md pb-2 font-display text-2xl font-extrabold leading-snug md:text-4xl md:leading-snug">{now ? t(`فاضل من النهارده ${digits(Math.floor(left / 60), l)} ساعة و${digits(left % 60, l)} دقيقة.`, `${Math.floor(left / 60)} h ${left % 60} min of today left.`) : t('النهارده لسه فيه وقت.', 'There is still time today.')}</p></div>
    </div>
  );
}
