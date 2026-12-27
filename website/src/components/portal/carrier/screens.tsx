'use client';
import { useState } from 'react';
import { Bars } from '@/components/ui/chart';
import { Form } from '@/components/ui/form';
import { Empty, Failed, Loading, Panel, Tag } from '@/components/ui/kit';
import { Table } from '@/components/ui/table';
import { Link } from '@/i18n/navigation';
import { api, type Json } from '@/lib/api';
import { day, num, percent, weekdays } from '@/lib/format';
import { statusLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, useApi } from '@/lib/use-api';
import type { carrierHome } from '@/server/operations';
import { City, type CityArea } from '../admin/city';
import { PlanNote } from '../company/plan-note';
import { useCompany } from '../context';
import { PageHead } from '../shell';

type Home = Json<Awaited<ReturnType<typeof carrierHome>>>;
const useHome = () => { const c = useCompany(); return useApi<Home>(`/carriers/${c.id}`); };
const useAreas = () => useApi<{ items: CityArea[] }>('/areas');

export function Gaps() {
  const { l, t } = useT(), h = useHome(), a = useAreas();
  if (h.error ?? a.error) return <Failed error={h.error ?? a.error} />;
  if (!h.data || !a.data) return <Loading />;
  const today = new Date().toISOString().slice(0, 10), open = h.data.requests.filter((r) => r.endsOn >= today), gap = (id: string): number => open.filter((r) => r.areaId === id).reduce((s, r) => s + Math.max(0, r.dailyVolume - r.coveredDaily), 0);
  const served = a.data.items.filter((x) => h.data.serviceAreaIds.includes(x.id) || open.some((r) => r.areaId === x.id)), short = served.reduce((s, x) => s + gap(x.id), 0);
  return (
    <>
      <PageHead title={short ? t(`ناقصك ${num(short, l)} طرد في اليوم`, `You are ${num(short, l)} parcels a day short`) : t('كل اللي طلبته متغطي', 'Everything you asked for is covered')} lead={t('العدد جوه الدايرة هو العجز اليومي في المنطقة: اللي طلبته ناقص اللي ليه مشاوير فعلًا.', 'The number in each ring is the daily gap: what you asked for minus what real trips can carry.')}><Link href="/carrier/capacity" className="inline-flex min-h-11 items-center rounded-md bg-aubergine px-5 font-display font-semibold text-on-aubergine">{t('اطلب طاقة', 'Request capacity')}</Link></PageHead>
      <div className="grid items-start gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel line="pistachio"><City areas={a.data.items.map((x) => ({ ...x, waiting: gap(x.id), live: served.some((s) => s.id === x.id) }))} flows={served.slice(1).map((x, i) => ({ from: served[i]!.id, to: x.id, n: 1, color: 'var(--pistachio)' }))} label={t('خريطة مناطقك والعجز فيها', 'Your areas and the gap in each')} /></Panel>
        <div className="grid gap-6"><Panel title={t('مناطقك', 'Your areas')}><ul className="divide-y divide-grout">{served.map((x) => <li key={x.id} className="flex justify-between gap-3 py-2.5"><b>{l === 'ar' ? x.nameAr : x.nameEn}</b><Tag tone={gap(x.id) ? 'bad' : 'ok'}>{gap(x.id) ? t(`ناقص ${num(gap(x.id), l)}`, `${num(gap(x.id), l)} short`) : t('متغطية', 'Covered')}</Tag></li>)}</ul></Panel><Panel title={t('توقّع الأسبوع', 'The week ahead')}>{h.data.forecast ? <><p className="mb-4 text-sm text-ink-muted">{t('متوسط آخر ٤ أسابيع لنفس اليوم.', 'The average of the same weekday over four weeks.')}</p><Bars color="pistachio" items={h.data.forecast.map((f) => ({ name: weekdays(l)[f.weekday]!, n: f.parcels }))} format={(n) => num(n, l, 1)} /></> : <PlanNote />}</Panel></div>
      </div>
    </>
  );
}
export function Capacity() {
  const { l, t } = useT(), c = useCompany(), h = useHome(), a = useAreas(), [key, setKey] = useState(() => crypto.randomUUID());
  const ask = useAction((v: object) => api<{ coveredDaily: number; dailyVolume: number }>('POST', `/carriers/${c.id}/capacity`, v, key), (r) => t(`نقدر نغطّي ${num(r.coveredDaily, l)} من ${num(r.dailyVolume, l)} في اليوم`, `We can cover ${num(r.coveredDaily, l)} of ${num(r.dailyVolume, l)} a day`), () => setKey(crypto.randomUUID()));
  if (h.error ?? a.error) return <Failed error={h.error ?? a.error} />;
  if (!h.data || !a.data) return <Loading />;
  const date = (n: number): string => new Date(new Date().getTime() + n * 86_400_000).toISOString().slice(0, 10);
  return (
    <>
      <PageHead title={t('محتاج إيدين في منطقة؟', 'Need more hands in an area?')} lead={t('بنرد في لحظتها بالعدد اللي مشاويره موجودة، مش بوعد.', 'We answer at once with the number real trips can carry, not a promise.')} />
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_1.6fr]">
        <Panel title={t('طلب جديد', 'New request')} line="pistachio">{h.data.can.capacity ? <Form columns={1} busy={ask.isPending} submit={t('اطلب', 'Request')} value={{ startsOn: date(1), endsOn: date(14), dailyVolume: 20 }} fields={[{ name: 'areaId', ar: 'المنطقة', en: 'Area', type: 'select', options: a.data.items.map((x) => [x.id, l === 'ar' ? x.nameAr : x.nameEn]) }, { name: 'startsOn', ar: 'من يوم', en: 'From', type: 'date' }, { name: 'endsOn', ar: 'لحد يوم', en: 'Until', type: 'date', hint: t('لحد ٩٢ يوم. الأيام البعيدة بنحسبها من مواعيد المشاوير الأسبوعية.', 'Up to 92 days. Later days are counted from weekly trip schedules.') }, { name: 'dailyVolume', ar: 'كام طرد في اليوم؟', en: 'Parcels a day', type: 'number', min: 1, max: 100000 }]} onSubmit={(v) => ask.mutate(v)} /> : <PlanNote />}</Panel>
        <Table label={t('طلباتك', 'Your requests')} rows={h.data.requests} id={(r) => r.id} empty={<Empty title={t('مفيش طلبات لسه', 'No requests yet')} />} columns={[{ key: 'a', head: t('المنطقة', 'Area'), cell: (r) => (l === 'ar' ? r.nameAr : r.nameEn) }, { key: 'd', head: t('الفترة', 'Dates'), cell: (r) => `${day(r.startsOn, l)} – ${day(r.endsOn, l)}`, sort: (r) => r.startsOn }, { key: 'v', head: t('متغطي من المطلوب', 'Covered of wanted'), cell: (r) => <span className="grid min-w-36 gap-1"><span>{num(r.coveredDaily, l)} / {num(r.dailyVolume, l)}</span><span className="h-2.5 rounded-full bg-bg"><span className="block h-full rounded-full bg-pistachio" style={{ width: `${Math.min(100, (r.coveredDaily / r.dailyVolume) * 100)}%` }} /></span></span> }, { key: 's', head: t('الحالة', 'Status'), cell: (r) => <Tag tone={r.status === 'covered' ? 'ok' : r.status === 'closed' ? 'plain' : 'warn'}>{statusLabel(r.status, l)}</Tag> }]} />
      </div>
    </>
  );
}
export function People() {
  const { l, t } = useT(), h = useHome();
  if (h.error) return <Failed error={h.error} />;
  if (!h.data) return <Loading />;
  return <><PageHead title={t('اللي بيوصّلولك', 'Who delivers for you')} lead={t('اسم أول والتزام وعدد طرود. مشاويرهم وأرقامهم مابتظهرش لحد.', 'First name, reliability and parcels. Their trips and numbers are shown to nobody.')} /><Table label={t('الناس', 'People')} rows={h.data.people} id={(p) => `${p.firstName}${p.reliabilityBp}${p.parcels}`} search={(p) => p.firstName} empty={<Empty title={t('أول شحنة هتجيب أول حد', 'Your first parcel brings the first person')} />} columns={[{ key: 'n', head: t('الاسم', 'Name'), cell: (p) => p.firstName, sort: (p) => p.firstName }, { key: 'c', head: t('طرود', 'Parcels'), end: true, cell: (p) => num(p.parcels, l), sort: (p) => p.parcels }, { key: 'r', head: t('الالتزام', 'Reliability'), end: true, cell: (p) => percent(p.reliabilityBp, l), sort: (p) => p.reliabilityBp }]} /></>;
}
