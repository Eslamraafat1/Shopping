'use client';
import { useState } from 'react';
import { Button, Failed, Field, FilePick, Panel, Skeleton } from '@/components/ui/kit';
import { api, fileToBase64 } from '@/lib/api';
import { statusLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, useApi, usePoints } from '@/lib/use-api';
import { useCompany } from '../context';

export const paperNames = { commercial_register: ['السجل التجاري', 'Commercial register'], owner_id: ['بطاقة صاحب الشركة', 'The owner’s ID'], tax_card: ['البطاقة الضريبية', 'Tax card'], other: ['ورقة تانية', 'Another paper'] } as const;
type Paper = { id: string; kind: keyof typeof paperNames; status: string };

/** What support reads before a company may send its first parcel. */
export function Papers({ verified }: { verified: boolean }) {
  const { l, t } = useT(), c = useCompany(), path = `/companies/${c.id}/papers`, q = useApi<{ items: Paper[] }>(path);
  const up = useAction(async ({ kind, file }: { kind: string; file: File }) => api('PUT', path, { kind, image: await fileToBase64(file) }), t('وصلت، ومتشفّرة', 'Received and encrypted'));
  if (q.error) return <Failed error={q.error} />;
  return (
    <Panel title={t('أوراق الشركة', 'Company papers')} line={verified ? undefined : 'mango'}>
      <p className="mb-4">{verified ? t('شركتك موثّقة. ارفع ورقة جديدة بس لو حاجة اتغيّرت.', 'Your company is verified. Upload a new paper only if something changed.') : t('صوّر السجل التجاري. بتبيع من البيت ومعندكش سجل؟ بطاقتك كفاية. الدعم بيراجعها، وبعدها تقدر تبعت أول طرد.', 'Photograph your commercial register. Selling from home without one? Your own ID is enough. Support reads it, and then you can send your first parcel.')} {t('الصور متشفّرة، وكل مرة حد بيفتحها بتتسجل، وبتتمسح بعد ٩٠ يوم بالكتير.', 'Pictures are encrypted, every view is recorded, and they are deleted after 90 days at the latest.')}</p>
      {!q.data ? <Skeleton /> : <ul className="grid gap-4 sm:grid-cols-2">{(Object.keys(paperNames) as (keyof typeof paperNames)[]).map((k) => { const d = q.data.items.find((x) => x.kind === k); return <li key={k}><Field label={paperNames[k][l === 'ar' ? 0 : 1]} hint={d ? statusLabel(d.status, l) : undefined}>{(p) => <FilePick {...p} accept="image/*" disabled={up.isPending} onFile={(file) => { if (file) up.mutate({ kind: k, file }); }} />}</Field></li>; })}</ul>}
    </Panel>
  );
}

export type Address = { id: string; label: string; areaId: string; address: string };
/** Optional. The area is all anyone sees until a carrier has accepted and the parcel is sealed. */
export function Addresses() {
  const { l, t } = useT(), c = useCompany(), path = `/companies/${c.id}/addresses`, q = useApi<{ items: Address[] }>(path), { items: points } = usePoints(), places = useApi<{ items: { id: string; nameAr: string; nameEn: string }[] }>('/areas');
  const [f, set] = useState({ label: '', areaId: '', address: '' }), owner = c.role !== 'staff';
  const add = useAction(() => api('POST', path, f), t('اتحفظ متشفّر', 'Saved and encrypted'), () => set({ label: '', areaId: '', address: '' })), drop = useAction((id: string) => api('DELETE', `${path}/${id}`), t('اتمسح', 'Removed'));
  const served = new Set(points.filter((p) => p.kind === 'meeting').map((p) => p.areaId)), areas = (places.data?.items ?? []).filter((a) => served.has(a.id)), name = (id: string): string => { const a = places.data?.items.find((x) => x.id === id); return (l === 'ar' ? a?.nameAr : a?.nameEn) ?? ''; };
  if (q.error) return <Failed error={q.error} />;
  return (
    <Panel title={t('عنوان الاستلام منك', 'Your pickup address')}>
      <p className="mb-4">{t('اختياري. العادي إنك تسلّم الطرد في نقطة عامة، وده الأسرع. العنوان بيشوفه اللي هيشيل الطرد بس، من ساعة ما تختمه لحد ما يستلمه.', 'Optional. Normally you hand the parcel over at a public point, which is also quicker. Only the person carrying the parcel sees the address, from the moment you seal it until they have it.')}</p>
      {q.data?.items.length ? <ul className="mb-5 divide-y divide-grout">{q.data.items.map((a) => <li key={a.id} className="flex items-center justify-between gap-3 py-3"><span><b>{a.label}</b> · {name(a.areaId)}<span className="block text-sm text-ink-muted">{a.address}</span></span>{owner ? <Button tone="line" busy={drop.isPending && drop.variables === a.id} onClick={() => drop.mutate(a.id)}>{t('امسحه', 'Remove')}</Button> : null}</li>)}</ul> : null}
      {owner ? <form onSubmit={(e) => { e.preventDefault(); add.mutate(); }} className="grid gap-4 sm:grid-cols-2">
        <Field label={t('اسم ليه عندك', 'A name for it')}>{(p) => <input {...p} value={f.label} maxLength={60} required placeholder={t('الورشة', 'Workshop')} onChange={(e) => set({ ...f, label: e.target.value })} />}</Field>
        <Field label={t('المنطقة', 'Area')}>{(p) => <select {...p} value={f.areaId} required onChange={(e) => set({ ...f, areaId: e.target.value })}><option value="" disabled>{t('اختار', 'Choose')}</option>{areas.map((a) => <option key={a.id} value={a.id}>{l === 'ar' ? a.nameAr : a.nameEn}</option>)}</select>}</Field>
        <Field className="sm:col-span-2" label={t('العنوان بالتفصيل', 'Full address')}>{(p) => <textarea {...p} rows={2} value={f.address} minLength={8} maxLength={300} required onChange={(e) => set({ ...f, address: e.target.value })} />}</Field>
        <Button type="submit" className="justify-self-start" busy={add.isPending}>{t('ضيف العنوان', 'Add the address')}</Button>
      </form> : null}
    </Panel>
  );
}
