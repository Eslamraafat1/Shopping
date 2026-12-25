'use client';
import { useState } from 'react';
import { Icon } from '@/components/ui/icon';
import { Bars, Days, Figure } from '@/components/ui/chart';
import { Empty, Failed, Loading, Panel } from '@/components/ui/kit';
import { Table } from '@/components/ui/table';
import { Link } from '@/i18n/navigation';
import type { Json } from '@/lib/api';
import { money, num, time } from '@/lib/format';
import { categoryLabel, stateLabel, statusLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useApi } from '@/lib/use-api';
import type * as O from '@/server/operations';
import { PageHead } from '../shell';
import { City } from './city';

type Health = Json<Awaited<ReturnType<typeof O.health>>>;
type Map_ = Json<Awaited<ReturnType<typeof O.networkMap>>>;
type Stats = Json<Awaited<ReturnType<typeof O.analytics>>>;
const alerts: Record<string, [string, string, string]> = {
  late_parcels: ['شحنة عدّت ميعادها', 'parcels are past their time', '/admin/shipments'], open_incidents: ['بلاغ مفتوح', 'reports are open', '/admin/trouble'], people_waiting_for_review: ['شخص مستني التوثيق', 'people are waiting for review', '/admin/commuters'],
};

export function Room() {
  const { l, t } = useT(), h = useApi<Health>('/admin/health', 30_000), m = useApi<Map_>('/admin/map', 60_000);
  if (h.error) return <Failed error={h.error} retry={() => void h.refetch()} />;
  if (!h.data) return <Loading />;
  const d = h.data, states = Object.entries(d.states as Record<string, number>).sort((a, b) => b[1] - a[1]);
  return (
    <>
      {/* The five-second answer comes first, in words. */}
      <header className={`mb-6 grid gap-5 rounded-md p-6 md:grid-cols-[1.2fr_1fr] md:p-8 ${d.healthy ? 'bg-pistachio text-on-line' : 'bg-mango text-on-line'}`}>
        <div><p className="font-semibold">{t('آخر تحديث', 'Updated')} {time(h.dataUpdatedAt, l)}</p><h1 className="mt-1 text-4xl font-extrabold leading-tight md:text-6xl">{d.healthy ? t('الشغل ماشي.', 'Everything is running.') : t('محتاجين تبص.', 'Something needs you.')}</h1></div>
        <ul className="grid content-center gap-2">{d.alerts.length === 0 ? <li className="flex items-center gap-2 text-lg"><Icon name="check" />{t('مفيش حاجة متأخرة ولا بلاغ مفتوح.', 'Nothing is late and no report is open.')}</li> : d.alerts.map((a) => { const x = alerts[a.code]!; return <li key={a.code}><Link href={x[2]} className="flex min-h-11 items-center justify-between gap-3 border-b-2 border-on-line text-lg font-semibold hover:bg-on-line/10"><span><b className="font-display text-2xl">{num(a.count, l)}</b> {t(x[0], x[1])}</span><Icon name="arrow" /></Link></li>; })}</ul>
      </header>
      <dl className="mb-8 grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-3 xl:grid-cols-6"><Figure n={num(d.createdToday, l)} label={t('شحنة في ٢٤ ساعة', 'parcels in 24 hours')} /><Figure n={num(d.deliveredToday, l)} label={t('وصلت', 'arrived')} tone="ok" /><Figure n={num(d.waitingForMatch, l)} label={t('مستنية مشوار', 'waiting for a trip')} {...(d.waitingForMatch ? { tone: 'warn' as const } : {})} /><Figure n={num(d.tripsNext24h, l)} label={t('مشوار جاي', 'trips coming')} /><Figure n={money(d.revenueToday, l)} label={t('إيراد في ٢٤ ساعة', 'revenue in 24 hours')} /><Figure n={money(d.cashHeld, l)} label={t('كاش مع الناس', 'cash with people')} /></dl>
      <div className="grid items-start gap-6 xl:grid-cols-[1.9fr_1fr]">
        <Panel title={t('الشبكة في الـ ٢٤ ساعة الجاية', 'The network over the next 24 hours')}>{m.data ? <City areas={m.data.areas} flows={m.data.flows.map((f) => ({ ...f, label: t(`${num(f.n, l)} مشوار`, `${num(f.n, l)} trips`) }))} label={t('خريطة المناطق: سُمك الخط هو عدد المشاوير', 'Map of areas: thicker lines carry more trips')} /> : <Loading rows={2} />}
          <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink-muted"><span>{t('الخط: مشاوير', 'Line: trips')}</span><span className="inline-flex items-center gap-2"><i className="size-3 rounded-full bg-mango" />{t('مستنية مشوار', 'Waiting')}</span><span className="inline-flex items-center gap-2"><i className="size-3 rounded-full bg-sky" />{t('في السكة', 'Moving')}</span></p></Panel>
        <Panel title={t('الشحنات بحالاتها', 'Parcels by state')}><Bars items={states.map(([s, n]) => ({ name: stateLabel(s, l), n }))} color="aubergine" /></Panel>
      </div>
    </>
  );
}
export function Demand() {
  const { l, t } = useT(), q = useApi<{ items: { from: string; to: string; parcels: number; trips: number }[] }>('/admin/demand'), m = useApi<Map_>('/admin/map');
  const [only, setOnly] = useState<string | null>(null);
  if (q.error) return <Failed error={q.error} />;
  if (!q.data || !m.data) return <Loading />;
  const area = (id: string): string => { const a = m.data.areas.find((x) => x.id === id); return a ? (l === 'ar' ? a.nameAr : a.nameEn) : id; };
  // Trips are counted over the planned days ahead, parcels over the last 30 days.
  const rows = q.data.items.filter((r) => !only || r.from === only || r.to === only);
  const missing = rows.filter((r) => r.parcels > r.trips);
  return (
    <>
      <PageHead title={t('نكبر فين؟', 'Where to grow next')} lead={t('الأحمر: طلب أكتر من المشاوير، محتاجين ناس. الأصفر: مشاوير أكتر من الطلب، محتاجين شركات. الطرود من آخر ٣٠ يوم، والمشاوير هي المتخططة لقدّام.', 'Red: more parcels than trips, so recruit commuters. Yellow: more trips than parcels, so recruit companies. Parcels cover the last 30 days; trips are those planned ahead.')}>{only ? <button type="button" onClick={() => setOnly(null)} className="min-h-11 font-semibold underline">{t('كل المناطق', 'Every area')}</button> : null}</PageHead>
      <div className="grid items-start gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel><City areas={m.data.areas} onPick={setOnly} flows={rows.map((r) => ({ from: r.from, to: r.to, n: Math.abs(r.parcels - r.trips) + 1, color: r.parcels > r.trips ? 'var(--bad)' : 'var(--mango)', label: `${area(r.from)} > ${area(r.to)}` }))} label={t('خريطة الفرق بين الطلب والمشاوير', 'Map of the gap between demand and trips')} /></Panel>
        <Panel title={t('أول أماكن نجيب فيها ناس', 'Recruit commuters here first')} line="bad">{missing.length === 0 ? <Empty title={t('كل الطلب متغطي بمشاوير', 'Every request is covered by trips')} /> : <ol className="divide-y divide-grout">{missing.slice(0, 6).map((r) => <li key={`${r.from}${r.to}`} className="flex justify-between gap-3 py-2.5"><b>{area(r.from)} {l === 'ar' ? '←' : '→'} {area(r.to)}</b><span>{t(`ناقص ${num(r.parcels - r.trips, l)}`, `${num(r.parcels - r.trips, l)} short`)}</span></li>)}</ol>}</Panel>
        <div className="xl:col-span-2"><Table label={t('الطلب والمشاوير', 'Demand and trips')} rows={rows} id={(r) => `${r.from}>${r.to}`} search={(r) => `${area(r.from)} ${area(r.to)}`} empty={<Empty title={t('لسه مفيش بيانات', 'No data yet')} />} columns={[{ key: 'f', head: t('من', 'From'), cell: (r) => area(r.from), sort: (r) => area(r.from) }, { key: 't', head: t('إلى', 'To'), cell: (r) => area(r.to), sort: (r) => area(r.to) }, { key: 'p', head: t('طرود', 'Parcels'), end: true, cell: (r) => num(r.parcels, l), sort: (r) => r.parcels }, { key: 's', head: t('مشاوير', 'Trips'), end: true, cell: (r) => num(r.trips, l), sort: (r) => r.trips }, { key: 'g', head: t('الفرق', 'Gap'), end: true, cell: (r) => <b className={r.parcels > r.trips ? 'text-bad' : ''}>{num(r.trips - r.parcels, l)}</b>, sort: (r) => r.trips - r.parcels }]} /></div>
      </div>
    </>
  );
}
export function Analytics() {
  const { l, t } = useT(), q = useApi<Stats>('/admin/analytics');
  if (q.error) return <Failed error={q.error} />;
  if (!q.data) return <Loading />;
  const d = q.data, arrived = d.delivered.reduce((s, x) => s + x.n, 0), onTime = d.delivered.reduce((s, x) => s + x.onTime, 0);
  return (
    <>
      <PageHead title={t('آخر ٣٠ يوم', 'The last 30 days')} />
      <div className="grid items-start gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Panel><Days items={d.created} label={t('شحنات جديدة', 'New parcels')} color="aubergine" /></Panel><Panel><Days items={d.delivered} label={t('وصلت', 'Arrived')} color="pistachio" /></Panel><Panel><Days items={d.revenue.map((r) => ({ day: r.day, n: r.amount }))} label={t('إيراد المنصة', 'Platform revenue')} color="mango" format={(n) => money(n, l)} /></Panel>
        <Panel title={t('بتتبعت إيه؟', 'What is sent')}><Bars items={d.byCategory.map((c) => ({ name: categoryLabel(c.category, l), n: c.n }))} /></Panel>
        <Panel title={t('الناس اللي ماشية', 'Commuters')}><Bars items={Object.entries(d.commuters as Record<string, number>).map(([s, n]) => ({ name: statusLabel(s, l), n }))} color="sky" /></Panel>
        <Panel title={t('الجودة', 'Quality')}><dl className="grid grid-cols-2 gap-5"><Figure n={arrived ? `${num((onTime / arrived) * 100, l)}${l === 'ar' ? '٪' : '%'}` : '—'} label={t('في الميعاد', 'on time')} tone="ok" /><Figure n={num(d.relayParcels, l)} label={t('طرد اتوصّل على مراحل', 'relay parcels')} /></dl></Panel>
      </div>
    </>
  );
}
