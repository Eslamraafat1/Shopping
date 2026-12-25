import { useState } from 'react';
import { View } from 'react-native';
import type { TrustLevel } from '@/api/types';
import { useCommuter } from '@/features/commuter';
import { TextSheet } from '@/features/sheets';
import { api } from '@/lib/api';
import { day, money, num } from '@/lib/format';
import { statusLabel, trustReason } from '@/lib/labels';
import { useApi } from '@/lib/query';
import { useT } from '@/lib/t';
import { Button, Failed, Loading, Section, Tag } from '@/ui/kit';
import { Rail, Stop } from '@/ui/rail';
import { Screen } from '@/ui/screen';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

/** Levels are stops on a line going up. */
export default function Trust() {
  const { l, t } = useT(), { c } = useTheme(), h = useCommuter(), q = useApi<{ items: TrustLevel[] }>('/trust-levels'), [whole, setWhole] = useState(false), [id, setId] = useState<string | null>(null), trust = h.data?.trust, at = trust?.level.level ?? 0, all = [...(q.data?.items ?? [])].sort((a, b) => b.level - a.level);
  if (!trust || !q.data) return <Screen title={t('مستواك', 'Your level')}>{h.error ?? q.error ? <Failed error={h.error ?? q.error} /> : <Loading />}</Screen>;
  return (
    <Screen title={t(`إنت في المستوى ${num(at, l)}`, `You are on level ${num(at, l)}`)} lead={t('المستوى بييجي من التوثيق وتاريخ تسليمك بس. مش من شكلك ولا سكنك ولا إنت ولد ولا بنت.', 'Your level comes only from verification and delivery history. Never from your photo, your area or your gender.')}>
      <Rail>{all.map((x, i) => { const on = x.level === at; return <Stop key={x.level} first={i === 0} last={i === all.length - 1} state={on ? 'now' : x.level < at ? 'past' : 'next'} color={c.mango}><Hx w={on ? 'extra' : 'bold'} size={on ? 27 : 20} color={x.level > at ? c.inkMuted : c.ink}>{t(`المستوى ${num(x.level, l)}`, `Level ${num(x.level, l)}`)}</Hx><Tx color={x.level > at ? c.inkMuted : c.ink}>{t(`${x.maxParcels === 1 ? 'طرد واحد' : x.maxParcels === 2 ? 'طردين' : `${num(x.maxParcels, l)} طرود`} مع بعض، قيمة كل واحد لحد ${money(x.maxParcelValue, l)}، ${x.maxCashHeld ? `وكاش لحد ${money(x.maxCashHeld, l)}` : 'ومن غير كاش'}`, `${num(x.maxParcels, l)} parcel${x.maxParcels === 1 ? '' : 's'} at once, each worth up to ${money(x.maxParcelValue, l)}, and ${x.maxCashHeld ? `cash up to ${money(x.maxCashHeld, l)}` : 'no cash'}`)}</Tx>{on && trust.next ? <Tx w="bold">{t(`فاضلك ${num(trust.next.pointsNeeded, l)} نقطة للمستوى الجاي.`, `${num(trust.next.pointsNeeded, l)} points to the next level.`)}</Tx> : null}</Stop>; })}</Rail>
      <Section title={t('كل تغيير وسببه', 'Every change and why')}>{trust.history.length === 0 ? <Tx color={c.inkMuted}>{t('لسه مفيش تغييرات.', 'No changes yet.')}</Tx> : <View>{trust.history.slice(0, whole ? undefined : 8).map((e, i) => <View key={e.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingVertical: 10, minHeight: 60, borderTopWidth: i ? 2 : 0, borderColor: c.grout }}><View style={{ flexShrink: 1 }}><Tx w="semi" style={e.reversed ? { textDecorationLine: 'line-through' } : undefined}>{trustReason(e.reason, l)}</Tx><Tx size={14} color={c.inkMuted}>{day(e.at, l)}</Tx></View>{e.appealStatus ? <Tag tone={e.appealStatus === 'open' ? 'warn' : 'plain'}>{statusLabel(e.appealStatus, l)}</Tag> : e.reason !== 'delivered_on_time' && !e.reversed ? <Button small tone="quiet" onPress={() => setId(e.id)}>{t('مش موافق؟', 'Disagree?')}</Button> : null}</View>)}{!whole && trust.history.length > 8 ? <Button tone="quiet" onPress={() => setWhole(true)}>{t('وريني اللي قبل كده', 'Show earlier ones')}</Button> : null}</View>}</Section>
      <TextSheet open={id !== null} close={() => setId(null)} title={t('اعترض على ده', 'Appeal this')} label={t('إيه اللي حصل؟', 'What happened?')} min={5} send={(text) => api('POST', `/me/commuter/trust/${id}/appeal`, { text })} done={t('اعتراضك وصل، وحد مننا هيرد.', 'Appeal received. A person will answer.')} />
    </Screen>
  );
}
