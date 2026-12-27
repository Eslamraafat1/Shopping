'use client';
import { useEffect, useRef } from 'react';
import { calm, onFirstMove, onMotionChange } from '@/lib/motion';
import type { Locale } from '@/config/brand';
import { useT } from '@/lib/t';

export interface Ctx { l: Locale; rtl: boolean; t: (ar: string, en: string) => string }
export type Mount = (section: HTMLElement, ctx: Ctx) => (() => void) | Promise<() => void>;
const scenes = {
  crowd: () => import('./crowd/live'), signal: () => import('./signal/live'), bag: () => import('./bag/live'), tunnel: () => import('./tunnel/live'), tickets: () => import('./tickets/live'), carriages: () => import('./carriages/live'),
  race: () => import('./race/live'), escalator: () => import('./escalator/live'), seal: () => import('./seal/live'), fare: () => import('./fare/live'),
} satisfies Record<string, () => Promise<{ default: Mount }>>;

/** The section is already complete HTML. When it comes near, its own small script arrives and brings it to life; when motion is turned off it is put back. */
export function Live({ scene, near = '90%' }: { scene: keyof typeof scenes; near?: string }) {
  const ref = useRef<HTMLSpanElement>(null), { l, t } = useT();
  useEffect(() => {
    const section = ref.current?.closest('section'); if (!section) return;
    let end: (() => void) | undefined, wait: (() => void) | undefined, dead = false, started = false;
    const start = () => { if (started || calm()) return; started = true; void scenes[scene]().then(async (m) => { if (dead || calm()) return; const stop = await m.default(section, { l, rtl: l === 'ar', t }); if (dead) stop(); else end = stop; }); };
    const see = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { see.disconnect(); wait = onFirstMove(start); } }, { rootMargin: `${near} 0px` });
    see.observe(section);
    const off = onMotionChange(() => { if (calm()) { end?.(); end = undefined; started = false; } else start(); });
    return () => { dead = true; see.disconnect(); wait?.(); off(); end?.(); };
  }, [scene, near, l, t]);
  return <span ref={ref} hidden />;
}
