'use client';
import './offline.css';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { num } from '@/lib/format';
import { useT } from '@/lib/t';

const watch = (f: () => void) => { addEventListener('online', f); addEventListener('offline', f); return () => { removeEventListener('online', f); removeEventListener('offline', f); }; };
interface Box { x: number; y: number; v: number; r: number; w: number; sealed: boolean }
/** Something to do underground: catch the sealed parcels, let the open ones go by. Drawn here in full, because nothing can be fetched. */
function Catch({ again }: { again: () => void }) {
  const { l, t } = useT(), ref = useRef<HTMLCanvasElement>(null), [got, setGot] = useState(0), [left, setLeft] = useState(5);
  useEffect(() => {
    const c = ref.current!, g = c.getContext('2d')!; c.focus({ preventScroll: true }); c.scrollIntoView({ block: 'nearest' }); let w = 0, h = 0, at = 0.5, goal = 0.5, key = 0, id = 0, before = performance.now(), next = 0.4, score = 0, lives = 5, run = 0, shake = 0; let boxes: Box[] = []; const puffs: { x: number; y: number; a: number; good: boolean }[] = [];
    const size = () => { const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio); w = r.width; h = r.height; c.width = w * d; c.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); };
    const cube = (b: Box) => { g.save(); g.translate(b.x * w, b.y); g.rotate(b.r); g.lineWidth = 5; g.strokeStyle = '#2b0f25'; g.fillStyle = b.sealed ? '#e8ab55' : '#b9b2a8'; g.beginPath(); g.roundRect(-b.w / 2, -b.w * 0.4, b.w, b.w * 0.8, 6); g.fill(); g.stroke(); if (b.sealed) { g.fillStyle = '#6a1b52'; g.beginPath(); g.arc(0, 0, b.w * 0.17, 0, 7); g.fill(); } else { g.strokeStyle = '#b9b2a8'; g.lineWidth = 8; g.beginPath(); g.moveTo(-b.w / 2, -b.w * 0.4); g.lineTo(-b.w * 0.72, -b.w * 0.75); g.moveTo(b.w / 2, -b.w * 0.4); g.lineTo(b.w * 0.72, -b.w * 0.75); g.stroke(); } g.restore(); };
    const step = (now: number) => {
      const dt = Math.min(0.04, (now - before) / 1000); before = now; run += dt; const unit = Math.min(w, h * 1.5), cart = Math.max(96, unit * 0.2), floor = h - 34, box = Math.max(38, unit * 0.075);
      goal = Math.max(0.06, Math.min(0.94, goal + key * dt * 1.1)); at += (goal - at) * Math.min(1, dt * 14); shake *= 0.9; next -= dt;
      if (next < 0) { next = Math.max(0.42, 1.15 - run * 0.012); boxes.push({ x: 0.08 + Math.random() * 0.84, y: -box, v: h * (0.34 + run * 0.006) * (0.85 + Math.random() * 0.4), r: Math.random() - 0.5, w: box, sealed: Math.random() > 0.26 }); }
      g.fillStyle = '#2b1026'; g.fillRect(0, 0, w, h); g.save(); g.translate(Math.sin(now / 18) * shake, 0);
      g.fillStyle = '#3d1c36'; for (let x = -((run * 260) % 190); x < w; x += 190) { g.fillRect(x, 0, 26, h); g.fillStyle = '#ffd98f'; g.beginPath(); g.roundRect(x + 70, 22, 78, 11, 6); g.fill(); g.fillStyle = '#3d1c36'; }
      g.fillStyle = '#ffa91f'; g.fillRect(-20, floor + 14, w + 40, 12);
      boxes = boxes.filter((b) => { b.y += b.v * dt; b.r += dt * 1.3; const top = floor - cart * 0.5; if (b.y > top && b.y < top + cart * 0.4 && Math.abs(b.x * w - at * w) < cart * 0.56) { puffs.push({ x: b.x * w, y: top, a: 1, good: b.sealed }); if (b.sealed) setGot(++score); else { shake = 14; setLeft(--lives); } return false; } if (b.y > floor) { if (b.sealed) { setLeft(--lives); shake = 9; } return false; } cube(b); return true; });
      g.save(); g.translate(at * w, floor); g.rotate((goal - at) * 0.9); g.lineWidth = 7; g.strokeStyle = '#fff'; g.fillStyle = '#6a1b52'; g.beginPath(); g.roundRect(-cart / 2, -cart * 0.42, cart, cart * 0.4, [4, 4, 18, 18]); g.fill(); g.stroke(); g.fillStyle = '#ffa91f'; g.fillRect(-cart / 2 + 4, -cart * 0.2, cart - 8, 8); for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(s * cart * 0.28, 2, 11, 0, 7); g.fill(); g.fillStyle = '#2b0f25'; g.beginPath(); g.arc(s * cart * 0.28, 2, 5, 0, 7); g.fill(); } g.restore();
      for (const p of puffs) { p.a -= dt * 2; if (p.a > 0) { g.globalAlpha = p.a; g.strokeStyle = p.good ? '#a4cf3f' : '#ff6b5e'; g.lineWidth = 7; g.beginPath(); g.arc(p.x, p.y, (1 - p.a) * 70 + 14, 0, 7); g.stroke(); g.globalAlpha = 1; } }
      g.restore(); if (lives > 0) id = requestAnimationFrame(step);
    };
    const move = (e: PointerEvent) => { const r = c.getBoundingClientRect(); goal = (e.clientX - r.left) / r.width; }, down = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); key = e.key === 'ArrowLeft' ? -1 : 1; } }, up = () => { key = 0; };
    const see = () => { cancelAnimationFrame(id); if (!document.hidden && lives > 0) { before = performance.now(); id = requestAnimationFrame(step); } };
    size(); see(); addEventListener('resize', size); c.addEventListener('pointermove', move); c.addEventListener('pointerdown', move); c.addEventListener('keydown', down); c.addEventListener('keyup', up); c.addEventListener('blur', up); document.addEventListener('visibilitychange', see);
    return () => { cancelAnimationFrame(id); removeEventListener('resize', size); document.removeEventListener('visibilitychange', see); };
  }, []);
  const over = left <= 0;
  return (
    <div className="relative">
      <p className="mb-3 flex flex-wrap items-baseline justify-between gap-x-8 font-display text-2xl font-bold"><span>{t('معاك:', 'Caught:')} {num(got, l)}</span><span>{t('فرص:', 'Chances:')} {num(Math.max(0, left), l)}</span></p>
      <canvas ref={ref} tabIndex={0} role="img" aria-label={t('لعبة: حرّك العربية بالسهمين أو بصباعك', 'A game: move the wagon with the arrow keys or your finger')} className="block h-[min(30rem,62svh)] w-full cursor-none touch-none rounded-3xl" />
      {over ? <div role="status" className="absolute inset-0 top-11 grid place-content-center justify-items-center gap-5 rounded-3xl bg-[#1c0a18]/85 p-6 text-center"><p className="font-display text-4xl font-extrabold leading-snug md:text-6xl md:leading-snug">{t(`وصّلت ${num(got, l)}`, `You carried ${got}`)}</p><button type="button" onClick={again} className="min-h-14 rounded-full bg-[#ffa91f] px-9 font-display text-xl font-bold text-[#2b0f25]">{t('لفّة كمان', 'One more ride')}</button></div> : null}
    </div>
  );
}
/** Shown by the service worker when the train goes underground. It goes back by itself when the signal does, unless a game is being played. */
export function Tunnel() {
  const { t } = useT(), on = useSyncExternalStore(watch, () => navigator.onLine, () => true), [play, setPlay] = useState(0), playing = useRef(false);
  useEffect(() => { playing.current = play > 0; }, [play]);
  useEffect(() => { const back = () => { if (!location.pathname.endsWith('/offline') && !playing.current) location.reload(); }; addEventListener('online', back); return () => removeEventListener('online', back); }, []);
  return (
    <div className="grid min-h-[calc(100dvh-72px)] content-between gap-10 overflow-hidden bg-[#1c0a18] px-4 py-12 text-white md:px-10 md:py-16">
      <div><h1 className="max-w-5xl text-[clamp(3rem,9vw,9rem)] font-extrabold leading-[1.18]">{on ? t('النت رجع.', 'You are back.') : t('دخلنا النفق.', 'We are in the tunnel.')}</h1><p className="mt-5 max-w-2xl text-xl leading-relaxed md:text-2xl">{on ? t('كمّل من مكان ما كنت.', 'Carry on where you were.') : t('مفيش شبكة دلوقتي. الصفحة هترجع لوحدها أول ما نطلع. لو شايل طرد، التطبيق بيحفظ خطواتك من غير نت.', 'There is no signal. This page returns by itself when we come out. If you are carrying a parcel, the app keeps your steps without a connection.')}</p><div className="mt-8 flex flex-wrap gap-4"><button type="button" onClick={() => location.reload()} className="min-h-14 rounded-full bg-[#ffa91f] px-9 font-display text-xl font-bold text-[#2b0f25]">{t('جرّب تاني', 'Try again')}</button>{play ? null : <button type="button" onClick={() => setPlay(1)} className="min-h-14 rounded-full border-4 border-white px-9 font-display text-xl font-bold hover:bg-white hover:text-[#2b0f25]">{t('العب لحد ما نطلع', 'Play until we are out')}</button>}</div>
        {play ? <p className="mt-6 max-w-2xl text-lg">{t('امسك الطرود المختومة بس. المفتوح سيبه يعدّي.', 'Catch only the sealed parcels. Let the open ones go by.')}</p> : null}</div>
      {play ? <Catch key={play} again={() => setPlay((x) => x + 1)} /> :
        <svg viewBox="0 0 1200 210" className="w-full rtl:-scale-x-100" fill="none" aria-hidden><path d="M-20 200V130Q-20 14 90 14H1110Q1220 14 1220 130V200" stroke="#4a2741" strokeWidth="26" />{[60, 300, 540, 780, 1020, 1260].map((x) => <rect key={x} x={x} y="42" width="110" height="12" rx="6" fill="#ffd98f" className="tunnel-lamp" />)}<path d="M-20 186H1220" stroke="#ffa91f" strokeWidth="12" />
          <g className="tunnel-train"><path d="M250 178V104Q250 82 272 82H880Q940 82 962 140L972 178Z" fill="#f6f3ec" stroke="#2b0f25" strokeWidth="8" /><path d="M254 158H966" stroke="#1fa9d6" strokeWidth="16" />{[290, 420, 550, 680].map((x) => <rect key={x} x={x} y="100" width="96" height="40" rx="9" fill="#ffd98f" stroke="#2b0f25" strokeWidth="6" />)}{[322, 366, 455, 590, 712, 748].map((x, i) => <g key={x} fill={['#6a1b52', '#2f8f83', '#d96a35', '#6a1b52', '#5b5f9e', '#2f8f83'][i]}><circle cx={x} cy="118" r="8" /><path d={`M${x - 13} 137q0-13 13-13t13 13z`} /></g>)}<path d="M826 100H886Q912 100 926 140H826Z" fill="#8fc9dd" stroke="#2b0f25" strokeWidth="6" /></g>
        </svg>}
    </div>
  );
}
