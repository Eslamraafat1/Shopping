'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { num } from '@/lib/format';
import { useT } from '@/lib/t';
import { Empty, inputClass } from './kit';

export type Column<R> = { key: string; head: string; cell: (r: R) => ReactNode; sort?: (r: R) => string | number; end?: boolean; hide?: boolean };
/** A dense table on a desk, and a list of plates on a phone. `/` jumps to the filter. */
export function Table<R>({ rows, columns, id, search, onRow, empty, label, tools }: { rows: R[]; columns: Column<R>[]; id: (r: R) => string; search?: (r: R) => string; onRow?: (r: R) => void; empty: ReactNode; label: string; tools?: ReactNode }) {
  const { l, t } = useT(), [q, setQ] = useState(''), [sort, setSort] = useState<{ key: string; up: boolean } | null>(null), [limit, setLimit] = useState(50), box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const f = (e: KeyboardEvent): void => { if (e.key === '/' && !/input|textarea|select/i.test((e.target as HTMLElement).tagName)) { e.preventDefault(); box.current?.focus(); } };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, []);
  const by = columns.find((c) => c.key === sort?.key)?.sort;
  let shown = q && search ? rows.filter((r) => search(r).toLowerCase().includes(q.toLowerCase())) : rows;
  if (by) shown = [...shown].sort((a, b) => { const [x, y] = [by(a), by(b)]; return (x < y ? -1 : x > y ? 1 : 0) * (sort!.up ? 1 : -1); });
  return (
    <div className="grid gap-3">
      {search || tools ? <div className="flex flex-wrap items-end gap-3">{search ? <label className="min-w-40 flex-1 sm:max-w-xs"><span className="sr-only">{t('دوّر في الجدول', 'Filter the table')}</span><input ref={box} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('دوّر… (دوس /)', 'Filter… (press /)')} className={inputClass} /></label> : null}{tools}<p className="ms-auto text-sm text-ink-muted" aria-live="polite">{t(`${num(shown.length, l)} صف`, shown.length === 1 ? '1 row' : `${num(shown.length, l)} rows`)}</p></div> : null}
      {shown.length === 0 ? <div className="rounded-md border-2 border-grout bg-surface">{q ? <Empty title={t('مفيش حاجة بالكلام ده', 'Nothing matches')} /> : empty}</div> : (
        <div className="rounded-md border-2 border-grout bg-surface md:overflow-x-auto">
          <table className="w-full border-collapse text-start max-md:block" aria-label={label}>
            <thead className="max-md:sr-only"><tr>{columns.map((c) => <th key={c.key} scope="col" aria-sort={sort?.key === c.key ? (sort.up ? 'ascending' : 'descending') : undefined} className={`border-b-2 border-grout px-4 py-2.5 text-sm font-semibold text-ink-muted ${c.end ? 'text-end' : 'text-start'}`}>{c.sort ? <button type="button" onClick={() => setSort((s) => ({ key: c.key, up: s?.key === c.key ? !s.up : true }))} className="inline-flex items-center gap-1 hover:text-ink">{c.head}<span aria-hidden>{sort?.key === c.key ? (sort.up ? '▴' : '▾') : ''}</span></button> : c.head}</th>)}</tr></thead>
            <tbody className="max-md:block">{shown.slice(0, limit).map((r) => (
              <tr key={id(r)} onClick={onRow ? (e) => { if (!(e.target as HTMLElement).closest('a,button,input,select')) onRow(r); } : undefined} className={`border-b border-grout last:border-0 max-md:grid max-md:gap-1 max-md:p-4 ${onRow ? 'cursor-pointer hover:bg-grout/30' : ''}`}>
                {columns.map((c, i) => <td key={c.key} className={`tabular-nums max-md:flex max-md:justify-between max-md:gap-4 md:px-4 md:py-2.5 ${c.end ? 'md:text-end' : ''} ${c.hide ? 'max-md:hidden' : ''} ${i === 0 ? 'max-md:text-lg max-md:font-bold' : ''}`}>{i > 0 ? <span className="text-ink-muted md:hidden">{c.head}</span> : null}<span className="min-w-0">{c.cell(r)}</span></td>)}
              </tr>))}</tbody>
          </table>
        </div>)}
      {shown.length > limit ? <button type="button" onClick={() => setLimit((n) => n + 100)} className="justify-self-center rounded-md border-2 border-ink px-5 py-2 font-semibold">{t('ورّيني أكتر', 'Show more')}</button> : null}
    </div>
  );
}
