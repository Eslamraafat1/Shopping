'use client';
import { useState } from 'react';
import { useT } from '@/lib/t';
import { Button, Field } from './kit';

export type FieldDef = { name: string; ar: string; en: string; type?: 'text' | 'number' | 'money' | 'percent' | 'select' | 'bool' | 'area' | 'time' | 'date' | 'email' | 'tel' | 'list'; options?: readonly (readonly [string, string])[]; hint?: string; optional?: boolean; min?: number; max?: number; ltr?: boolean; wide?: boolean };
type Values = Record<string, unknown>;
const pad = (n: number): string => String(n).padStart(2, '0');
/** People type pounds, percent and clock times; the server takes minor units, basis points and minutes. */
function show(f: FieldDef, v: unknown): string {
  if (v === null || v === undefined) return '';
  if (f.type === 'money' || f.type === 'percent') return String(Number(v) / 100);
  if (f.type === 'time') return `${pad(Math.floor(Number(v) / 60) % 24)}:${pad(Number(v) % 60)}`;
  return f.type === 'list' ? (v as string[]).join(', ') : String(v);
}
function read(f: FieldDef, v: string): unknown {
  if (v === '' && f.optional) return null;
  switch (f.type) {
    case 'money': case 'percent': return Math.round(Number(v) * 100);
    case 'number': return Number(v);
    case 'time': return Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5));
    case 'list': return v.split(',').map((x) => x.trim()).filter(Boolean);
    default: return v.trim();
  }
}
export function Form({ fields, value = {}, onSubmit, submit, busy = false, tone = 'primary', columns = 2 }: { fields: FieldDef[]; value?: Values; onSubmit: (v: Values) => void; submit: string; busy?: boolean; tone?: 'primary' | 'bad' | 'line'; columns?: 1 | 2 | 3 }) {
  const { l } = useT();
  const [text, setText] = useState(() => Object.fromEntries(fields.map((f) => [f.name, show(f, value[f.name] ?? (f.type === 'select' ? f.options?.[0]?.[0] : undefined))])));
  const [flags, setFlags] = useState(() => Object.fromEntries(fields.filter((f) => f.type === 'bool').map((f) => [f.name, Boolean(value[f.name])])));
  const put = (n: string, v: string): void => setText((x) => ({ ...x, [n]: v }));
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); onSubmit(Object.fromEntries(fields.map((f) => [f.name, f.type === 'bool' ? flags[f.name] : read(f, text[f.name] ?? '')]))); }}>
      <div className={`grid items-start gap-4 ${columns === 2 ? 'sm:grid-cols-2' : columns === 3 ? 'sm:grid-cols-2 xl:grid-cols-3' : ''}`}>
        {fields.map((f) => f.type === 'bool' ? <label key={f.name} className="flex min-h-11 items-center gap-3 self-end font-semibold"><input type="checkbox" checked={flags[f.name]} onChange={(e) => setFlags((x) => ({ ...x, [f.name]: e.target.checked }))} className="size-5 accent-(--aubergine)" />{f[l]}</label> : (
          <Field key={f.name} label={f[l]} hint={f.hint} className={f.wide || f.type === 'area' ? 'sm:col-span-full' : ''}>{(p) => {
            const c = { ...p, value: text[f.name] ?? '', required: !f.optional, onChange: (e: { target: { value: string } }) => put(f.name, e.target.value), ...(f.ltr ? { dir: 'ltr' as const } : {}) };
            if (f.type === 'select') return <select {...c}>{f.options?.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>;
            if (f.type === 'area') return <textarea {...c} rows={4} maxLength={f.max} minLength={f.min} />;
            if (f.type === 'money' || f.type === 'number' || f.type === 'percent') return <input {...c} type="number" inputMode="decimal" step={f.type === 'number' ? 'any' : '0.01'} min={f.min ?? 0} max={f.max} />;
            return <input {...c} type={f.type === 'list' ? 'text' : (f.type ?? 'text')} maxLength={f.type ? undefined : f.max} minLength={f.type ? undefined : f.min} />;
          }}</Field>))}
      </div>
      <Button type="submit" tone={tone} busy={busy} className="justify-self-start">{submit}</Button>
    </form>
  );
}
