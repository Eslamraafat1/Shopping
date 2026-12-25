'use client';
import { useEffect, useId, useMemo, useState } from 'react';
import { Icon } from '@/components/ui/icon';
import { Button, errorText, inputClass } from '@/components/ui/kit';
import LineMap from '@/components/ui/line-map';
import type { TripInput } from '@/contract/trips';
import { describeReason, type Reason } from '@/engines/matching';
import { api } from '@/lib/api';
import { money, num, weekdays } from '@/lib/format';
import { categoryLabel, sizeShort } from '@/lib/labels';
import { leave } from '@/lib/leave';

import { useT } from '@/lib/t';
import { note } from '../visit';
import { useNetwork } from './use-network';

interface Estimate { stops: { pointId: string; minute: number }[]; samples: { fromPointId: string; toPointId: string; category: string; size: 'S' | 'M'; payout: number; addedMinutes: number; reasons: Reason[] }[]; typicalPayout: number; monthly: number; assumptions: { tripsPerMonth: number; parcelsPerTrip: number; tripsWithParcelBp: number } }

export default function TripTool() {
  const { l, t } = useT(), id = useId(), net = useNetwork(), [from, setFrom] = useState(''), [to, setTo] = useState(''), [days, setDays] = useState([0, 1, 2, 3, 4]), [at, setAt] = useState('08:00'), [detour, setDetour] = useState(10), [each, setEach] = useState(1), [got, setGot] = useState<Estimate | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const name = (p: { nameAr: string; nameEn: string } | undefined) => (p ? (l === 'ar' ? p.nameAr : p.nameEn) : ''), byId = useMemo(() => new Map(net.points.map((p) => [p.id, p])), [net.points]);
  // Start with a trip that exists, so the map is alive before anything is typed.
  const a = from || net.points.find((p) => p.nameEn.includes('Maadi'))?.id || net.points[0]?.id || '', b = to || net.points.find((p) => p.nameEn.includes('Dokki') && p.id !== a)?.id || net.points.find((p) => p.id !== a && p.areaId !== byId.get(a)?.areaId)?.id || '';
  const same = a === b, dayKey = days.join();
  useEffect(() => {
    if (!a || !b || same || !dayKey || !/^\d\d:\d\d$/.test(at)) return; let dead = false;
    const timer = setTimeout(() => { setBusy(true); api<Estimate>('POST', '/estimate', { fromPointId: a, toPointId: b, days: dayKey.split(',').map(Number), departsAt: at, detourLimitMin: detour, parcelsPerTrip: each }).then((r) => { if (!dead) { setGot(r); setError(''); } }).catch((e: unknown) => { if (!dead) setError(errorText(e, l)); }).finally(() => { if (!dead) setBusy(false); }); }, 280);
    return () => { dead = true; clearTimeout(timer); };
  }, [a, b, same, dayKey, at, detour, each, l]);
  const save = async () => {
    setBusy(true);
    try { const trip: TripInput = { fromPointId: a, toPointId: b, transportMode: 'mixed', days, departsAt: at, detourLimitMin: detour }; const r = await api<{ token: string }>('POST', '/drafts', { kind: 'trip', data: trip }); leave(`/${l}/sign-in?draft=${r.token}`); } catch (e) { setError(errorText(e, l)); setBusy(false); }
  };
  const pick = (set: (v: string) => void, other: string) => (v: string) => { set(v); const p = byId.get(v), q = byId.get(other); if (p && q) note({ from: { ar: (set === setFrom ? p : q).nameAr, en: (set === setFrom ? p : q).nameEn }, to: { ar: (set === setFrom ? q : p).nameAr, en: (set === setFrom ? q : p).nameEn } }); };
  const options = net.areas.map((x) => ({ x, ps: net.points.filter((p) => p.areaId === x.id) })).filter((x) => x.ps.length).map(({ x, ps }) => <optgroup key={x.id} label={name(x)}>{ps.map((p) => <option key={p.id} value={p.id}>{name(p)}</option>)}</optgroup>);
  const line = (got && !same ? got.stops : []).flatMap((s) => { const p = byId.get(s.pointId); return p ? [p] : []; }), ends = [byId.get(a), byId.get(b)].filter((p) => !!p), dots = got && !same ? [...new Set(got.samples.map((s) => s.fromPointId))].filter((x) => x !== a && x !== b).flatMap((x) => { const p = byId.get(x); return p ? [p] : []; }) : [];
  return (
    <div className="mt-10 grid min-h-[48rem] lg:min-h-[44rem] lg:grid-cols-[25rem_1fr]">
      <form onSubmit={(e) => { e.preventDefault(); void save(); }} className="relative z-10 grid content-start gap-5 border-t-2 border-grout bg-surface p-4 md:p-8 lg:border-e-2">
        {net.failed ? <p role="alert" className="font-semibold text-bad">{t('ما قدرناش نجيب النقط دلوقتي. جرّب بعد شوية.', 'We could not load the points. Try again shortly.')}</p> : null}
        <div className="relative grid gap-3 ps-9 before:absolute before:inset-y-10 before:start-[0.6rem] before:w-2 before:rounded-full before:bg-mango">
          {([['from', t('من', 'From'), a, pick(setFrom, b)], ['to', t('لحد', 'To'), b, pick(setTo, a)]] as const).map(([k, text, v, set]) => <div key={k} className="relative grid gap-1 before:absolute before:-start-9 before:bottom-2.5 before:size-7 before:rounded-full before:border-[6px] before:border-ink before:bg-surface"><label htmlFor={`${id}-${k}`} className="font-semibold">{text}</label><select id={`${id}-${k}`} value={v} disabled={!net.points.length} onChange={(e) => set(e.target.value)} className={inputClass}>{options}</select></div>)}
        </div>
        {same ? <p role="alert" className="font-semibold text-bad">{t('اختار نقطتين مختلفتين.', 'Pick two different points.')}</p> : null}
        <fieldset><legend className="mb-1.5 font-semibold">{t('الأيام', 'Days')}</legend><div className="flex flex-wrap gap-1.5">{[6, 0, 1, 2, 3, 4, 5].map((d) => { const on = days.includes(d), text = weekdays(l)[d]!; return <button key={d} type="button" aria-pressed={on} onClick={() => setDays(on ? (days.length > 1 ? days.filter((x) => x !== d) : days) : [...days, d].sort())} className={`min-h-11 rounded-md border-2 px-2.5 font-semibold ${on ? 'border-ink bg-mango text-on-line' : 'border-grout'}`}>{l === 'ar' ? text : text.slice(0, 3)}</button>; })}</div></fieldset>
        <div className="grid grid-cols-2 gap-4">
          <div className="grid content-start gap-1.5"><label htmlFor={`${id}-at`} className="font-semibold">{t('بتنزل الساعة', 'You leave at')}</label><input id={`${id}-at`} type="time" required value={at} onChange={(e) => setAt(e.target.value)} className={inputClass} /></div>
          <div className="grid content-start gap-1.5"><label htmlFor={`${id}-each`} className="font-semibold">{t('طرود في المشوار', 'Parcels a trip')}</label><select id={`${id}-each`} value={each} onChange={(e) => setEach(Number(e.target.value))} className={inputClass}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{num(n, l)}</option>)}</select></div>
        </div>
        <div className="grid gap-1.5"><label htmlFor={`${id}-detour`} className="flex justify-between font-semibold"><span>{t('أقصى وقت زيادة على مشوارك', 'Most time to add to your trip')}</span><output className="font-display text-lg font-extrabold">{t(`${num(detour, l)} دقيقة`, `${detour} min`)}</output></label><input id={`${id}-detour`} type="range" min={4} max={45} value={detour} onChange={(e) => setDetour(Number(e.target.value))} className="range [--fill:var(--mango)]" style={{ '--v': (detour - 4) / 41 } as React.CSSProperties} /></div>
        <Button type="submit" busy={busy && !got} disabled={same || !a} className="min-h-14 text-lg">{t('احفظ المشوار', 'Save this trip')}</Button>
        <p className="text-sm text-ink-muted">{t('مشوارك ما بيظهرش لأي شركة أو راكب تاني، وتقدر توقفه أو تمسحه في أي وقت.', 'No company or other commuter ever sees your trip, and you can pause or delete it at any time.')}</p>
      </form>
      <div className="relative flex min-h-[34rem] flex-col">
        <div className="absolute inset-0"><LineMap className="h-full" label={t('خريطة مشوارك', 'Map of your trip')} line={line} points={[...ends.map((p) => ({ id: p.id, lat: p.lat, lng: p.lng, name: name(p), kind: 'ring' as const })), ...dots.map((p) => ({ id: p.id, lat: p.lat, lng: p.lng, name: name(p), kind: 'dot' as const }))]} /></div>
        <div aria-live="polite" className="pointer-events-none relative z-10 mt-auto grid gap-3 p-3 md:p-6">
          {error ? <p role="alert" className="pointer-events-auto justify-self-start bg-bad px-4 py-2 font-semibold text-surface">{error}</p> : null}
          {got && !same ? <>
            {got.samples.length ? <ul className="pointer-events-auto flex snap-x gap-3 overflow-x-auto pb-1" aria-label={t('أمثلة طرود', 'Example parcels')} tabIndex={0}>{got.samples.slice(0, 4).map((s) => <li key={`${s.fromPointId}${s.toPointId}`} className="ticket-edge grid min-w-[17rem] snap-start gap-1 bg-mango px-7 py-4 text-on-line"><span className="flex items-baseline justify-between gap-3 font-display text-xl font-extrabold"><span>{money(s.payout, l)}</span><span className="text-base font-bold">{t(`+${num(s.addedMinutes, l)} دقايق`, `+${s.addedMinutes} min`)}</span></span><span className="font-semibold">{categoryLabel(s.category, l)}، {sizeShort(s.size, l)}</span><span className="text-sm">{name(byId.get(s.fromPointId))} <span aria-hidden>{l === 'ar' ? '←' : '→'}</span> {name(byId.get(s.toPointId))}</span>{s.reasons[0] ? <span className="flex items-center gap-1.5 text-sm"><Icon name="check" className="size-4" />{describeReason(s.reasons[0], l)}</span> : null}</li>)}</ul> : null}
            <div className="pointer-events-auto flex flex-wrap items-end justify-between gap-x-8 gap-y-2 bg-ink px-5 py-4 text-bg md:px-7">
              {got.samples.length ? <><p><span className="block text-sm font-semibold">{t('محاكاة. تقدير، مش وعد بدخل', 'Simulation. An estimate, not a promise of income')}</span><span className="font-display text-3xl font-extrabold md:text-5xl">{money(got.monthly, l)}</span> <span className="font-semibold">{t('في الشهر', 'a month')}</span></p>
                <p className="max-w-md text-sm">{t(`${num(got.assumptions.tripsPerMonth, l)} مشوار في الشهر × ${num(got.assumptions.parcelsPerTrip, l)} طرد × ${money(got.typicalPayout, l)} للطرد، وعلى افتراض إن نص المشاوير بس تلاقي طرد.`, `${got.assumptions.tripsPerMonth} trips a month × ${got.assumptions.parcelsPerTrip} parcel${got.assumptions.parcelsPerTrip > 1 ? 's' : ''} × ${money(got.typicalPayout, l)} each, assuming only half of your trips find a parcel.`)} <a href={`/${l}/earnings`} className="font-semibold underline underline-offset-4">{t('غيّر الأرقام', 'Change the numbers')}</a></p></> : <p className="font-semibold">{t('مفيش أمثلة تركب على المشوار ده بالوقت الزيادة ده. زوّد الدقايق أو قرّب النقط.', 'No example fits this trip with that much spare time. Allow more minutes, or pick closer points.')}</p>}
            </div>
          </> : null}
        </div>
      </div>
    </div>
  );
}
