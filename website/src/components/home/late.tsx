'use client';
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';

const tools = { trip: () => import('./trip/tool'), studio: () => import('./name/studio'), junction: () => import('./junction/board'), weave: () => import('./weave/loom'), fare: () => import('./fare/bus'), last: () => import('./last/finale') } satisfies Record<string, () => Promise<{ default: ComponentType }>>;
/** Shows the server's version until the visitor is near, then swaps in the working one at the same size. */
export function Late({ tool, children }: { tool: keyof typeof tools; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), [Tool, set] = useState<ComponentType | null>(null);
  useEffect(() => {
    const el = ref.current; if (!el || Tool) return; const load = () => { see.disconnect(); void tools[tool]().then((m) => set(() => m.default)); };
    const see = new IntersectionObserver(([e]) => { if (e?.isIntersecting) load(); }, { rootMargin: '700px 0px' }); see.observe(el); el.addEventListener('focusin', load, { once: true }); return () => { see.disconnect(); el.removeEventListener('focusin', load); };
  }, [tool, Tool]);
  return <div ref={ref} className="contents-ish">{Tool ? <Tool /> : children}</div>;
}
