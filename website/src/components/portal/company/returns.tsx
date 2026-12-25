'use client';
import { useState } from 'react';
import { Code, Empty, Failed, Loading, Tag } from '@/components/ui/kit';
import { StateLine } from '@/components/ui/state-line';
import { Table } from '@/components/ui/table';
import { Link } from '@/i18n/navigation';
import type { Json } from '@/lib/api';
import { money, when } from '@/lib/format';
import { statusLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useApi, usePoints } from '@/lib/use-api';
import type { listClaims } from '@/server/company';
import { Tabs } from '../admin/data';
import { useCompany } from '../context';
import { PageHead } from '../shell';
import type { ShipmentRow } from './types';

const back = ['handover_failed', 'returning', 'returned'];
export function Returns() {
  const { l, t } = useT(), c = useCompany(), { name } = usePoints(), [tab, setTab] = useState<'returns' | 'claims'>('returns');
  const s = useApi<{ items: ShipmentRow[] }>(`/companies/${c.id}/shipments?limit=100`), k = useApi<{ items: Json<Awaited<ReturnType<typeof listClaims>>> }>(`/companies/${c.id}/claims`);
  if (s.error ?? k.error) return <Failed error={s.error ?? k.error} />;
  if (!s.data || !k.data) return <Loading />;
  const open = (id: string, text: string) => <Link className="underline" href={`/${c.base}/shipments/${id}`}>{text}</Link>;
  return (
    <>
      <PageHead title={t('مرتجعات وتعويضات', 'Returns and claims')} lead={t('طلب التعويض بيتعمل من صفحة الشحنة نفسها، لحد القيمة اللي كتبتها وقت الشحن.', 'Make a claim from the parcel’s own page, up to the value you declared.')} />
      <Tabs label={t('عرض', 'View')} value={tab} onChange={setTab} items={[['returns', t('مرتجعات', 'Returns')], ['claims', t('تعويضات', 'Claims')]]} />
      {tab === 'returns' ? <Table label={t('المرتجعات', 'Returns')} rows={s.data.items.filter((x) => back.includes(x.state))} id={(r) => r.id} search={(r) => `${r.code} ${r.description} ${r.recipientFirstName}`} empty={<Empty title={t('مفيش حاجة راجعة', 'Nothing is coming back')} />} columns={[{ key: 'd', head: t('الشحنة', 'Parcel'), cell: (r) => open(r.id, r.description) }, { key: 'w', head: t('المستلم', 'Buyer'), cell: (r) => `${r.recipientFirstName}${t('، ', ', ')}${name(r.destinationPointId)}` }, { key: 's', head: t('الحالة', 'State'), cell: (r) => <StateLine state={r.state} /> }, { key: 'v', head: t('القيمة', 'Value'), end: true, cell: (r) => money(r.declaredValue, l), sort: (r) => r.declaredValue }]} />
        : <Table label={t('التعويضات', 'Claims')} rows={k.data.items} id={(r) => r.id} empty={<Empty title={t('ماطلبتش تعويضات', 'No claims made')} />} columns={[{ key: 'd', head: t('الشحنة', 'Parcel'), cell: (r) => <>{open(r.shipmentId, r.description)}<span className="block text-sm text-ink-muted"><Code>{r.code}</Code></span></> }, { key: 'r', head: t('السبب', 'Reason'), cell: (r) => <span className="block max-w-md">{r.reason}</span> }, { key: 'a', head: t('المطلوب', 'Claimed'), end: true, cell: (r) => money(r.amount, l) }, { key: 'o', head: t('اتوافق على', 'Approved'), end: true, cell: (r) => (r.approvedAmount === null ? '—' : money(r.approvedAmount, l)) }, { key: 's', head: t('الحالة', 'Status'), cell: (r) => <Tag tone={r.status === 'open' ? 'warn' : r.status === 'declined' ? 'bad' : 'ok'}>{statusLabel(r.status, l)}</Tag> }, { key: 'w', head: t('امتى', 'When'), cell: (r) => when(r.createdAt, l) }]} />}
    </>
  );
}
