'use client';
import { Bars, Days, Figure } from '@/components/ui/chart';
import { Empty, Failed, Loading, Panel } from '@/components/ui/kit';
import type { Json } from '@/lib/api';
import { money, num } from '@/lib/format';
import { categoryLabel, failLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useApi } from '@/lib/use-api';
import type { companyAnalytics } from '@/server/company';
import { useCompany } from '../context';
import { PageHead } from '../shell';

export function Analytics() {
  const { l, t } = useT(), c = useCompany(), q = useApi<Json<Awaited<ReturnType<typeof companyAnalytics>>>>(`/companies/${c.id}/analytics`);
  if (q.error) return <Failed error={q.error} />;
  if (!q.data) return <Loading />;
  const d = q.data, s = d.totals, share = (n: number, of: number): string => (of ? `${num((n / of) * 100, l)}${l === 'ar' ? '٪' : '%'}` : '—');
  return (
    <>
      <PageHead title={t('أرقامك في ٣٠ يوم', 'Your last 30 days')} />
      <dl className="mb-8 grid grid-cols-2 gap-6 md:grid-cols-3 xl:grid-cols-6"><Figure n={num(s.total, l)} label={t('شحنة', 'parcels')} /><Figure n={num(s.delivered, l)} label={t('وصلت', 'arrived')} tone="ok" /><Figure n={share(s.onTime, s.delivered)} label={t('في الميعاد', 'on time')} /><Figure n={share(s.returned, s.total)} label={t('رجعت', 'came back')} /><Figure n={s.delivered ? t(`${num(s.hours, l)} س`, `${num(s.hours, l)} h`) : '—'} label={t('متوسط الوقت', 'average time')} /><Figure n={money(s.cod, l)} label={t('كاش اتحصّل', 'cash collected')} /></dl>
      {s.total === 0 ? <Panel><Empty title={t('الأرقام بتبدأ من أول شحنة', 'Numbers start with your first parcel')} /></Panel> : <div className="grid items-start gap-6 lg:grid-cols-2"><Panel><Days items={d.created} label={t('شحنات اتعملت', 'Parcels created')} /></Panel><Panel><Days items={d.deliveredDays} label={t('شحنات وصلت', 'Parcels arrived')} color="pistachio" /></Panel><Panel title={t('رايحة فين؟', 'Where they go')}><Bars items={d.places.map((p) => ({ name: p[l], n: p.n }))} color="sky" /></Panel><Panel title={t('بتبعت إيه؟', 'What you send')}><Bars items={d.categories.map((p) => ({ name: categoryLabel(p.category, l), n: p.n }))} /></Panel><Panel title={t('ليه ماتسلّمتش من أول مرة؟', 'Why a first try failed')}>{d.failed.length === 0 ? <Empty title={t('مفيش تسليم فشل', 'No failed handovers')} /> : <Bars items={d.failed.map((f) => ({ name: failLabel(f.reason, l), n: f.n }))} color="aubergine" />}</Panel></div>}
    </>
  );
}
