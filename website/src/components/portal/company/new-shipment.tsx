'use client';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, Choice, errorText, Field, Panel, Skeleton, toast } from '@/components/ui/kit';
import { StateLine } from '@/components/ui/state-line';
import { categories } from '@/contract/shipments';
import { api, ApiError } from '@/lib/api';
import { money, when } from '@/lib/format';
import { categoryLabel, modeLabel, sizeLabel, sizeShort } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, useApi, usePoints } from '@/lib/use-api';
import { useCompany } from '../context';
import { PageHead } from '../shell';
import type { Address } from './papers';
import type { Network as NetworkData, Profile, QuoteData, ShipmentRow } from './types';

const cents = (v: string): number => Math.round(Number(v || 0) * 100);
/** "By tonight", "by tomorrow night" and "within three days", in Cairo time. */
const deadlineFor = (days: number): string => { const d = new Date(Date.now() + 2 * 3_600_000); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + days, 19, 30)).toISOString(); };

export function NewShipment() {
  const { l, t } = useT(), c = useCompany(), router = useRouter(), { items: points, name } = usePoints();
  const [f, set] = useState({ from: '', to: '', address: '', size: 'M' as 'S' | 'M' | 'L', mode: 'route' as 'route' | 'on_demand', category: 'fashion', description: '', weight: '500', value: '', cod: '', first: '', phone: '', language: 'ar' as 'ar' | 'en', group: '', reference: '', days: 0 });
  const net = useApi<NetworkData>(`/companies/${c.id}/network`), profile = useApi<Profile>(`/companies/${c.id}`), groups = profile.data?.plan.can.network ? [...new Set((net.data?.members ?? []).filter((m) => m.status === 'approved' && m.group).map((m) => m.group!))] : [];
  const [key] = useState(() => crypto.randomUUID()), [bad, setBad] = useState<string[]>([]);
  const put = (p: Partial<typeof f>): void => { set((x) => ({ ...x, ...p })); setBad([]); };
  const from = f.from || points[0]?.id || '', deadline = deadlineFor(f.days);
  const ready = Boolean(from && f.to && from !== f.to);
  const ask = { originPointId: from, destinationPointId: f.to, size: f.size, mode: f.mode, cod: cents(f.cod), declaredValue: cents(f.value), weightG: Number(f.weight) || 500, deadline, ...(f.address ? { pickupAddressId: f.address } : {}) };
  const q = useQuery<QuoteData>({ queryKey: ['quote', ask], enabled: ready && Date.parse(deadline) > Date.now(), queryFn: () => api('POST', `/companies/${c.id}/quote`, ask), placeholderData: (p) => p });
  const save = useAction(async (confirm: boolean) => {
    const s = await api<ShipmentRow>('POST', `/companies/${c.id}/shipments`, { ...ask, category: f.category, description: f.description, recipientFirstName: f.first, recipientPhone: f.phone, recipientLocale: f.language, ...(f.group ? { networkGroup: f.group } : {}), ...(f.reference ? { reference: f.reference } : {}) }, key);
    // The parcel is saved either way. If it could not be confirmed, its page is the place to try again.
    if (confirm && c.status === 'verified') try { await api('POST', `/shipments/${s.id}/confirm`); } catch (e) { toast(`${t('اتحفظت مسودة.', 'Saved as a draft.')} ${errorText(e, l)}`, true); }
    return s;
  }, undefined, (s) => router.push(`/${l}/${c.base}/shipments/${s.id}`));
  const submit = (confirm: boolean): void => save.mutate(confirm, { onError: (e) => { if (e instanceof ApiError && e.code === 'invalid') { const d = e.details as { path?: string }[] | { field?: string } | undefined; const fields = Array.isArray(d) ? d.map((x) => x.path ?? '') : d?.field ? [d.field] : []; setBad(fields); toast(errorText(e, l), true); } } });
  const wrong = (k: string): string | undefined => (bad.includes(k) ? t('راجع ده.', 'Check this.') : undefined);
  const saved = useApi<{ items: Address[] }>(`/companies/${c.id}/addresses`), origin = points.find((p) => p.id === from), near = origin?.kind === 'meeting' ? (saved.data?.items ?? []).filter((a) => a.areaId === origin.areaId) : [];
  const areas = [...new Set(points.map((p) => p.areaId))], places = useApi<{ items: { id: string; nameAr: string; nameEn: string }[] }>('/areas'), area = (id: string): string => { const a = places.data?.items.find((x) => x.id === id); return (l === 'ar' ? a?.nameAr : a?.nameEn) ?? ''; };
  const select = (value: string, on: (v: string) => void, p: object) => <select {...p} value={value} onChange={(e) => on(e.target.value)} required><option value="" disabled>{t('اختار نقطة', 'Choose a point')}</option>{areas.map((a) => <optgroup key={a} label={area(a)}>{points.filter((x) => x.areaId === a).map((x) => <option key={x.id} value={x.id}>{name(x.id)}</option>)}</optgroup>)}</select>;
  const late = Date.parse(deadline) <= Date.now();
  return (
    <>
      <PageHead title={t('شحنة جديدة', 'New shipment')} lead={t('السعر والوعد بيتحسبوا قدامك من المشاوير اللي على الشبكة فعلًا.', 'The price and the promise are worked out live from trips that really are on the network.')} />
      <form onSubmit={(e) => { e.preventDefault(); submit(true); }} className="grid items-start gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="grid gap-6">
          <Panel title={t('منين لفين', 'From and to')} line={c.base === 'carrier' ? 'pistachio' : 'sky'}>
            <div className="grid gap-4 sm:grid-cols-2"><Field label={t('هتسلّمها فين', 'You hand it over at')} error={wrong('originPointId')}>{(p) => select(from, (v) => put({ from: v, address: '' }), p)}</Field><Field label={t('المستلم ياخدها منين', 'The buyer collects it at')} error={wrong('destinationPointId') ?? (f.to && f.to === from ? t('اختار نقطة تانية.', 'Choose a different point.') : undefined)}>{(p) => select(f.to, (v) => put({ to: v }), p)}</Field></div>
            <div className="mt-4 flex flex-wrap gap-6"><Choice label={t('توصل لحد إمتى؟', 'By when?')} value={f.days} onChange={(days) => put({ days })} options={[[0, t('النهارده', 'Today')], [1, t('بكرة', 'Tomorrow')], [3, t('خلال ٣ أيام', 'Within 3 days')]]} /><Choice label={t('بأي طريقة؟', 'How?')} value={f.mode} onChange={(mode) => put({ mode })} options={[['route', modeLabel('route', l)], ['on_demand', modeLabel('on_demand', l)]]} /></div>
            {near.length ? <Field className="mt-4" label={t('ياخدها منك فين بالظبط؟', 'Where exactly is it collected?')} hint={f.address ? t('اللي وافقوا يروحوا لعنوان بس هيشوفوها، فممكن تاخد وقت أطول.', 'Only people who agreed to go to an address will see it, so it can take longer.') : undefined} error={wrong('pickupAddressId')}>{(p) => <select {...p} value={f.address} onChange={(e) => put({ address: e.target.value })}><option value="">{t('في النقطة نفسها', 'At the point itself')}</option>{near.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</select>}</Field> : null}
            {groups.length ? <Field className="mt-4" label={t('مجموعة من شبكتك تتسأل الأول', 'A group in your network to ask first')} error={wrong('networkGroup')}>{(p) => <select {...p} value={f.group} onChange={(e) => put({ group: e.target.value })}><option value="">{t('من غير تحديد', 'No group')}</option>{groups.map((g) => <option key={g} value={g}>{g}</option>)}</select>}</Field> : null}
          </Panel>
          <Panel title={t('إيه اللي جوه؟', 'What is inside?')} line="mango">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('النوع', 'Kind')}>{(p) => <select {...p} value={f.category} onChange={(e) => put({ category: e.target.value })}>{categories.map((x) => <option key={x} value={x}>{categoryLabel(x, l)}</option>)}</select>}</Field>
              <Field label={t('الوصف', 'Description')} hint={t('اللي هيشيلها بيقرا ده قبل ما يوافق.', 'The carrier reads this before agreeing.')} error={wrong('description')}>{(p) => <input {...p} value={f.description} onChange={(e) => put({ description: e.target.value })} required minLength={3} maxLength={200} placeholder={t('بلوزة قطن ومحفظة', 'Cotton blouse and a wallet')} />}</Field>
              <div className="sm:col-span-2"><Choice label={t('الحجم', 'Size')} value={f.size} onChange={(size) => put({ size })} options={(['S', 'M', 'L'] as const).map((s) => [s, sizeShort(s, l)] as const)} /><p className="mt-2 text-sm text-ink-muted">{sizeLabel(f.size, l)}</p></div>
              <Field label={t('الوزن بالجرام', 'Weight in grams')} hint={t('لحد ٨ كيلو.', 'Up to 8 kg.')} error={wrong('weightG')}>{(p) => <input {...p} type="number" inputMode="numeric" min={1} max={8000} value={f.weight} onChange={(e) => put({ weight: e.target.value })} required />}</Field>
              <Field label={t('قيمتها بالجنيه', 'Value in EGP')} hint={t('أقصى تعويض لو حصل حاجة.', 'The most a claim can cover.')} error={wrong('declaredValue')}>{(p) => <input {...p} type="number" inputMode="decimal" min={0} step="0.01" value={f.value} onChange={(e) => put({ value: e.target.value })} required />}</Field>
              <Field label={t('هيدفع كاش كام؟', 'Cash to collect')} hint={t('سيبها فاضية لو مدفوعة.', 'Leave empty if already paid.')} error={wrong('cod')}>{(p) => <input {...p} type="number" inputMode="decimal" min={0} step="0.01" value={f.cod} onChange={(e) => put({ cod: e.target.value })} />}</Field>
              <Field label={t('رقم الأوردر عندك', 'Your order number')}>{(p) => <input {...p} value={f.reference} maxLength={60} onChange={(e) => put({ reference: e.target.value })} dir="ltr" />}</Field>
            </div>
            <p className="mt-4 text-sm"><a className="underline" href={`/${l}/prohibited`} target="_blank" rel="noreferrer">{t('إيه الممنوع؟', 'What is not allowed?')}</a></p>
          </Panel>
          <Panel title={t('المستلم', 'The buyer')} line="aubergine">
            <div className="grid gap-4 sm:grid-cols-2"><Field label={t('الاسم الأول', 'First name')} error={wrong('recipientFirstName')}>{(p) => <input {...p} value={f.first} maxLength={40} onChange={(e) => put({ first: e.target.value })} required autoComplete="off" />}</Field><Field label={t('الموبايل', 'Mobile')} hint={t('مابيظهرش للي شايل الطرد.', 'The carrier never sees it.')} error={wrong('recipientPhone')}>{(p) => <input {...p} type="tel" dir="ltr" value={f.phone} onChange={(e) => put({ phone: e.target.value })} required autoComplete="off" placeholder="01012345678" />}</Field></div>
            <div className="mt-4"><Choice label={t('لغة رسالة المستلم', 'Language of the buyer’s message')} value={f.language} onChange={(language) => put({ language })} options={[['ar', 'العربية'], ['en', 'English']]} /></div>
          </Panel>
        </div>
        <aside className="sticky top-20 grid gap-4 rounded-md border-2 border-ink bg-surface p-6 lg:top-8" aria-live="polite">
          <h2 className="text-xl font-bold">{t('الوعد', 'The promise')}</h2>
          {late ? <p className="text-warn">{t('ميعاد النهارده خلص. اختار بكرة.', 'Today is over. Choose tomorrow.')}</p> : !ready ? <p className="text-ink-muted">{t('اختار النقطتين عشان نحسبلك.', 'Choose both points and we will work it out.')}</p> : q.isPending ? <Skeleton /> : q.data ? (
            <>
              <p className={`font-display text-3xl font-extrabold leading-snug ${q.data.promise.kind === 'none' ? 'text-warn' : 'text-ok'}`}>{q.data.promise.kind === 'same_day' ? t('توصل النهارده', 'Arrives today') : q.data.promise.kind === 'later' ? t('توصل بعدين', 'Arrives later') : t('مش هنوعدك بميعاد', 'No promise yet')}</p>
              <p className="text-ink-muted">{q.data.promise.kind === 'none' ? t('مفيش مشاوير كفاية بين المكانين في الوقت ده. تقدر تأكدها وهندوّر، بس من غير وعد.', 'There are not enough trips between these points in time. You can confirm and we will keep looking, without a promise.') : t(`قبل ${when(q.data.promise.arrivesBy!, l)}`, `Before ${when(q.data.promise.arrivesBy!, l)}`)}</p>
              <hr className="border-t-2 border-dashed border-grout" />
              <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 tabular-nums">
                <dt>{t('للي هيشيلها', 'To the commuter')}</dt><dd>{money(q.data.price.commuterPayout, l)}</dd>
                {q.data.price.pointFee > 0 ? <><dt>{t('لمحل الاستلام', 'To the partner shop')}</dt><dd>{money(q.data.price.pointFee, l)}</dd></> : null}
                <dt>{t('رسوم المنصة', 'Platform fee')}</dt><dd>{money(q.data.price.platformFee, l)}</dd>
                <dt className="mt-2 font-display text-xl font-bold">{t('الإجمالي', 'Total')}</dt><dd className="mt-2 font-display text-xl font-bold">{money(q.data.price.companyPrice, l)}</dd>
              </dl>
              {q.data.networkPrice !== null ? <p className="text-sm text-ink-muted">{t(`لو حد من شبكتك وصّلها لوحده: ${money(q.data.networkPrice, l)}.`, `If someone in your own network carries it the whole way: ${money(q.data.networkPrice, l)}.`)}</p> : null}
              <p className="text-sm text-ink-muted">{t('الشحن بيتخصم من الكاش اللي هيتحصّل. لو مش مكفّي أو مفيش كاش، بنحجزه من رصيدك وقت التأكيد.', 'Shipping comes out of the cash collected. If that does not cover it, we hold it from your balance when you confirm.')}</p>
            </>) : <p className="text-bad">{errorText(q.error, l)}</p>}
          <StateLine state={ready ? 'matching' : 'draft'} />
          <Button type="submit" busy={save.isPending} disabled={!ready || late}>{c.status === 'verified' ? t('أكّد ودوّر على مشوار', 'Confirm and find a trip') : t('احفظها', 'Save it')}</Button>
          {c.status === 'verified' ? <Button tone="quiet" disabled={!ready || late || save.isPending} onClick={(e) => { if (e.currentTarget.form?.reportValidity()) submit(false); }}>{t('احفظها مسودة', 'Save as a draft')}</Button> : null}
        </aside>
      </form>
    </>
  );
}
