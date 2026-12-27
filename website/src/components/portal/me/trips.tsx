'use client';
import { useState } from 'react';
import { Button, Choice, Dialog, Empty, Failed, Field, Loading, Panel, Tag } from '@/components/ui/kit';
import { api } from '@/lib/api';
import { num, weekdays } from '@/lib/format';
import { statusLabel, transportLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, useApi, usePoints } from '@/lib/use-api';
import { PageHead } from '../shell';

type Trip = { id: string; fromPointId: string; toPointId: string; transportMode: string; detourLimitMin: number; freeUnits: number; maxWeightG: number; status: 'active' | 'paused'; schedule: { weekday: number; departsAt: string }[] };
const clockText = (v: string, l: 'ar' | 'en'): string => (l === 'ar' ? v.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]!) : v);

type T = (ar: string, en: string) => string;
/** Room is counted in small parcels: a medium takes two and a large takes six. */
const roomLabel = (units: number, t: T): string => (units >= 6 ? t('شنطة كبيرة', 'a large bag') : units >= 2 ? t('طرد وسط', 'a medium parcel') : t('طرد صغير', 'a small parcel'));

export function Trips() {
  const { l, t } = useT(), { name } = usePoints(), q = useApi<{ items: Trip[] }>('/trips'), [open, setOpen] = useState(false), days = weekdays(l);
  const pause = useAction((x: Trip) => api('PATCH', `/trips/${x.id}`, { status: x.status === 'active' ? 'paused' : 'active' })), remove = useAction((id: string) => api('DELETE', `/trips/${id}`), t('اتمسح، ومعاه كل مواعيده', 'Deleted, with all its dates'));
  return (
    <>
      <PageHead title={t('مشاويري', 'My trips')} lead={t('مشوارك بيعرّف عنك كتير، فمحدش بيشوفه غيرك. لا الشركات ولا المستلمين ولا أي حد.', 'Your trips say a lot about you, so nobody sees them but you: not companies, not buyers, nobody.')}><Button icon="add" onClick={() => setOpen(true)}>{t('ضيف مشوار', 'Add a trip')}</Button></PageHead>
      {q.error ? <Failed error={q.error} /> : !q.data ? <Loading /> : q.data.items.length === 0 ? <Panel><Empty title={t('لسه ماضفتش مشوارك', 'No trips yet')}><Button className="mt-3" onClick={() => setOpen(true)}>{t('ضيف أول مشوار', 'Add your first trip')}</Button></Empty></Panel> : (
        <ul className="grid gap-4 xl:grid-cols-2">{q.data.items.map((x) => (
          <li key={x.id}><Panel line="mango" className={x.status === 'paused' ? 'opacity-70' : ''}>
            <div className="flex items-start justify-between gap-3"><h2 className="text-xl font-bold">{name(x.fromPointId)}<span className="mx-2 text-ink-muted" aria-label={t('إلى', 'to')}>{l === 'ar' ? '←' : '→'}</span>{name(x.toPointId)}</h2><Tag tone={x.status === 'active' ? 'ok' : 'warn'}>{statusLabel(x.status, l)}</Tag></div>
            <ol className="my-4 grid grid-cols-7 gap-1 text-center text-xs">{days.map((d, i) => { const s = x.schedule.find((y) => y.weekday === i); return <li key={d} className={`grid gap-1 rounded-sm px-0.5 py-2 ${s ? 'bg-mango font-bold text-on-line' : 'bg-bg text-ink-muted'}`}><span>{l === 'ar' ? d.replace('ال', '') : d.slice(0, 3)}</span><span className="tabular-nums">{s ? clockText(s.departsAt, l) : '·'}</span></li>; })}</ol>
            <p className="text-sm text-ink-muted">{transportLabel(x.transportMode, l)}{t('، تقدر تزوّد لحد ', ', up to ')}{num(x.detourLimitMin, l)}{t(' دقيقة', ' extra minutes')}{t('، ومكان ', ', room for ')}{roomLabel(x.freeUnits, t)}{t(' لحد ', ' up to ')}{num(x.maxWeightG / 1000, l, 1)}{t(' كيلو', ' kg')}</p>
            <div className="mt-3 flex gap-2"><Button tone="line" icon={x.status === 'active' ? 'pause' : 'play'} busy={pause.isPending} onClick={() => pause.mutate(x)}>{x.status === 'active' ? t('وقّفه', 'Pause') : t('شغّله', 'Resume')}</Button><Button tone="quiet" icon="close" busy={remove.isPending} onClick={() => remove.mutate(x.id)}>{t('امسحه', 'Delete')}</Button></div>
          </Panel></li>))}</ul>)}
      <Dialog open={open} onClose={() => setOpen(false)} title={t('مشوار جديد', 'A new trip')}><TripForm done={() => setOpen(false)} /></Dialog>
    </>
  );
}
function TripForm({ done }: { done: () => void }) {
  const { l, t } = useT(), { items, name } = usePoints(), [days, setDays] = useState<number[]>([0, 1, 2, 3, 4]), [key] = useState(() => crypto.randomUUID()), [room, setRoom] = useState(3), [weight, setWeight] = useState(3000);
  const run = useAction((f: Record<string, string>) => api('POST', '/trips', { fromPointId: f.from, toPointId: f.to, transportMode: f.mode, days, departsAt: f.departs, ...(f.returns ? { returnsAt: f.returns } : {}), detourLimitMin: Number(f.detour), freeUnits: room, maxWeightG: weight }, key), t('مشوارك اتضاف', 'Trip added'), done);
  const point = (k: string, p: object) => <select {...p} name={k} required defaultValue=""><option value="" disabled>{t('اختار', 'Choose')}</option>{items.map((x) => <option key={x.id} value={x.id}>{name(x.id)}</option>)}</select>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); run.mutate(Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v)]))); }} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2"><Field label={t('من', 'From')}>{(p) => point('from', p)}</Field><Field label={t('إلى', 'To')}>{(p) => point('to', p)}</Field><Field label={t('بتنزل الساعة', 'You leave at')}>{(p) => <input {...p} type="time" name="departs" required defaultValue="08:00" />}</Field><Field label={t('بترجع الساعة', 'You come back at')} hint={t('اختياري. بيتحفظ كمشوار تاني لوحده.', 'Optional. It is saved as a second trip.')}>{(p) => <input {...p} type="time" name="returns" />}</Field><Field label={t('بتركب إيه؟', 'How do you travel?')}>{(p) => <select {...p} name="mode">{['metro', 'microbus', 'bus', 'train', 'monorail', 'tram', 'mixed'].map((m) => <option key={m} value={m}>{transportLabel(m, l)}</option>)}</select>}</Field><Field label={t('تزوّد كام دقيقة؟', 'Extra minutes you accept')}>{(p) => <input {...p} type="number" name="detour" min={4} max={45} defaultValue={10} required />}</Field></div>
      <Choice label={t('معاك مكان لإيه؟', 'What do you have room for?')} value={room} onChange={setRoom} options={[[1, t('طرد صغير', 'A small parcel')], [3, t('طرد وسط', 'A medium parcel')], [6, t('شنطة كبيرة', 'A large bag')]]} />
      <Choice label={t('تشيل لحد كام كيلو؟', 'How much weight?')} value={weight} onChange={setWeight} options={[[1000, t('١ كيلو', '1 kg')], [3000, t('٣ كيلو', '3 kg')], [6000, t('٦ كيلو', '6 kg')]]} />
      <fieldset><legend className="mb-2 font-semibold">{t('أنهي أيام؟', 'Which days?')}</legend><div className="flex flex-wrap gap-2">{weekdays(l).map((d, i) => <label key={d} className="cursor-pointer"><input type="checkbox" className="peer sr-only" checked={days.includes(i)} onChange={() => setDays((x) => (x.includes(i) ? x.filter((y) => y !== i) : [...x, i]))} /><span className="inline-flex min-h-11 items-center rounded-md border-2 border-grout px-3 peer-checked:border-ink peer-checked:bg-mango peer-checked:text-on-line peer-focus-visible:outline-3 peer-focus-visible:outline-aubergine">{d}</span></label>)}</div></fieldset>
      <Button type="submit" busy={run.isPending} disabled={days.length === 0}>{t('احفظ المشوار', 'Save the trip')}</Button>
    </form>
  );
}
