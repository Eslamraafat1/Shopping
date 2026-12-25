import { useInfiniteQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import type { Shipment } from '@/api/types';
import { useCompany } from '@/features/company';
import { ShipmentRow } from '@/features/shipment-row';
import { api } from '@/lib/api';
import { useNetwork } from '@/lib/query';
import { useT } from '@/lib/t';
import { Button, Empty, Failed, Field, Loading, Stations } from '@/ui/kit';
import { Screen } from '@/ui/screen';

const groups = { all: null, open: ['draft', 'confirmed', 'matching', 'matched', 'sealed', 'handover_failed', 'incident', 'returning'], way: ['picked_up', 'in_transit', 'ready_for_handover', 'rescheduled'], done: ['delivered', 'settled', 'returned', 'cancelled'] } as const;
export default function Shipments() {
  const { t } = useT(), c = useCompany(), router = useRouter(), { name } = useNetwork(), [group, setGroup] = useState<keyof typeof groups>('all'), [find, setFind] = useState('');
  const q = useInfiniteQuery({ queryKey: [c ? `/companies/${c.id}/shipments` : ''], enabled: c !== null, initialPageParam: '', refetchInterval: 45_000, getNextPageParam: (p: { nextCursor: string | null }) => p.nextCursor ?? undefined, queryFn: ({ pageParam }) => api<{ items: Shipment[]; nextCursor: string | null }>('GET', `/companies/${c!.id}/shipments?limit=50${pageParam ? `&cursor=${pageParam}` : ''}`) });
  const word = find.trim().toLowerCase(), rows = (q.data?.pages.flatMap((p) => p.items) ?? []).filter((s) => (groups[group] === null || (groups[group] as readonly string[]).includes(s.state)) && (!word || `${s.code} ${s.reference ?? ''} ${s.description} ${s.recipientFirstName} ${name(s.destinationPointId)}`.toLowerCase().includes(word)));
  return (
    <Screen root line={c?.line ?? 'sky'} title={t('الشحنات', 'Parcels')} action={<Button icon="add" onPress={() => router.push('/new-shipment')}>{t('شحنة جديدة', 'New shipment')}</Button>}>
      <Stations hideLabel label={t('اعرض', 'Show')} value={group} onChange={setGroup} options={[['all', t('الكل', 'All')], ['open', t('لسه هنا', 'Still here')], ['way', t('في السكة', 'On the way')], ['done', t('خلصت', 'Finished')]]} />
      <Field label={t('دوّر', 'Search')} placeholder={t('اسم، وصف، أو كود', 'Name, description or code')} value={find} onChangeText={setFind} autoCorrect={false} returnKeyType="search" />
      {q.error && !q.data ? <Failed error={q.error} retry={() => void q.refetch()} /> : !q.data ? <Loading /> : rows.length === 0 ? <Empty who="walkE" title={find || group !== 'all' ? t('مفيش حاجة بالشكل ده', 'Nothing matches') : t('ابعت أول أوردر', 'Send your first order')} /> : <View>{rows.map((s, i) => <ShipmentRow key={s.id} s={s} first={i === 0} />)}</View>}
      {q.hasNextPage ? <Button tone="line" busy={q.isFetchingNextPage} onPress={() => void q.fetchNextPage()}>{t('حمّل الأقدم', 'Load older')}</Button> : null}
    </Screen>
  );
}
