import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Overview, Shipment, Wallet } from '@/api/types';
import { useCompany } from '@/features/company';
import { ShipmentRow } from '@/features/shipment-row';
import { money, num } from '@/lib/format';
import { useApi } from '@/lib/query';
import { useT } from '@/lib/t';
import { Button, Empty, Failed, Loading, Note, Panel, Press, Section } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

const stations = [['draft', 'confirmed'], ['matching', 'matched'], ['sealed'], ['picked_up', 'in_transit'], ['ready_for_handover', 'rescheduled'], ['delivered', 'settled']] as const;
const needs = ['draft', 'matched', 'handover_failed', 'incident', 'returning'];
export default function CompanyHome() {
  const { l, t } = useT(), { c: k } = useTheme(), c = useCompany(), router = useRouter(), o = useApi<Overview>(c ? `/companies/${c.id}/overview` : null, 60_000), w = useApi<Wallet>(c ? `/companies/${c.id}/wallet` : null), s = useApi<{ items: Shipment[] }>(c ? `/companies/${c.id}/shipments?limit=100` : null, 60_000);
  const todo = (s.data?.items ?? []).filter((x) => needs.includes(x.state)), line = c?.line ?? 'sky';
  return (
    <Screen root who={c?.carrier ? 'walkH' : 'walkA'} line={line} title={c?.data?.name ?? t('شبكتك دلوقتي', 'Your network now')} lead={s.data ? (todo.length ? t(`${num(todo.length, l)} محتاجة منك حاجة`, todo.length === 1 ? '1 needs you' : `${num(todo.length, l)} need you`) : t('مفيش حاجة واقفة عليك', 'Nothing is waiting on you')) : undefined} action={<Button icon="add" onPress={() => router.push('/new-shipment')}>{t('شحنة جديدة', 'New shipment')}</Button>}>
      {o.error && !o.data ? <Failed error={o.error} retry={() => void o.refetch()} /> : !o.data || !s.data || !c ? <Loading /> : <>
        {c.data && !c.verified ? <Note icon="clock">{t('حسابك تحت المراجعة. تقدر تجهّز شحناتك من دلوقتي، وهتتأكد أول ما نوثّق الشركة.', 'Your account is being reviewed. You can prepare shipments now; they can be confirmed once the company is verified.')}</Note> : null}
        <Loop counts={stations.map((g) => g.reduce((n, x) => n + (o.data.states[x] ?? 0), 0))} line={line} />
        <Section title={t('محتاجة منك', 'Needs you')}>{todo.length === 0 ? <Empty who="standA" title={t('كله ماشي لوحده', 'It is all moving')} /> : <View>{todo.slice(0, 6).map((x, i) => <ShipmentRow key={x.id} s={x} first={i === 0} />)}</View>}</Section>
        <Press onPress={() => router.push('/wallet')} accessibilityLabel={t(`المحفظة: ${money(w.data?.available ?? 0, l)} جاهزة للتحويل`, `Wallet: ${money(w.data?.available ?? 0, l)} ready to pay out`)}><Panel style={{ borderTopWidth: 9, borderColor: k[line] }}><Tx color={k.inkMuted}>{t('جاهزة للتحويل', 'Ready to pay out')}</Tx><Hx size={38} accessibilityRole="text">{w.data ? money(w.data.available, l) : '…'}</Hx>{w.data && w.data.withCarriers > 0 ? <Tx>{t(`و${money(w.data.withCarriers, l)} كاش لسه في الطريق.`, `Another ${money(w.data.withCarriers, l)} in cash is still on its way.`)}</Tx> : null}</Panel></Press>
        <Section title={t('آخر ٣٠ يوم', 'Last 30 days')}><View style={{ flexDirection: 'row' }}>{([[o.data.last30Days.created, t('اتبعتت', 'sent')], [o.data.last30Days.delivered, t('وصلت', 'arrived')], [o.data.last30Days.onTime, t('في الميعاد', 'on time')]] as const).map(([n, x]) => <View key={x} accessible style={{ flex: 1 }}><Hx size={40} accessibilityRole="text">{num(n, l)}</Hx><Tx w="medium">{x}</Tx></View>)}</View></Section></>}
    </Screen>
  );
}
/** Every parcel of the company on one line, folded once so it fits a phone. */
function Loop({ counts, line }: { counts: number[]; line: 'sky' | 'pistachio' | 'mango' | 'aubergine' }) {
  const { l, t, rtl } = useT(), { c } = useTheme(), [w, setW] = useState(0), D = 66, y0 = D / 2 + 2, y1 = y0 + 128, x0 = w / 6, x2 = (w * 5) / 6, r = 26, edge = w - 10;
  const names = [t('مسودات', 'Drafts'), t('بندوّر أو لقينا', 'Finding a trip'), t('متختمة', 'Sealed'), t('في السكة', 'On the way'), t('مستنية المستلم', 'Waiting'), t('وصلت', 'Delivered')];
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: y1 + D / 2 + 34 }}>{w ? <>
      <Svg width={w} height={y1 + 20} style={{ position: 'absolute', ...(rtl ? { transform: [{ scaleX: -1 }] } : {}) }}><Path d={`M${x0} ${y0}H${edge - r}Q${edge} ${y0} ${edge} ${y0 + r}V${y1 - r}Q${edge} ${y1} ${edge - r} ${y1}H${x0}`} stroke={c.ink} strokeWidth={17} fill="none" strokeLinecap="round" /><Path d={`M${x0} ${y0}H${edge - r}Q${edge} ${y0} ${edge} ${y0 + r}V${y1 - r}Q${edge} ${y1} ${edge - r} ${y1}H${x0}`} stroke={c[line]} strokeWidth={9} fill="none" strokeLinecap="round" /></Svg>
      {counts.map((n, i) => { const back = i > 2, x = back ? x2 - ((i - 3) * (x2 - x0)) / 2 : x0 + (i * (x2 - x0)) / 2; return <View key={names[i]} accessible accessibilityLabel={`${names[i]!}: ${num(n, l)}`} style={{ position: 'absolute', top: (back ? y1 : y0) - D / 2, start: x - w / 6, width: w / 3, alignItems: 'center' }}><View style={{ width: D, height: D, borderRadius: D / 2, borderWidth: 7, borderColor: c.ink, backgroundColor: n > 0 ? c.mango : c.surface, alignItems: 'center', justifyContent: 'center' }}><Hx size={26} color={n > 0 ? '#2b0f25' : c.inkMuted} accessibilityRole="text" maxFontSizeMultiplier={1.1}>{num(n, l)}</Hx></View><Tx w="semi" size={13} center maxFontSizeMultiplier={1.2} style={{ backgroundColor: c.bg, paddingHorizontal: 5, borderRadius: 4, lineHeight: 22, marginTop: 4 }}>{names[i]!}</Tx></View>; })}</> : null}</View>
  );
}
