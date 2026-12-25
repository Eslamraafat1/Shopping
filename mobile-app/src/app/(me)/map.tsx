import { useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import type { Trip } from '@/api/types';
import { useCommuter } from '@/features/commuter';
import { day, money, num } from '@/lib/format';
import { useApi, useNetwork } from '@/lib/query';
import { clockText } from '@/lib/rtl';
import { useT } from '@/lib/t';
import { between, buildNetwork } from '@/map/layout';
import { LineMap, type Drawn } from '@/map/line-map';
import { DayStrip, shortDays } from '@/ui/clock';
import { Failed, Loading, Section } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

const DAY = 86_400_000;
/** The lines you ride on the map, and what was settled for you in the last seven days. */
export default function Week() {
  const { l, t } = useT(), { c } = useTheme(), { width } = useWindowDimensions(), w = Math.min(width, 640), h = 430, net = useNetwork(), trips = useApi<{ items: Trip[] }>('/trips'), me = useCommuter(), [picked, setPicked] = useState<number[]>([]), [now] = useState(() => Date.now());
  const active = useMemo(() => (trips.data?.items ?? []).filter((x) => x.status === 'active'), [trips.data]), shown = picked.length ? active.filter((x) => x.schedule.some((s) => picked.includes(s.weekday))) : active, days = [...new Set(active.flatMap((x) => x.schedule.map((s) => s.weekday)))];
  const drawn = useMemo<Drawn[]>(() => { const plan = buildNetwork(net.points, net.lines, { width: w, height: h, padX: 30, padY: 26 }), seen = new Set<string>(); return shown.flatMap((x) => { const ids = between(plan, x.fromPointId, x.toPointId), k = [x.fromPointId, x.toPointId].sort().join(); if (!ids || seen.has(k)) return []; seen.add(k); return [{ ids, color: 'mango' as const }]; }); }, [net.lines, net.points, shown, w]);
  const week = Array.from({ length: 7 }, (_, i) => { const at = now - (6 - i) * DAY, key = day(at, 'en'), sum = (me.data?.statement ?? []).filter((e) => e.kind === 'shipment_settled' && e.amount > 0 && day(e.createdAt, 'en') === key); return { at, n: sum.length, amount: sum.reduce((a, e) => a + e.amount, 0) }; }), total = week.reduce((a, x) => a + x.amount, 0), count = week.reduce((a, x) => a + x.n, 0), top = Math.max(1, ...week.map((x) => x.amount));
  return (
    <Screen root title={t('أسبوعي', 'My week')} lead={t('الخطوط اللي بتركبها، ومحدش شايفها غيرك.', 'The lines you ride. Only you can see this.')}>
      {trips.error && !trips.data ? <Failed error={trips.error} retry={() => void trips.refetch()} /> : !trips.data || !net.ready ? <Loading /> : <>
        <View style={{ marginHorizontal: -20, alignItems: 'center' }}><LineMap label={active.length ? t(`خريطة مشاويرك: ${active.map((x) => `${net.short(x.fromPointId)} ${net.short(x.toPointId)}`).join('، ')}`, `Your trips on the map: ${active.map((x) => `${net.short(x.fromPointId)} to ${net.short(x.toPointId)}`).join(', ')}`) : t('خريطة الخطوط', 'The line map')} points={net.points} lines={net.lines} name={net.short} width={w} height={h} drawn={drawn} faint /></View>
        {days.length ? <View style={{ gap: 10 }}><DayStrip label={t('اختار يوم', 'Choose a day')} value={picked.length ? picked : days} onChange={(v) => { const fresh = v.find((x) => !(picked.length ? picked : days).includes(x)) ?? (picked.length ? undefined : days.find((x) => !v.includes(x))); setPicked(fresh === undefined ? [] : [fresh]); }} />
          {shown.map((x) => <View key={x.id} accessible style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><Tx w="semi" style={{ flexShrink: 1 }}>{t(`من ${net.short(x.fromPointId)} لـ ${net.short(x.toPointId)}`, `${net.short(x.fromPointId)} to ${net.short(x.toPointId)}`)}</Tx><Tx w="bold">{clockText((x.schedule[0]?.departsAt ?? '').slice(0, 5), l)}</Tx></View>)}{shown.length === 0 ? <Tx color={c.inkMuted}>{t('مفيش مشاوير في اليوم ده.', 'No trips on that day.')}</Tx> : null}</View> : <Tx color={c.inkMuted}>{t('ارسم مشوارك الأول وهيظهر هنا.', 'Draw your first trip and it shows here.')}</Tx>}
        <Section title={t('اتحاسبلك في آخر ٧ أيام', 'Settled for you in 7 days')}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}><Hx size={44} accessibilityRole="text">{money(total, l)}</Hx><Tx w="semi" style={{ paddingBottom: 10 }}>{t(count === 1 ? 'طرد واحد' : count === 2 ? 'طردين' : `${num(count, l)} ${count > 2 && count < 11 ? 'طرود' : 'طرد'}`, `${num(count, l)} parcel${count === 1 ? '' : 's'}`)}</Tx></View>
          <View accessible accessibilityLabel={week.map((x) => `${day(x.at, l)}: ${money(x.amount, l)}`).join('. ')} style={{ flexDirection: 'row', alignItems: 'flex-end', height: 132 }}>
            <View style={{ position: 'absolute', start: 0, end: 0, bottom: 30, height: 8, backgroundColor: c.ink }} />
            {week.map((x) => <View key={x.at} style={{ flex: 1, alignItems: 'center' }}><View style={{ width: 12, height: x.amount ? 14 + (x.amount / top) * 62 : 0, backgroundColor: c.mango }} /><View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 5, borderColor: c.ink, backgroundColor: x.amount ? c.mango : c.surface, marginBottom: 5, marginTop: -8 }} /><Tx size={12} w="medium" color={c.inkMuted} maxFontSizeMultiplier={1.1} style={{ height: 20 }}>{shortDays(l)[shortDays('en').indexOf(day(x.at, 'en').slice(0, 3))]}</Tx></View>)}
          </View>
        </Section></>}
    </Screen>
  );
}
