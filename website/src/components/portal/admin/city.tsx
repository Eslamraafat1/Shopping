'use client';
import { num } from '@/lib/format';
import { useT } from '@/lib/t';

export type CityArea = { id: string; nameAr: string; nameEn: string; lat: number; lng: number; waiting?: number; moving?: number; live?: boolean };
export type CityFlow = { from: string; to: string; n: number; color?: string; label?: string };
/** The city as a line map: trips are strokes, parcels are dots, and neither is ever a person. */
export function City({ areas, flows, label, onPick }: { areas: CityArea[]; flows: CityFlow[]; label: string; onPick?: (id: string) => void }) {
  const { l } = useT(), W = 1000, H = 640, pad = 90;
  if (areas.length === 0) return null;
  // Like any line map, the crowded centre is opened up and the far ends are pulled in: positions are spaced by rank more than by distance.
  const spread = (all: number[], v: number): number => { const s = [...all].sort((a, b) => a - b), rank = s.indexOf(v) / Math.max(1, s.length - 1), real = (v - s[0]!) / (s.at(-1)! - s[0]! || 1); return rank * 0.72 + real * 0.28; };
  const xs = areas.map((a) => a.lng), ys = areas.map((a) => a.lat);
  const at = (a: CityArea) => ({ x: pad + spread(xs, a.lng) * (W - pad * 2), y: pad / 1.5 + (1 - spread(ys, a.lat)) * (H - pad * 1.4) });
  const max = Math.max(1, ...flows.map((f) => f.n));
  return (
    <div className="overflow-x-auto" tabIndex={0} role="group" aria-label={label}>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="h-auto w-full min-w-[38rem]" style={{ direction: 'ltr' }}>
      {flows.map((f) => {
        const a = areas.find((x) => x.id === f.from), b = areas.find((x) => x.id === f.to);
        if (!a || !b || a === b) return null;
        const [p, q] = [at(a), at(b)], dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1, o = 7;
        // Each direction keeps to its own side, like a two-way track.
        const [ox, oy] = [(-dy / len) * o, (dx / len) * o], bend = Math.min(Math.abs(dx), Math.abs(dy)), m = { x: p.x + Math.sign(dx) * bend, y: p.y + Math.sign(dy) * bend };
        return <path key={`${f.from}-${f.to}`} d={`M${p.x + ox} ${p.y + oy}L${m.x + ox} ${m.y + oy}L${q.x + ox} ${q.y + oy}`} fill="none" stroke={f.color ?? 'var(--mango)'} strokeWidth={3 + (f.n / max) * 9} strokeLinecap="round" strokeLinejoin="round" opacity=".85"><title>{f.label ?? num(f.n, l)}</title></path>;
      })}
      {areas.map((a) => {
        const p = at(a), n = (a.waiting ?? 0) + (a.moving ?? 0);
        return (
          <g key={a.id} transform={`translate(${p.x} ${p.y})`} {...(onPick ? { onClick: () => onPick(a.id), style: { cursor: 'pointer' } } : {})}>
            <circle r={n ? 20 : 11} fill="var(--surface)" stroke={a.live === false ? 'var(--ink-muted)' : 'var(--ink)'} strokeWidth="6" />
            {n ? <><circle r="13" fill={a.waiting ? 'var(--mango)' : 'var(--sky)'} /><text y="6" textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--on-line)">{num(n, l)}</text></> : null}
            <text y={n ? -30 : -22} textAnchor="middle" fontSize="21" fontWeight="700" fill="var(--ink)" stroke="var(--surface)" strokeWidth="6" paintOrder="stroke" className="font-display">{l === 'ar' ? a.nameAr : a.nameEn}</text>
          </g>
        );
      })}
    </svg>
    </div>
  );
}
