import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import type { Trip } from '@/api/types';
import { api } from '@/lib/api';
import { num } from '@/lib/format';
import { statusLabel, transportLabel } from '@/lib/labels';
import { useAction, useApi, useNetwork } from '@/lib/query';
import { useT } from '@/lib/t';
import { DayStrip } from '@/ui/clock';
import { Button, Empty, Failed, Loading, Tag } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { Sheet } from '@/ui/sheet';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

export default function Trips() {
  const { l, t } = useT(), { c } = useTheme(), router = useRouter(), { short } = useNetwork(), q = useApi<{ items: Trip[] }>('/trips'), [gone, setGone] = useState<Trip | null>(null);
  const pause = useAction((x: Trip) => api('PATCH', `/trips/${x.id}`, { status: x.status === 'active' ? 'paused' : 'active' })), remove = useAction((id: string) => api('DELETE', `/trips/${id}`), t('اتمسح، ومعاه كل مواعيده', 'Deleted, with all its dates'), () => setGone(null));
  return (
    <Screen root who="walkB" title={t('مشاويري', 'My trips')} lead={t('محدش بيشوفها غيرك.', 'Nobody sees them but you.')} action={<Button icon="line" onPress={() => router.push('/trip/new')}>{t('ارسم مشوار', 'Draw a trip')}</Button>}>
      {!q.data ? (q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : <Loading />) : q.data.items.length === 0 ? <Empty who="microbus" title={t('لسه مارسمتش مشوارك', 'No trips yet')}>{t('ارسم السكة اللي بتركبها كل يوم مرة واحدة، والباقي علينا.', 'Draw the way you ride every day once. We do the rest.')}</Empty>
        : q.data.items.map((x) => { const off = x.status === 'paused'; return (
          <View key={x.id} style={{ gap: 12, opacity: off ? 0.72 : 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 6, borderColor: c.ink, backgroundColor: c.surface }} /><Hx w="bold" size={23}>{short(x.fromPointId)}</Hx><View style={{ flex: 1, height: 9, backgroundColor: off ? c.grout : c.mango }} /><Hx w="bold" size={23}>{short(x.toPointId)}</Hx><View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 6, borderColor: c.ink, backgroundColor: c.surface }} /></View>
            <DayStrip label={t('مواعيد المشوار في الأسبوع', 'Times of the trip in the week')} value={x.schedule.map((s) => s.weekday)} times={Object.fromEntries(x.schedule.map((s) => [s.weekday, s.departsAt.slice(0, 5)]))} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}><Tx size={15} color={c.inkMuted} style={{ flexShrink: 1 }}>{transportLabel(x.transportMode, l)}{t('، تزوّد لحد ', ', up to ')}{num(x.detourLimitMin, l)}{t(' دقيقة', ' extra min')}</Tx>{off ? <Tag tone="warn">{statusLabel(x.status, l)}</Tag> : null}</View>
            <View style={{ flexDirection: 'row', gap: 10 }}><Button small tone="line" style={{ flex: 1 }} icon={off ? 'play' : 'pause'} busy={pause.isPending && pause.variables?.id === x.id} onPress={() => pause.mutate(x)}>{off ? t('شغّله', 'Resume') : t('وقّفه', 'Pause')}</Button><Button small tone="quiet" icon="bin" onPress={() => setGone(x)}>{t('امسحه', 'Delete')}</Button></View>
          </View>); })}
      <Sheet open={gone !== null} onClose={() => setGone(null)} title={t('تمسح المشوار؟', 'Delete this trip?')}><Tx>{t('هنمسحه ومعاه كل مواعيده الجاية. لو عايز ترتاح شوية، وقّفه بس.', 'It goes with all its coming dates. If you only want a break, pause it instead.')}</Tx><Button tone="bad" busy={remove.isPending} onPress={() => { if (gone) remove.mutate(gone.id); }}>{t('امسحه', 'Delete it')}</Button><Button tone="line" onPress={() => setGone(null)}>{t('سيبه', 'Keep it')}</Button></Sheet>
    </Screen>
  );
}
