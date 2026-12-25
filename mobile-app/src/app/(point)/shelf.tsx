import { View } from 'react-native';
import { usePoint } from '@/features/point';
import { money, num, when } from '@/lib/format';
import { sizeShort } from '@/lib/labels';
import { useT } from '@/lib/t';
import { Empty, Failed, Loading } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { StateLine } from '@/ui/state-line';
import { Code, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

/** The real shelf, drawn: every place is a slot and every parcel a box on it. */
export default function Shelf() {
  const { l, t } = useT(), { c } = useTheme(), h = usePoint(30_000), d = h.data;
  return (
    <Screen root line="aubergine" title={t('الرف', 'The shelf')} lead={d ? t(`${num(d.shelf.length, l)} من ${num(d.capacity, l)} مكان`, `${num(d.shelf.length, l)} of ${num(d.capacity, l)} places used`) : undefined}>
      {!d ? (h.error ? <Failed error={h.error} retry={() => void h.refetch()} /> : <Loading />) : <>
        <View aria-hidden style={{ gap: 12 }}>{Array.from({ length: Math.ceil(d.capacity / 8) }, (_, r) => <View key={r}><View style={{ flexDirection: 'row', height: 34, alignItems: 'flex-end', paddingHorizontal: 6 }}>{Array.from({ length: 8 }, (_x, i) => { const p = d.shelf[r * 8 + i], inUse = r * 8 + i < d.capacity; return <View key={i} style={{ flex: 1, alignItems: 'center' }}>{p ? <View style={{ width: p.size === 'S' ? 18 : p.size === 'M' ? 25 : 32, height: p.size === 'S' ? 16 : p.size === 'M' ? 23 : 31, backgroundColor: c.mango, borderWidth: 3, borderBottomWidth: 0, borderColor: '#2b0f25', borderTopStartRadius: 3, borderTopEndRadius: 3 }} /> : inUse ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.grout, marginBottom: 6 }} /> : null}</View>; })}</View><View style={{ height: 8, borderRadius: 3, backgroundColor: c.ink }} /></View>)}</View>
        {d.shelf.length === 0 ? <Empty who="standB" title={t('الرف فاضي', 'The shelf is empty')} /> : <View>{d.shelf.map((r, i) => <View key={r.id} accessible style={{ gap: 6, paddingVertical: 14, borderTopWidth: i ? 2 : 0, borderColor: c.grout }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Code size={18}>{r.code}</Code>{r.cod ? <Tx w="bold" color={c.warn}>{t(`كاش ${money(r.cod, l)}`, `Cash ${money(r.cod, l)}`)}</Tx> : null}</View><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}><StateLine state={r.state} /><Tx size={14} color={c.inkMuted}>{sizeShort(r.size, l)} · {when(r.since, l)}</Tx></View></View>)}</View>}</>}
    </Screen>
  );
}
