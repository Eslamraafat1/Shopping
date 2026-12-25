import { useRouter } from 'expo-router';
import { View } from 'react-native';
import type { Shipment } from '@/api/types';
import { money, when } from '@/lib/format';
import { stateLabel } from '@/lib/labels';
import { useNetwork } from '@/lib/query';
import { useT } from '@/lib/t';
import { Icon } from '@/ui/icon';
import { Press } from '@/ui/kit';
import { StateLine } from '@/ui/state-line';
import { Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

export function ShipmentRow({ s, first = false }: { s: Shipment; first?: boolean }) {
  const { l, t } = useT(), { c } = useTheme(), { short } = useNetwork(), router = useRouter(), open = !['delivered', 'settled', 'returned', 'cancelled'].includes(s.state);
  return <Press onPress={() => router.push(`/shipment/${s.id}`)} accessibilityLabel={`${s.description}، ${s.recipientFirstName}، ${stateLabel(s.state, l)}`} style={{ paddingVertical: 14, gap: 8, borderTopWidth: first ? 0 : 2, borderColor: c.grout }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 14, alignItems: 'center' }}><View style={{ flex: 1 }}><Tx w="bold" size={17} numberOfLines={1}>{s.description}</Tx><Tx size={14} color={c.inkMuted}>{t(`لـ ${s.recipientFirstName} في ${short(s.destinationPointId)}`, `To ${s.recipientFirstName} in ${short(s.destinationPointId)}`)}{s.cod ? ` · ${t('كاش', 'cash')} ${money(s.cod, l)}` : ''}</Tx></View><Icon name="arrow" size={18} color={c.inkMuted} /></View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}><StateLine state={s.state} />{open ? <Tx size={13} color={c.inkMuted}>{when(s.deadline, l)}</Tx> : null}</View>
  </Press>;
}
