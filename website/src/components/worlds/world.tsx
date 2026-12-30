'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { calm, canDraw3D, onFirstMove, onMotionChange } from '@/lib/motion';
import type { Build, Data } from './kit';

const worlds = { letter: () => import('./letter'), city: () => import('./city'), sea: () => import('./sea'), parcel: () => import('./parcel'), tunnel: () => import('./tunnel') } satisfies Record<string, () => Promise<{ default: Build }>>;
/**
 * A live 3D picture. `children` is the still one: it is in the HTML, it stays when the device or the visitor wants no movement, and it gives way once the live one has drawn itself.
 * It follows the section's `--p`, so put a <Drive/> beside it when it should move with the page.
 */
export function World({ scene, data, className = '', now = false, children }: { scene: keyof typeof worlds; data?: Data; className?: string; now?: boolean; children?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), live = useRef<Data>({});
  useEffect(() => { Object.assign(live.current, data); });
  useEffect(() => {
    const host = box.current!, section = host.closest('section') ?? host.parentElement!; let end: (() => void) | undefined, wait: (() => void) | undefined, dead = false, going = false;
    const start = () => { if (going || dead || calm() || !canDraw3D()) return; going = true; void Promise.all([import('./kit'), worlds[scene]()]).then(([kit, w]) => { if (!dead && !calm()) end = kit.open(host, section, w.default, live.current); }).catch(() => { going = false; }); };
    const see = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { see.disconnect(); wait = now ? (start(), undefined) : onFirstMove(start); } }, { rootMargin: '70% 0px' }); see.observe(host);
    const off = onMotionChange(() => { if (calm()) { end?.(); end = undefined; going = false; } else start(); });
    return () => { dead = true; see.disconnect(); wait?.(); off(); end?.(); };
  }, [scene, now]);
  return <div className={`world relative ${className}`}><div className="world-still absolute inset-0">{children}</div><div ref={box} className="world-live absolute inset-0" /></div>;
}
