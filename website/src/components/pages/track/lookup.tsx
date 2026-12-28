'use client';
import { useState, useSyncExternalStore, type FormEvent } from 'react';
import { useRouter } from '@/i18n/navigation';
import { num } from '@/lib/format';
import { useT } from '@/lib/t';

const key = 'parcels', none = () => () => undefined; let cache: { raw: string | null; list: string[] } = { raw: null, list: [] }; const empty: string[] = [];
const recent = (): string[] => { try { const raw = localStorage.getItem(key); if (raw !== cache.raw) { const v: unknown = JSON.parse(raw ?? '[]'); cache = { raw, list: Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 5) : [] }; } return cache.list; } catch { return empty; } };
export function remember(code: string): void { try { localStorage.setItem(key, JSON.stringify([code, ...recent().filter((x) => x !== code)].slice(0, 5))); } catch { /* private mode */ } }
/** Twelve windows like the number on a train. One real input lies over them, so paste, autofill and screen readers all work. */
export function Lookup() {
  const { l, t } = useT(), router = useRouter(), last = useSyncExternalStore(none, recent, () => empty), [v, set] = useState(''), [bad, setBad] = useState(false), ok = /^[2-9A-Z]{12}$/.test(v);
  const go = (e: FormEvent) => { e.preventDefault(); if (ok) router.push(`/track/${v}`); else setBad(true); };
  return (
    <form onSubmit={go} noValidate className="grid gap-5">
      <label htmlFor="track-code" className="font-display text-2xl font-extrabold md:text-3xl">{t('كود التتبّع، ١٢ حرف ورقم', 'Tracking code, 12 letters and digits')}</label>
      <div dir="ltr" className="group relative"><div aria-hidden className="grid grid-cols-6 gap-1.5 md:grid-cols-[repeat(6,1fr)_0rem_repeat(6,1fr)] md:gap-2">{Array.from({ length: 12 }, (_, i) => <span key={i} className={`grid h-16 place-items-center border-[5px] border-[#2b0f25] font-mono text-4xl font-bold md:h-28 md:text-6xl ${v[i] ? 'bg-[#2b0f25] text-[#ffb945]' : i === v.length ? 'bg-white group-focus-within:shadow-[inset_0_-10px_#ffa91f]' : 'bg-white/70'} ${i === 6 ? 'md:col-start-8' : ''}`}><span key={v[i]} className="track-char">{v[i]}</span></span>)}</div>
        <input id="track-code" value={v} onChange={(e) => { set(e.target.value.toUpperCase().replace(/[^2-9A-Z]/g, '').slice(0, 12)); setBad(false); }} autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-invalid={bad} aria-describedby={bad ? 'track-bad' : undefined} className="absolute inset-0 size-full cursor-text bg-transparent text-transparent caret-transparent outline-offset-4" /></div>
      {bad ? <p id="track-bad" role="alert" className="max-w-xl border-s-8 border-bad bg-white px-4 py-2 text-lg font-semibold text-[#2b0f25]">{t(`الكود ناقص: مكتوب ${num(v.length, l)} من ١٢. هتلاقيه في رسالة البراند.`, `The code is incomplete: ${v.length} of 12. You will find it in the shop’s message.`)}</p> : null}
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3"><button type="submit" className="go relative min-h-16 rounded-full bg-[#2b0f25] ps-14 pe-9 font-display text-xl font-bold text-white md:text-2xl"><span aria-hidden className="go-dot" />{t('فين طردي؟', 'Where is my parcel?')}</button>
        {last.length ? <p className="flex flex-wrap items-center gap-x-4 text-lg"><span className="font-semibold">{t('آخر حاجة تابعتها:', 'You last followed:')}</span>{last.map((x) => <button key={x} type="button" onClick={() => router.push(`/track/${x}`)} className="min-h-11 font-mono font-bold underline underline-offset-4"><bdi dir="ltr">{x}</bdi></button>)}</p> : null}</div>
    </form>
  );
}
