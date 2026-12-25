'use client';
import { useState } from 'react';
import { useGet } from '@/lib/use-get';
import { useT } from '@/lib/t';

const soon = (): string => new Date(Date.now() + 30 * 3_600_000).toISOString().slice(0, 19) + 'Z';
/** A real call to the public API. The parcel leaves your side, turns round at ours, and comes back with the true answer. */
export function Travel() {
  const { l, t } = useT(), { data } = useGet<{ items: { id: string; nameAr: string; nameEn: string }[] }>('/points'), points = data?.items ?? [], [from, setFrom] = useState('meet-downtown'), [to, setTo] = useState('meet-maadi'), [size, setSize] = useState('M'), [go, setGo] = useState<'rest' | 'out' | 'back'>('rest'), [at, setAt] = useState('…'), [answer, setAnswer] = useState<{ status: number; ms: number; body: string } | null>(null);
  const path = `/api/v1/promise?from=${from}&to=${to}&size=${size}&deadline=${at}`;
  const send = async () => {
    const next = soon(), url = `/api/v1/promise?from=${from}&to=${to}&size=${size}&deadline=${next}`; setAt(next); setAnswer(null); setGo('out');
    const began = performance.now();
    try { const [r] = await Promise.all([fetch(url).then(async (x) => ({ status: x.status, body: JSON.stringify(await x.json(), null, 2), ms: Math.round(performance.now() - began) })), new Promise((f) => setTimeout(f, 800))]); setGo('back'); setTimeout(() => setAnswer(r), 700); }
    catch { setGo('back'); setAnswer({ status: 0, ms: 0, body: t('الطلب ماوصلش. راجع النت وجرّب تاني.', 'The request did not arrive. Check your connection and try again.') }); }
  };
  const pick = 'min-h-14 w-full border-[5px] border-[#2b0f25] bg-white px-3 text-lg font-semibold text-[#2b0f25]';
  return (
    <div className="grid gap-8">
      <form className="grid gap-4 md:grid-cols-[1fr_1fr_8rem_auto] md:items-end" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        {([['from', t('من', 'From'), from, setFrom], ['to', t('لـ', 'To'), to, setTo]] as const).map(([id, n, v, set]) => <label key={id} className="font-display text-xl font-bold">{n}<select value={v} onChange={(e) => set(e.target.value)} className={pick}>{points.length ? points.map((p) => <option key={p.id} value={p.id}>{l === 'ar' ? p.nameAr : p.nameEn}</option>) : <option value={v}>{v}</option>}</select></label>)}
        <label className="font-display text-xl font-bold">{t('الحجم', 'Size')}<select value={size} onChange={(e) => setSize(e.target.value)} className={pick}>{['S', 'M', 'L'].map((x) => <option key={x}>{x}</option>)}</select></label>
        <button type="submit" disabled={go === 'out'} className="min-h-14 rounded-full bg-[#2b0f25] px-9 font-display text-xl font-bold text-white disabled:opacity-70">{t('ابعت الطلب', 'Send the request')}</button>
      </form>
      <div dir="ltr" className="grid overflow-clip border-[8px] border-[#2b0f25] bg-[#1c0a18] text-white lg:grid-cols-[1fr_auto_1fr]">
        <div className="min-w-0 p-5 md:p-8"><p className="font-mono text-sm text-[#ffc874]">{t('عندك', 'Your side')}</p><pre tabIndex={0} aria-label={t('نص الطلب', 'The request')} className="mt-3 overflow-x-auto pb-2 font-mono text-base leading-loose md:text-lg"><b className="text-[#ffa91f]">GET</b> {path.split(/(?=[?&])/).map((x, i) => <span key={i} className="block">{i ? '  ' : ''}{x}</span>)}</pre></div>
        <div className="travel relative min-h-20 min-w-24 lg:min-h-0 lg:w-52" data-go={go} aria-hidden><i className="absolute bg-[#ffa91f] max-lg:inset-y-0 max-lg:left-1/2 max-lg:w-4 max-lg:-ml-2 lg:inset-x-0 lg:top-1/2 lg:-mt-2 lg:h-4" /><span className="travel-box"><svg viewBox="0 0 60 60" className="size-full"><path d="M6 14h48v40H6z" fill="#d79a56" stroke="#2b0f25" strokeWidth="5" /><path d="M24 14h12v40H24z" fill="#ffa91f" /><path d="M6 14h48" stroke="#2b0f25" strokeWidth="5" /></svg></span></div>
        <div className="min-w-0 bg-[#2b0f25] p-5 md:p-8" aria-live="polite"><p className="font-mono text-sm text-[#a4cf3f]">{answer ? (answer.status ? `HTTP ${answer.status} · ${answer.ms} ms` : t('مفيش رد', 'No answer')) : t('عندنا', 'Our side')}</p><pre className="mt-3 min-h-40 overflow-x-auto whitespace-pre-wrap break-words font-mono text-base leading-loose md:text-lg">{answer ? answer.body : go === 'rest' ? t('الرد الحقيقي هيظهر هنا', 'The real answer appears here') : '…'}</pre></div>
      </div>
    </div>
  );
}
export function Code({ children, label }: { children: string; label: string }) {
  const { t } = useT(), [done, setDone] = useState(false);
  return <figure className="min-w-0 border-[6px] border-[#2b0f25] bg-[#1c0a18] text-white"><figcaption className="flex min-h-12 items-center justify-between gap-3 border-b-4 border-[#4a2741] ps-4 font-semibold"><span>{label}</span><button type="button" className="min-h-12 px-4 underline underline-offset-4" onClick={() => void navigator.clipboard.writeText(children).then(() => { setDone(true); setTimeout(() => setDone(false), 1800); })}><span aria-live="polite">{done ? t('اتنسخ', 'Copied') : t('انسخ', 'Copy')}</span></button></figcaption><pre dir="ltr" tabIndex={0} aria-label={label} className="overflow-x-auto p-4 font-mono text-sm leading-relaxed md:p-6 md:text-base">{children}</pre></figure>;
}
