'use client';
import type { ReactNode } from 'react';
import { Failed, Loading } from '@/components/ui/kit';
import type { Json } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import type { AdminRow, adminTables } from '@/server/operations';

export type Name = (typeof adminTables)[number];
export type Row<K extends Name> = Json<AdminRow<K>>;
export const useList = <K extends Name>(table: K) => useApi<{ items: Row<K>[] }>(`/admin/lists/${table}`);
/** Shows the rows once they are here, and the reason when they are not. */
export function List<K extends Name>({ table, children }: { table: K; children: (rows: Row<K>[]) => ReactNode }) {
  const q = useList(table);
  return q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : !q.data ? <Loading /> : <>{children(q.data.items)}</>;
}
export const Tabs = <V extends string>({ value, onChange, items, label }: { value: V; onChange: (v: V) => void; items: readonly (readonly [V, string])[]; label: string }) => (
  <div role="group" aria-label={label} className="mb-5 flex flex-wrap gap-x-6 gap-y-1 border-b-2 border-grout">{items.map(([v, name]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className={`-mb-0.5 min-h-11 border-b-4 px-1 font-display text-lg font-semibold ${v === value ? 'border-aubergine' : 'border-transparent text-ink-muted hover:text-ink'}`}>{name}</button>)}</div>
);
