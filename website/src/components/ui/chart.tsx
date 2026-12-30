'use client';
import { useState, type CSSProperties } from 'react';
import { num } from '@/lib/format';
import { useT } from '@/lib/t';

/** Thirty platforms, one for each day. Days without parcels keep their place, so a quiet week looks quiet. */
export function Days({ items, label, color = 'sky', format }: { items: { day: string; n: number }[]; label: string; color?: 'sky' | 'mango' | 'pistachio' | 'aubergine'; format?: (n: number) => string }) {
  const { l, t } = useT(), [at, setAt] = useState<number | null>(null), say = format ?? ((n: number) => num(n, l));
  const by = new Map(items.map((x) => [x.day, x.n]));
  const end = new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })).getTime();
  const days = Array.from({ length: 30 }, (_, i) => new Date(end - (29 - i) * 86_400_000).toISOString().slice(0, 10)).map((day) => ({ day, n: by.get(day) ?? 0 }));
  const max = Math.max(1, ...days.map((d) => d.n)), total = days.reduce((s, d) => s + d.n, 0);
  const text = (d: string): string => new Intl.DateTimeFormat(l === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(d));
  return (
    <figure>
      <figcaption className="mb-3 flex items-baseline justify-between gap-4"><span className="font-semibold">{label}{at === null ? null : <span className="font-normal text-ink-muted">{t('، ', ', ')}{text(days[at]!.day)}</span>}</span><b className="font-display text-3xl font-extrabold tabular-nums">{say(at === null ? total : days[at]!.n)}</b></figcaption>
      <div role="img" aria-label={`${label}: ${say(total)}. ${t('أعلى يوم', 'Busiest day')}: ${say(max)}`} onPointerLeave={() => setAt(null)} className="flex h-32 items-end gap-0.5 border-b-4 border-grout">
        {days.map((d, i) => <span key={d.day} onPointerEnter={() => setAt(i)} className="flex h-full flex-1 items-end hover:bg-grout/50"><span className="chart-up w-full rounded-t-sm" style={{ '--i': i, height: d.n ? `${Math.max(4, (d.n / max) * 100)}%` : '2px', background: d.n ? `var(--${color})` : 'var(--grout)' } as CSSProperties} /></span>)}
      </div>
      <p className="mt-1 flex justify-between text-xs text-ink-muted"><span>{text(days[0]!.day)}</span><span>{text(days[29]!.day)}</span></p>
    </figure>
  );
}
export function Bars({ items, color = 'mango', format }: { items: { name: string; n: number }[]; color?: 'sky' | 'mango' | 'pistachio' | 'aubergine'; format?: (n: number) => string }) {
  const { l } = useT(), max = Math.max(1, ...items.map((x) => x.n));
  return <ul className="grid gap-2">{items.map((x) => <li key={x.name} className="grid grid-cols-[minmax(6rem,10rem)_1fr_auto] items-center gap-3 text-sm"><span className="truncate">{x.name}</span><span className="h-3 rounded-full bg-bg"><span className="chart-along block h-full rounded-full" style={{ width: `${(x.n / max) * 100}%`, background: `var(--${color})` }} /></span><b className="tabular-nums">{format ? format(x.n) : num(x.n, l)}</b></li>)}</ul>;
}
export function Figure({ n, label, tone }: { n: string; label: string; tone?: 'ok' | 'warn' | 'bad' }) {
  return <div className="grid"><dt className="order-2 text-sm text-ink-muted">{label}</dt><dd className={`font-display text-4xl font-extrabold leading-none tabular-nums ${tone ? { ok: 'text-ok', warn: 'text-warn', bad: 'text-bad' }[tone] : ''}`}>{n}</dd></div>;
}
