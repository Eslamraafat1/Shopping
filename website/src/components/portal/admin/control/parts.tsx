'use client';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Icon, type IconName } from '@/components/ui/icon';
import { Code } from '@/components/ui/kit';
import { Link } from '@/i18n/navigation';
import { digits, num, time } from '@/lib/format';
import { stateLabel } from '@/lib/labels';
import { useT } from '@/lib/t';

/** The station's own board: every character sits on a flap, and only the ones that change turn over. */
export function Flaps({ text, className = '' }: { text: string; className?: string }) {
  return <span dir="ltr" className={`inline-flex gap-[3px] ${className}`}><span className="sr-only">{text}</span>{[...text].map((c, i, all) => <span key={all.length - i} aria-hidden className="flap"><AnimatePresence initial={false} mode="popLayout"><motion.span key={c} initial={{ rotateX: -90 }} animate={{ rotateX: 0 }} exit={{ rotateX: 90 }} transition={{ duration: 0.28, delay: i * 0.05 }} className="block">{c}</motion.span></AnimatePresence></span>)}</span>;
}
/** One line of the board. The number stays on the leading side, whatever the language. */
export function BoardRow({ n, unit, label, href, light }: { n: string; unit?: string; label: string; href?: string; light?: 'go' | 'wait' | 'stop' }) {
  const inside = <><span className="flex items-center gap-3">{light ? <i aria-hidden className="size-3 rounded-full" style={{ background: { go: '#b9dd6a', wait: '#ffb945', stop: '#ff9aa2' }[light] }} /> : null}<span className="text-base md:text-lg">{label}</span></span><span className="flex items-center gap-2"><Flaps text={n} />{unit ? <span className="text-sm">{unit}</span> : null}{href ? <Icon name="arrow" className="size-4" /> : null}</span></>;
  const c = 'flex min-h-14 items-center justify-between gap-3 border-b border-[#fbf1f7]/20 py-2';
  return href ? <Link href={href} className={`${c} hover:bg-[#fbf1f7]/10`}>{inside}</Link> : <div className={c}>{inside}</div>;
}

type Hour = { h: number; made: number; done: number; trips: number };
const R = 150, ray = (h: number, r: number): [number, number] => { const a = ((h - 6) / 24) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; };
/** The day as the station clock: midnight on top, one ray an hour. New parcels grow outwards, arrivals inwards. */
export function DayClock({ hours }: { hours: Hour[] }) {
  const { l, t } = useT(), [at, setAt] = useState<number | null>(null), [now, setNow] = useState<number | null>(null), top = Math.max(1, ...hours.flatMap((x) => [x.made, x.done])), sum = (k: 'made' | 'done' | 'trips') => hours.reduce((n, x) => n + x[k], 0), one = at === null ? null : hours[at]!;
  useEffect(() => { const tick = (): void => { const [h, m] = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Africa/Cairo' }).format(new Date()).split(':').map(Number) as [number, number]; setNow(h + m / 60); }; const first = setTimeout(tick), id = setInterval(tick, 30_000); return () => { clearTimeout(first); clearInterval(id); }; }, []);
  const seg = (h: number, from: number, to: number): string => { const [a, b] = ray(h + 0.5, from), [c, d] = ray(h + 0.5, to); return `M${a} ${b}L${c} ${d}`; };
  const hourName = (h: number): string => `${digits(String(h).padStart(2, '0'), l)}:${digits('00', l)}`;
  return (
    <div className="grid items-center gap-5 sm:grid-cols-[minmax(0,1.3fr)_1fr]">
      <svg viewBox="-215 -215 430 430" className="mx-auto w-full max-w-[25rem]" style={{ direction: 'ltr' }} role="img" aria-label={t(`آخر ٢٤ ساعة: ${num(sum('made'), l)} شحنة جديدة و${num(sum('done'), l)} وصلت`, `Last 24 hours: ${sum('made')} new parcels, ${sum('done')} arrived`)} onPointerLeave={() => setAt(null)}>
        <circle r={R - 32} fill="none" stroke="var(--grout)" strokeWidth="2" />
        {hours.map((x) => <g key={x.h} onPointerEnter={() => setAt(x.h)}>
          <path d={(() => { const [a, b] = ray(x.h, 60), [c, d] = ray(x.h, 200), [e, f] = ray(x.h + 1, 200), [g, h] = ray(x.h + 1, 60); return `M${a} ${b}L${c} ${d}A200 200 0 0 1 ${e} ${f}L${g} ${h}Z`; })()} fill={at === x.h ? 'var(--grout)' : 'transparent'} opacity=".6" />
          {x.made ? <path d={seg(x.h, R - 28, R - 28 + 8 + (x.made / top) * 62)} stroke="var(--clock-made)" strokeWidth="13" strokeLinecap="round" className="ray" style={{ '--i': x.h } as CSSProperties} /> : null}
          {x.done ? <path d={seg(x.h, R - 38, R - 38 - 6 - (x.done / top) * 38)} stroke="var(--clock-done)" strokeWidth="9" strokeLinecap="round" className="ray" style={{ '--i': x.h } as CSSProperties} /> : null}
        </g>)}
        {[0, 6, 12, 18].map((h) => { const [x, y] = ray(h, 206); return <text key={h} x={x} y={y + 5} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--ink-muted)">{digits(h, l)}</text>; })}
        {now === null ? null : <g style={{ transform: `rotate(${(now / 24) * 360}deg)`, transition: 'transform 1s' }}><path d={`M0 0V${-(R - 26)}`} stroke="var(--bad)" strokeWidth="4" strokeLinecap="round" /><circle r="9" fill="var(--bad)" /></g>}
      </svg>
      <div aria-live="polite">
        <p className="font-display text-2xl font-extrabold">{one ? t(`الساعة ${hourName(one.h)}`, `At ${hourName(one.h)}`) : t('اليوم كله', 'The whole day')}</p>
        <dl className="mt-3 grid gap-3">{([['made', t('شحنة جديدة', 'new parcels'), 'var(--clock-made)'], ['done', t('وصلت', 'arrived'), 'var(--clock-done)'], ['trips', t('مشوار جاي', 'trips coming'), null]] as const).map(([k, label, c]) => <div key={k} className="flex items-baseline gap-3"><dd className="min-w-12 font-display text-3xl font-extrabold leading-none tabular-nums">{num(one ? one[k] : sum(k), l)}</dd><dt className="flex items-center gap-2 text-ink-muted">{c ? <i aria-hidden className="size-3 rounded-full" style={{ background: c }} /> : null}{label}</dt></div>)}</dl>
        <label className="mt-4 block text-sm text-ink-muted">{t('شوف ساعة معيّنة', 'Look at one hour')}<input type="range" min={0} max={23} value={at ?? 12} onChange={(e) => setAt(Number(e.target.value))} onBlur={() => setAt(null)} className="mt-1 block w-full accent-(--aubergine)" /></label>
      </div>
    </div>
  );
}

type Move = { id: string; state: string; at: string; code: string; company: string; areaId: string };
const look = (s: string): [IconName, string] => (['delivered', 'settled'].includes(s) ? ['check', 'var(--pistachio)'] : ['incident', 'handover_failed'].includes(s) ? ['alert', 'var(--bad)'] : ['picked_up', 'in_transit', 'ready_for_handover'].includes(s) ? ['line', 'var(--sky)'] : ['parcel', 'var(--mango)']);
/** What just happened, newest on top. A new movement slides in as it is recorded. */
export function Feed({ events, area }: { events: Move[]; area: (id: string) => string }) {
  const { l, t } = useT();
  return (
    <ol className="relative grid before:absolute before:inset-y-4 before:start-[1.2rem] before:w-1.5 before:rounded-full before:bg-grout"><AnimatePresence initial={false}>{events.slice(0, 12).map((e) => { const [icon, c] = look(e.state); return (
      <motion.li key={e.id} layout initial={{ opacity: 0, y: -28 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 30 }} className="relative flex items-center gap-4 py-2">
        <span className="z-10 grid size-10 shrink-0 place-items-center rounded-full border-4 border-surface text-on-line" style={{ background: c, ...(c === 'var(--bad)' ? { color: 'var(--surface)' } : {}) }}><Icon name={icon} className="size-4" dot="currentColor" /></span>
        <span className="min-w-0 flex-1"><b>{stateLabel(e.state, l)}</b><span className="block truncate text-sm text-ink-muted">{e.company}{t('، رايحة ', ', to ')}{area(e.areaId)}</span></span>
        <span className="shrink-0 text-end text-sm"><Code>{e.code}</Code><span className="block text-ink-muted">{time(e.at, l)}</span></span>
      </motion.li>); })}</AnimatePresence></ol>
  );
}

const stops: [string[], string, string][] = [[['draft', 'confirmed'], 'بتتجهّز', 'Getting ready'], [['matching', 'matched'], 'بندوّر على مشوار', 'Finding a trip'], [['sealed', 'picked_up', 'in_transit'], 'في السكة', 'On the way'], [['ready_for_handover', 'rescheduled'], 'مستنية المستلم', 'Waiting for the buyer'], [['delivered', 'settled'], 'وصلت', 'Arrived'], [['handover_failed', 'returning', 'returned', 'incident', 'cancelled'], 'مشكلة أو مرتجع', 'Trouble or return']];
/** Every parcel stands at one of six stops. The circle grows with how many are there. */
export function StateMap({ states }: { states: Record<string, number> }) {
  const { l, t } = useT(), sum = stops.map(([keys]) => keys.reduce((n, k) => n + (states[k] ?? 0), 0)), top = Math.max(1, ...sum);
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t('الشحنات على الخط', 'Parcels along the line')}><ol className="line-map relative grid min-w-[42rem] grid-cols-6">{stops.map(([keys, ar, en], i) => { const n = sum[i]!, d = 3.2 + Math.sqrt(n / top) * 3.6, bad = i === 5; return (
      <li key={ar} className="group relative grid justify-items-center gap-3 text-center" title={keys.filter((k) => states[k]).map((k) => `${stateLabel(k, l)}: ${num(states[k]!, l)}`).join('\n')}>
        <span className="z-10 grid h-28 place-items-center"><motion.span animate={{ width: `${d}rem`, height: `${d}rem` }} initial={false} transition={{ type: 'spring', stiffness: 160, damping: 20 }} className={`grid place-items-center rounded-full border-[6px] font-display text-2xl font-extrabold tabular-nums ${bad ? 'border-bad bg-surface text-ink' : 'border-ink bg-mango text-on-line'}`}>{num(n, l)}</motion.span></span>
        <span className="px-1 font-semibold leading-snug">{t(ar, en)}</span>
      </li>); })}<li aria-hidden className="line-rider" /></ol></div>
  );
}
/** A block of the control room. */
export function Block({ title, children, action, className = '' }: { title: string; children: ReactNode; action?: ReactNode; className?: string }) {
  return <section className={`rounded-xl bg-surface p-5 md:p-7 ${className}`}><header className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-extrabold">{title}</h2>{action}</header>{children}</section>;
}
/** Remembers something on this device only. */
export function useKept<V>(key: string, start: V): [V, (v: V) => void] {
  const [v, setV] = useState(start), first = useRef(true);
  useEffect(() => { if (!first.current) return; first.current = false; const id = setTimeout(() => { try { const s = localStorage.getItem(key); if (s) setV(JSON.parse(s) as V); } catch { /* private mode */ } }); return () => clearTimeout(id); }, [key]);
  return [v, (x) => { setV(x); try { localStorage.setItem(key, JSON.stringify(x)); } catch { /* private mode */ } }];
}
