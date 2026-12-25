'use client';
import { StateLine } from '@/components/ui/state-line';
import { Empty, Failed, Loading, Panel } from '@/components/ui/kit';
import { Icon } from '@/components/ui/icon';
import { Link } from '@/i18n/navigation';
import { money, num } from '@/lib/format';
import { useT } from '@/lib/t';
import { useApi, usePoints } from '@/lib/use-api';
import { useCompany } from '../context';
import { PageHead } from '../shell';
import type { OverviewData, ShipmentRow, Wallet } from './types';

const stations = [['draft', 'confirmed'], ['matching', 'matched'], ['sealed'], ['picked_up', 'in_transit'], ['ready_for_handover', 'rescheduled'], ['delivered', 'settled']] as const;
const needs = ['draft', 'matched', 'handover_failed', 'incident', 'returning'];

export function Overview() {
  const { l, t } = useT(), c = useCompany(), { name } = usePoints();
  const o = useApi<OverviewData>(`/companies/${c.id}/overview`), w = useApi<Wallet>(`/companies/${c.id}/wallet`), s = useApi<{ items: ShipmentRow[] }>(`/companies/${c.id}/shipments?limit=100`);
  if (o.error) return <Failed error={o.error} retry={() => void o.refetch()} />;
  if (!o.data || !s.data) return <Loading />;
  const count = (states: readonly string[]): number => states.reduce((n, x) => n + ((o.data.states as Record<string, number>)[x] ?? 0), 0);
  const todo = s.data.items.filter((x) => needs.includes(x.state));
  const names = [t('مسودات', 'Drafts'), t('بندوّر أو لقينا', 'Finding a trip'), t('متختمة', 'Sealed'), t('في السكة', 'On the way'), t('مستنية المستلم', 'Waiting for the buyer'), t('وصلت', 'Delivered')];
  const max = Math.max(1, ...o.data.days.map((d) => d.n));
  return (
    <>
      <PageHead title={t('شبكتك دلوقتي', 'Your network now')}><Link href={`/${c.base}/new`} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-aubergine px-5 font-display font-semibold text-on-aubergine"><Icon name="add" />{t('شحنة جديدة', 'New shipment')}</Link></PageHead>
      {c.status !== 'verified' ? <p className="mb-6 border-s-8 border-warn bg-surface p-4">{t('حسابك تحت المراجعة. تقدر تجهّز شحناتك من دلوقتي، وهتتأكد أول ما نوثّق الشركة.', 'Your account is being reviewed. You can prepare shipments now; they can be confirmed once the company is verified.')}</p> : null}
      <section aria-label={t('شحناتك على الخط', 'Your parcels on the line')} className="relative mb-8 rounded-md bg-sky px-2 py-6 text-on-line md:px-6">
        <span aria-hidden className="absolute inset-x-6 top-[4.1rem] hidden h-3 rounded-full bg-on-line md:block" />
        <ol className="grid grid-cols-3 gap-y-6 md:grid-cols-6">
          {stations.map((g, i) => { const n = count(g); return <li key={g[0]} className="relative grid justify-items-center gap-2 text-center"><span className={`grid size-20 place-items-center rounded-full border-[6px] border-on-line font-display text-3xl font-extrabold tabular-nums ${n > 0 ? 'bg-mango' : 'bg-sky'}`}>{num(n, l)}</span><span className="text-sm font-semibold">{names[i]}</span></li>; })}
        </ol>
      </section>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title={t('محتاجة منك حاجة', 'Needs you')}>
          {todo.length === 0 ? <Empty title={t('مفيش حاجة واقفة عليك.', 'Nothing is waiting on you.')} /> : <ul className="divide-y-2 divide-grout">{todo.slice(0, 8).map((x) => <li key={x.id}><Link href={`/${c.base}/shipments/${x.id}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3 hover:bg-grout/30"><span><b>{x.description}</b><span className="block text-sm text-ink-muted">{x.recipientFirstName}{t('، ', ', ')}{name(x.destinationPointId)}</span></span><StateLine state={x.state} /></Link></li>)}</ul>}
        </Panel>
        <div className="grid content-start gap-6">
          <Panel title={t('فلوسك', 'Your money')} action={<Link href={`/${c.base}/wallet`} className="font-semibold underline">{t('المحفظة', 'Wallet')}</Link>}>
            <p className="font-display text-4xl font-extrabold">{w.data ? money(w.data.available, l) : '…'}</p><p className="text-ink-muted">{t('جاهزة للتحويل', 'ready to pay out')}</p>
            {w.data && w.data.withCarriers > 0 ? <p className="mt-3">{t(`و${money(w.data.withCarriers, l)} كاش لسه في الطريق.`, `Another ${money(w.data.withCarriers, l)} in cash is still on its way.`)}</p> : null}
          </Panel>
          <Panel title={t('آخر ٣٠ يوم', 'Last 30 days')}>
            <dl className="mb-4 grid grid-cols-3 gap-2 text-center">{[[o.data.last30Days.created, t('شحنة', 'parcels')], [o.data.last30Days.delivered, t('وصلت', 'arrived')], [o.data.last30Days.onTime, t('في الميعاد', 'on time')]].map(([n, x]) => <div key={x} className="grid"><dt className="order-2 text-sm text-ink-muted">{x}</dt><dd className="font-display text-3xl font-bold tabular-nums">{num(n as number, l)}</dd></div>)}</dl>
            {o.data.days.length > 0 ? <div className="flex h-24 items-end gap-1 border-b-4 border-grout" role="img" aria-label={t(`عدد الشحنات كل يوم. أعلى يوم ${num(max, l)}.`, `Parcels each day. The busiest had ${num(max, l)}.`)}>{o.data.days.map((d) => <span key={d.day} className="min-w-1.5 flex-1 rounded-t-sm bg-sky" style={{ height: `${(d.n / max) * 100}%` }} title={`${d.day}: ${d.n}`} />)}</div> : null}
          </Panel>
        </div>
      </div>
    </>
  );
}
