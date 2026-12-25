/** Fifteen lines, one for each stop on this page. Side by side around the curve they are the body of ب. */
export const BOX = [1200, 700] as const, LAND = [600, 628] as const;
export const lineHues = ['#6a1b52', '#ffa91f', '#1fa9d6', '#a3cb4b', '#d85a9c'];
export const offsets = Array.from({ length: 15 }, (_, i) => (i - 7) * 6);
export const body = (o: number): string => { const r = 120 + o; return `M${400 - o} 226V${390}A${r} ${r} 0 0 0 520 ${510 + o}H680A${r} ${r} 0 0 0 ${800 + o} 390V226`; };
/** The way in on one side: along the edge of the city, a 45° turn, then down into the curve. */
export const arm = (o: number, right: boolean): string => { const y = 216 - (42 - o) * 2.1, x = 400 - o, f = (v: number) => (right ? 1200 - v : v); return `M${f(-900)} ${y - 50}H${f(x - 50)}L${f(x)} ${y}V228`; };
export function Art({ className = '' }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${BOX[0]} ${BOX[1]}`} className={`overflow-visible ${className}`} fill="none" strokeWidth="6.6" strokeLinejoin="round" aria-hidden>
      {offsets.map((o, i) => <g key={o} stroke={i % 5 === 0 ? 'var(--aubergine)' : lineHues[i % 5]}><path data-arm d={arm(o, false)} pathLength="1" /><path data-arm d={arm(o, true)} pathLength="1" /><path data-body d={body(o)} pathLength="1" /></g>)}
    </svg>
  );
}
