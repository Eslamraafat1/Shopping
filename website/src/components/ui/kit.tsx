'use client';
import { LogoLoader } from '@/components/brand/logo';
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ComponentProps, type ReactNode } from 'react';
import { ApiError } from '@/lib/api';
import { explainError } from '@/lib/labels';
import { useT } from '@/lib/t';
import { Icon, type IconName } from './icon';

const tones = {
  primary: 'bg-aubergine text-on-aubergine hover:brightness-110', line: 'border-2 border-ink text-ink hover:bg-ink hover:text-bg', quiet: 'text-ink hover:bg-grout/60', bad: 'border-2 border-bad text-bad hover:bg-bad hover:text-surface',
} as const;
export function Button({ tone = 'primary', busy = false, icon, children, className = '', type = 'button', ...rest }: ComponentProps<'button'> & { tone?: keyof typeof tones; busy?: boolean; icon?: IconName }) {
  return (
    <button {...rest} type={type} disabled={rest.disabled || busy} aria-busy={busy || undefined} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 py-2 font-display font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${tones[tone]} ${className}`}>
      {busy ? <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" aria-hidden /> : icon ? <Icon name={icon} /> : null}{children}
    </button>
  );
}
export const inputClass = 'min-h-11 w-full rounded-md border-2 border-grout bg-surface px-3 py-2 text-ink placeholder:text-ink-muted/80 focus:border-aubergine focus:outline-none aria-[invalid=true]:border-bad';
export function Field({ label, hint, error, children, className = '' }: { label: string; hint?: string | undefined; error?: string | undefined; className?: string; children: (p: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true; className: string }) => ReactNode }) {
  const id = useId(), note = error ?? hint;
  return (
    <div className={`grid content-start gap-1.5 ${className}`}>
      <label htmlFor={id} className="font-semibold">{label}</label>
      {children({ id, className: inputClass, ...(note ? { 'aria-describedby': `${id}-note` } : {}), ...(error ? { 'aria-invalid': true as const } : {}) })}
      {note ? <p id={`${id}-note`} className={`text-sm ${error ? 'text-bad' : 'text-ink-muted'}`}>{note}</p> : null}
    </div>
  );
}
/** An enamel plate: flat, screwed on, with a thick line of colour on its leading edge. */
export function Panel({ title, action, children, line, className = '' }: { title?: ReactNode; action?: ReactNode; children: ReactNode; line?: 'mango' | 'sky' | 'pistachio' | 'aubergine' | 'bad'; className?: string }) {
  const edge = line ? { mango: 'border-s-8 border-s-mango', sky: 'border-s-8 border-s-sky', pistachio: 'border-s-8 border-s-pistachio', aubergine: 'border-s-8 border-s-aubergine', bad: 'border-s-8 border-s-bad' }[line] : '';
  return (
    <section className={`rounded-md border-2 border-grout bg-surface p-4 md:p-6 ${edge} ${className}`}>
      {title || action ? <header className="mb-4 flex flex-wrap items-center justify-between gap-3">{title ? <h2 className="text-xl font-bold">{title}</h2> : <span />}{action}</header> : null}
      {children}
    </section>
  );
}
export function Tag({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'ok' | 'warn' | 'bad' }) {
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap font-semibold ${{ plain: 'text-ink', ok: 'text-ok', warn: 'text-warn', bad: 'text-bad' }[tone]}`}><span className="size-2 rounded-full bg-current" aria-hidden />{children}</span>;
}
export const Code = ({ children }: { children: ReactNode }) => <bdi dir="ltr" className="font-mono text-[0.95em]">{children}</bdi>;
export const Skeleton = ({ className = 'h-24' }: { className?: string }) => <div className={`tiles animate-pulse rounded-md bg-surface motion-reduce:animate-none ${className}`} aria-hidden />;
export function Loading({ rows = 3 }: { rows?: number }) { const { t } = useT(); return <div role="status" aria-busy="true" className="grid gap-3"><span className="sr-only">{t('بنحمّل', 'Loading')}</span><LogoLoader className="mx-auto size-14" />{Array.from({ length: rows }, (_, i) => <Skeleton key={i} />)}</div>; }
/** An empty station: someone is on the bench, and nothing has come yet. */
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-3 py-10 text-center">
      <div aria-hidden className="relative h-32 w-52"><i className="absolute inset-x-0 bottom-0 h-2 rounded-full bg-mango" /><i className="absolute bottom-2 left-8 h-10 w-36 rounded-t-md border-x-8 border-t-8 border-ink" /><i className="absolute bottom-1 left-1/2 h-[7.6rem] w-[2.95rem] -translate-x-1/2 bg-[url(/images/cut-sit-c-168.webp)] bg-contain bg-bottom bg-no-repeat" /></div>
      <p className="font-display text-lg font-bold">{title}</p>{children ? <div className="max-w-md text-ink-muted">{children}</div> : null}
    </div>
  );
}
export function Failed({ error, retry }: { error: unknown; retry?: () => void }) {
  const { l, t } = useT();
  return <div role="alert" className="grid justify-items-start gap-3 rounded-md border-2 border-bad bg-surface p-5"><p className="font-semibold">{errorText(error, l)}</p>{retry ? <Button tone="line" onClick={retry}>{t('جرّب تاني', 'Try again')}</Button> : null}</div>;
}
export const errorText = (e: unknown, l: 'ar' | 'en'): string => (e instanceof ApiError ? explainError(e.code, e.details, l) : explainError('internal', null, l));

export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), { t } = useT(), id = useId();
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} aria-labelledby={id} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} className="m-auto w-[min(40rem,calc(100vw-2rem))] rounded-md border-2 border-ink bg-surface p-0 text-ink backdrop:bg-[#1a0b17]/70">
      <div className="grid gap-5 p-5 md:p-7">
        <header className="flex items-start justify-between gap-4"><h2 id={id} className="text-2xl font-bold">{title}</h2><button type="button" onClick={onClose} aria-label={t('اقفل', 'Close')} className="grid size-11 place-items-center rounded-md hover:bg-grout/60"><Icon name="close" /></button></header>
        {open ? children : null}
      </div>
    </dialog>
  );
}

type Toast = { id: number; text: string; bad: boolean };
let toasts: Toast[] = []; let nextId = 1; const heard = new Set<() => void>(); const none: Toast[] = [];
const change = (next: Toast[]): void => { toasts = next; heard.forEach((f) => f()); };
export function toast(text: string, bad = false): void { const id = nextId++; change([...toasts.slice(-2), { id, text, bad }]); setTimeout(() => change(toasts.filter((x) => x.id !== id)), bad ? 8000 : 4500); }
export function Toasts() {
  const all = useSyncExternalStore((f) => { heard.add(f); return () => heard.delete(f); }, () => toasts, () => none);
  return <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 grid justify-items-center gap-2 md:bottom-8">{all.map((x) => <p key={x.id} className={`pointer-events-auto rounded-md px-5 py-3 font-semibold ${x.bad ? 'bg-bad text-surface' : 'bg-ink text-bg'}`}>{x.text}</p>)}</div>;
}
export function CopyButton({ value, label }: { value: string; label: string }) {
  const { t } = useT(), [done, setDone] = useState(false);
  return <Button tone="line" icon={done ? 'check' : 'copy'} onClick={() => { void navigator.clipboard.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }); }}>{done ? t('اتنسخ', 'Copied') : label}</Button>;
}
export function Choice<V extends string | number>({ value, onChange, options, label }: { value: V; onChange: (v: V) => void; options: readonly (readonly [V, string])[]; label: string }) {
  const name = useId();
  return <fieldset className="flex flex-wrap gap-2"><legend className="mb-1.5 font-semibold">{label}</legend>{options.map(([v, text]) => <label key={v} className="cursor-pointer"><input type="radio" name={name} checked={v === value} onChange={() => onChange(v)} className="peer sr-only" /><span className="inline-flex min-h-11 items-center rounded-md border-2 border-grout px-4 peer-checked:border-ink peer-checked:bg-ink peer-checked:text-bg peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-aubergine">{text}</span></label>)}</fieldset>;
}
/** The browser's own file button cannot be translated, so this one is ours; the real input stays in place for keyboards and screen readers. */
export function FilePick({ id, onFile, photo = true, ...rest }: Omit<ComponentProps<"input">, "type" | "onChange" | "className"> & { onFile: (f: File | null) => void; photo?: boolean }) {
  const { t } = useT(), [name, setName] = useState('');
  return (
    <span className="relative flex items-center gap-3 rounded-md border-2 border-grout bg-surface p-1.5 focus-within:border-aubergine">
      <input {...rest} id={id} type="file" onChange={(e) => { const f = e.target.files?.[0] ?? null; setName(f?.name ?? ''); onFile(f); }} className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed" />
      <span aria-hidden className="inline-flex min-h-9 shrink-0 items-center gap-2 rounded-sm bg-ink px-3 font-semibold text-bg"><Icon name={photo ? 'camera' : 'upload'} dot="var(--mango)" />{photo ? t('اختار صورة', 'Choose a photo') : t('اختار ملف', 'Choose a file')}</span>
      <span aria-hidden className="min-w-0 truncate text-ink-muted">{name ? <bdi>{name}</bdi> : t('لسه مفيش', 'None yet')}</span>
    </span>
  );
}
