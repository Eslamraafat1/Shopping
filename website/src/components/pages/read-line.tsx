'use client';
import { useEffect, useRef, useState } from 'react';
import { calm } from '@/lib/motion';
import { useT } from '@/lib/t';

/** The line under the header while a long text is read. A parcel hangs from it, travels as far as the reader has, passes a station at every heading, and arrives when they do. */
export function ReadLine({ of }: { of: string }) {
  const { t } = useT(), ref = useRef<HTMLDivElement>(null), [stops, set] = useState<number[]>([]);
  useEffect(() => {
    const e = ref.current!, text = document.getElementById(of); if (!text) return; let id = 0, last = scrollY, tilt = 0, speed = 0, before = 0;
    const measure = () => { const r = text.getBoundingClientRect(); set([...text.querySelectorAll('h2')].map((h) => Math.round((h.getBoundingClientRect().top - r.top) / Math.max(1, r.height) * 1000) / 1000).filter((x) => x > 0.02 && x < 0.98)); };
    const draw = (now: number) => {
      const r = text.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight * 0.55 - r.top) / Math.max(1, r.height - innerHeight * 0.3))), dt = Math.min(0.04, (now - before) / 1000 || 0.016); before = now;
      e.style.setProperty('--r', p.toFixed(4)); e.toggleAttribute('data-there', p > 0.995);
      if (!calm()) { speed += ((last - scrollY) * 0.9 - tilt * 70 - speed * 5) * dt; tilt = Math.max(-42, Math.min(42, tilt + speed * dt * 6)); e.style.setProperty('--tilt', `${tilt.toFixed(2)}deg`); }
      const moved = last !== scrollY; last = scrollY; id = moved || Math.abs(tilt) + Math.abs(speed) > 0.3 ? requestAnimationFrame(draw) : 0;
    };
    const ask = () => { if (!id) { before = performance.now(); id = requestAnimationFrame(draw); } }, size = new ResizeObserver(() => { measure(); ask(); }); size.observe(text); addEventListener('scroll', ask, { passive: true });
    return () => { cancelAnimationFrame(id); size.disconnect(); removeEventListener('scroll', ask); };
  }, [of]);
  return (
    <div ref={ref} aria-hidden className="read-line pointer-events-none sticky top-(--head) z-20 h-0 print:hidden"><div className="absolute inset-x-0 top-0 h-2.5 overflow-x-clip bg-grout"><i className="read-fill absolute inset-0 bg-mango" />{stops.map((x, i) => <i key={i} className="absolute top-1/2 size-4 -translate-y-1/2 rounded-full border-[3px] border-ink bg-bg" style={{ insetInlineStart: `${x * 100}%` }} />)}
      <span className="read-go absolute inset-x-0 top-1"><span className="read-hang absolute start-0 top-0 -ms-5 block w-10"><svg viewBox="0 0 40 58" fill="none" className="w-full overflow-visible"><path d="M20 0V20" stroke="var(--ink)" strokeWidth="4" /><rect x="3" y="20" width="34" height="30" rx="4" fill="#e0a350" stroke="var(--ink)" strokeWidth="4" /><path d="M3 31h34" stroke="var(--ink)" strokeWidth="2.5" /><circle cx="20" cy="39" r="5" fill="#6a1b52" /></svg><b className="read-there absolute end-11 top-6 whitespace-nowrap rounded-full bg-[#2b0f25] px-4 py-1 font-display text-white">{t('وصلت', 'You are here')}</b></span></span></div></div>
  );
}
