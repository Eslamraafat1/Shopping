'use client';
import { useEffect, useRef } from 'react';
import { calm, onMotionChange } from '@/lib/motion';

const jobs = new Set<() => void>(); let id = 0;
const run = () => { id = 0; jobs.forEach((f) => f()); }, ask = () => { if (!id) id = requestAnimationFrame(run); };
function join(f: () => void) { if (!jobs.size) { window.addEventListener('scroll', ask, { passive: true }); window.addEventListener('resize', ask); } jobs.add(f); ask(); return () => { jobs.delete(f); if (!jobs.size) { window.removeEventListener('scroll', ask); window.removeEventListener('resize', ask); } }; }
/**
 * Writes this section's scroll progress to CSS as `--p` (0 to 1) and, with `steps`, the current step to `data-step`.
 * `pin` measures while a sticky stage holds; otherwise from entering the screen to leaving it.
 * Without motion nothing runs and `--p` stays 1, the finished state.
 */
export function Drive({ pin = false, steps = 0 }: { pin?: boolean; steps?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const s = ref.current?.closest<HTMLElement>('section'); if (!s) return; let near = false, stop: (() => void) | undefined;
    const read = () => { if (!near) return; const r = s.getBoundingClientRect(), h = innerHeight, head = 72, p = pin ? (head - r.top) / Math.max(1, r.height - h + head) : (h - r.top) / (h + r.height), v = Math.min(1, Math.max(0, p)); s.style.setProperty('--p', v.toFixed(4)); if (steps) { const n = String(Math.min(steps - 1, Math.floor(v * steps))); if (s.dataset.step !== n) { s.dataset.step = n; s.style.setProperty('--step', n); s.querySelectorAll<HTMLElement>('[data-at]').forEach((e) => { e.toggleAttribute('data-now', e.dataset.at === n); e.toggleAttribute('data-past', Number(e.dataset.at) <= Number(n)); }); } } };
    const see = new IntersectionObserver(([e]) => { near = !!e?.isIntersecting; ask(); }, { rootMargin: '30%' });
    const on = () => { if (calm()) { stop?.(); stop = undefined; s.style.removeProperty('--p'); s.style.removeProperty('--step'); delete s.dataset.step; delete s.dataset.live; } else if (!stop) { s.dataset.live = ''; see.observe(s); stop = join(read); } };
    on(); const off = onMotionChange(on); return () => { off(); see.disconnect(); stop?.(); };
  }, [pin, steps]);
  return <span ref={ref} hidden />;
}
