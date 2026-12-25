'use client';
import { stateLabel } from '@/lib/labels';
import { useT } from '@/lib/t';

const place: Record<string, number> = { draft: 0, confirmed: 0, matching: 0.5, matched: 1, sealed: 1.5, picked_up: 2, in_transit: 2.5, ready_for_handover: 3, rescheduled: 3, handover_failed: 3, delivered: 4, settled: 4, returning: 1.5, returned: 0, incident: 2, cancelled: 0 };
const bad = ['handover_failed', 'incident', 'cancelled'], done = ['delivered', 'settled'];

/** The parcel's whole journey as one line with its dot on it. */
export function StateLine({ state, big = false }: { state: string; big?: boolean }) {
  const { l } = useT(), at = place[state] ?? 0, x = 8 + at * 36;
  const colour = bad.includes(state) ? 'var(--bad)' : done.includes(state) ? 'var(--ok)' : 'var(--aubergine)';
  return (
    <span className={`inline-flex items-center gap-3 ${big ? 'flex-wrap' : ''}`}>
      <svg viewBox="0 0 160 16" className={`rtl:-scale-x-100 ${big ? 'w-full max-w-md' : 'hidden w-24 sm:block'}`} fill="none" aria-hidden>
        <path d="M8 8H152" stroke="var(--grout)" strokeWidth="5" strokeLinecap="round" />
        <path d={`M8 8H${x}`} stroke={colour} strokeWidth="5" strokeLinecap="round" className="transition-[d] duration-500" />
        {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={8 + i * 36} cy="8" r="4" fill="var(--surface)" stroke={i <= at ? colour : 'var(--grout)'} strokeWidth="2.5" />)}
        <circle cx={x} cy="8" r="6" fill={bad.includes(state) ? 'var(--bad)' : 'var(--mango)'} stroke="var(--surface)" strokeWidth="1.5" className="transition-[cx] duration-500" />
      </svg>
      <span className={`font-semibold ${big ? 'text-2xl font-bold' : 'whitespace-nowrap'} ${bad.includes(state) ? 'text-bad' : done.includes(state) ? 'text-ok' : ''}`}>{stateLabel(state, l)}</span>
    </span>
  );
}
