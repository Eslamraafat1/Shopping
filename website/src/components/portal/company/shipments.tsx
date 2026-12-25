'use client';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Icon } from '@/components/ui/icon';
import { Button, Code, Empty, Failed, inputClass, Loading } from '@/components/ui/kit';
import { StateLine } from '@/components/ui/state-line';
import { Table } from '@/components/ui/table';
import { shipmentStates } from '@/engines/shipment-state';
import { Link } from '@/i18n/navigation';
import { api } from '@/lib/api';
import { money, when } from '@/lib/format';
import { stateLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { usePoints } from '@/lib/use-api';
import { useCompany } from '../context';
import { PageHead } from '../shell';
import type { ShipmentRow } from './types';

export function Shipments() {
  const { l, t } = useT(), c = useCompany(), router = useRouter(), { name } = usePoints(), [state, setState] = useState('');
  const q = useInfiniteQuery({ queryKey: ['shipments', c.id, state], initialPageParam: '', getNextPageParam: (p: { nextCursor: string | null }) => p.nextCursor ?? undefined,
    queryFn: ({ pageParam }) => api<{ items: ShipmentRow[]; nextCursor: string | null }>('GET', `/companies/${c.id}/shipments?limit=50${state ? `&state=${state}` : ''}${pageParam ? `&cursor=${pageParam}` : ''}`) });
  const rows = q.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <>
      <PageHead title={t('الشحنات', 'Shipments')}><Link href={`/${c.base}/new`} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-aubergine px-5 font-display font-semibold text-on-aubergine"><Icon name="add" />{t('شحنة جديدة', 'New shipment')}</Link></PageHead>
      {q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : q.isPending ? <Loading /> : (
        <Table label={t('الشحنات', 'Shipments')} rows={rows} id={(r) => r.id} search={(r) => `${r.code} ${r.reference ?? ''} ${r.description} ${r.recipientFirstName} ${name(r.destinationPointId)}`} onRow={(r) => router.push(`/${l}/${c.base}/shipments/${r.id}`)}
          tools={<label><span className="sr-only">{t('الحالة', 'State')}</span><select value={state} onChange={(e) => setState(e.target.value)} className={inputClass}><option value="">{t('كل الحالات', 'Every state')}</option>{shipmentStates.map((s) => <option key={s} value={s}>{stateLabel(s, l)}</option>)}</select></label>}
          empty={<Empty title={t('لسه مفيش شحنات هنا', 'No parcels here yet')}><Link className="font-semibold underline" href={`/${c.base}/new`}>{t('ابعت أول أوردر', 'Send your first order')}</Link></Empty>}
          columns={[
            { key: 'what', head: t('الشحنة', 'Parcel'), cell: (r) => <Link href={`/${c.base}/shipments/${r.id}`} className="hover:underline">{r.description}<span className="block text-sm font-normal text-ink-muted"><Code>{r.reference ?? r.code}</Code></span></Link>, sort: (r) => r.description },
            { key: 'who', head: t('المستلم', 'Buyer'), cell: (r) => r.recipientFirstName, sort: (r) => r.recipientFirstName },
            { key: 'to', head: t('رايحة', 'To'), cell: (r) => name(r.destinationPointId) },
            { key: 'state', head: t('الحالة', 'State'), cell: (r) => <StateLine state={r.state} />, sort: (r) => r.state },
            { key: 'due', head: t('الميعاد', 'Due'), cell: (r) => <span className="whitespace-nowrap">{when(r.deadline, l)}</span>, sort: (r) => r.deadline },
            { key: 'cod', head: t('كاش', 'Cash'), end: true, cell: (r) => (r.cod ? money(r.cod, l) : '—'), sort: (r) => r.cod },
            { key: 'price', head: t('الشحن', 'Shipping'), end: true, cell: (r) => money(r.price, l), sort: (r) => r.price },
          ]} />)}
      {q.hasNextPage ? <Button tone="line" className="mx-auto mt-4 flex" busy={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>{t('حمّل الأقدم', 'Load older')}</Button> : null}
    </>
  );
}
