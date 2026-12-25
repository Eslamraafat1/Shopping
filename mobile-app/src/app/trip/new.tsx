import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tripSchema, type TripInput } from '@/contract/trips';
import { api } from '@/lib/api';
import { num } from '@/lib/format';
import { sizeLabel, transportLabel } from '@/lib/labels';
import { useAction, useNetwork } from '@/lib/query';
import { fromClock, toClock } from '@/lib/rtl';
import { useT } from '@/lib/t';
import { between, buildNetwork, lineOf, rideMinutes } from '@/map/layout';
import { LineMap } from '@/map/line-map';
import { newId } from '@/offline/runtime';
import { DayStrip, spoken, TimeField } from '@/ui/clock';
import { Button, Loading, Pick, Section, Stations, Stepper } from '@/ui/kit';
import { PointField } from '@/ui/points';
import { Screen } from '@/ui/screen';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

/** Step one is a finger on the map. Step two is the timetable. A list does the same as the map. */
export default function NewTrip() {
  const { l, t } = useT(), { c } = useTheme(), router = useRouter(), net = useNetwork(), { width, height } = useWindowDimensions(), { top, bottom } = useSafeAreaInsets(), [step, setStep] = useState<'draw' | 'list' | 'time'>('draw'), [route, setRoute] = useState<string[]>([]), [key] = useState(newId);
  const [f, set] = useState({ days: [0, 1, 2, 3, 4], leaves: '08:00', returns: '16:00' as string | null, detour: 10, room: 3 as 1 | 3 | 6, mode: '' }), put = (p: Partial<typeof f>): void => set((x) => ({ ...x, ...p }));
  const w = Math.min(width, 640), h = Math.max(330, height - top - bottom - 330), plan = useMemo(() => buildNetwork(net.points, net.lines, { width: w, height: h, padX: 30, padY: 26 }), [h, net.lines, net.points, w]);
  const line = lineOf(plan, net.lines, route), ride = rideMinutes(net.lines, route), from = route[0], to = route.at(-1), ok = route.length > 1, mode = (f.mode || (line && transportLabel(line.mode, 'en') !== line.mode ? line.mode : 'mixed')) as TripInput['transportMode'];
  const pair = (a: string | undefined, b: string | undefined): void => { if (a && b && a !== b) setRoute(between(plan, a, b) ?? [a, b]); else setRoute([a, b].filter((x): x is string => Boolean(x))); };
  const body: TripInput = { fromPointId: from ?? '', toPointId: to ?? '', transportMode: mode, days: f.days, departsAt: f.leaves, ...(f.returns ? { returnsAt: f.returns } : {}), ...(line ? { lineId: line.id } : {}), detourLimitMin: f.detour, freeUnits: f.room, maxWeightG: f.room === 1 ? 1000 : f.room === 3 ? 3000 : 6000 };
  const save = useAction(() => api('POST', '/trips', body, key), t('مشوارك اتضاف', 'Trip added'), () => router.replace('/trips')), wrong = f.returns !== null && fromClock(f.returns) <= fromClock(f.leaves);
  const said = ok ? t(`من ${net.short(from)} لـ ${net.short(to)}${ride ? `، حوالي ${num(ride, l)} دقيقة` : ''}`, `${net.short(from)} to ${net.short(to)}${ride ? `, about ${num(ride, l)} min` : ''}`) : route.length === 1 ? t(`من ${net.short(from)}، وبعدين؟`, `From ${net.short(from)}, and then?`) : t('حط صباعك على محطتك وامشي بيه لحد ما توصل.', 'Put a finger on your station and slide to where you get off.');
  if (step === 'draw') return (
    <Screen plain title={t('ارسم سكتك', 'Draw your way')} action={<><View accessible accessibilityLiveRegion="polite" style={{ minHeight: 34 }}><Hx w="bold" size={19} accessibilityRole="text">{said}</Hx></View><View style={{ flexDirection: 'row', gap: 10 }}><Button tone="line" icon="list" onPress={() => setStep('list')}>{t('من قايمة', 'Use a list')}</Button><Button style={{ flex: 1 }} disabled={!ok} onPress={() => setStep('time')}>{t('المواعيد', 'Times')}</Button></View></>}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 22 }}>{net.ready ? <LineMap label={t('خريطة الخطوط. لو مش شايفها، استخدم «من قايمة».', 'The line map. If you cannot see it, choose Use a list.')} points={net.points} lines={net.lines} name={net.short} width={w} height={h} route={route} onRoute={setRoute} /> : <Loading />}</View>
    </Screen>
  );
  if (step === 'list') return (
    <Screen title={t('منين لفين؟', 'From where to where?')} onBack={() => setStep('draw')} action={<Button disabled={!ok} onPress={() => setStep('time')}>{t('المواعيد', 'Times')}</Button>}>
      <PointField onlyMeeting label={t('بتركب منين', 'You get on at')} value={from ?? ''} exclude={ok ? to! : ''} onChange={(id) => pair(id, ok ? to : undefined)} /><PointField onlyMeeting label={t('بتنزل فين', 'You get off at')} value={ok ? to! : ''} exclude={from ?? ''} onChange={(id) => pair(from, id)} />{ok ? <Tx w="semi">{said}</Tx> : null}
    </Screen>
  );
  return (
    <Screen title={t('جدولك الأسبوعي', 'Your weekly timetable')} lead={said} onBack={() => setStep('draw')} action={<Button busy={save.isPending} disabled={f.days.length === 0 || wrong || !tripSchema.safeParse(body).success} onPress={() => save.mutate()}>{t('احفظ المشوار', 'Save the trip')}</Button>}>
      <Section title={t('أنهي أيام؟', 'Which days?')}><DayStrip label={t('الأيام', 'Days')} value={f.days} onChange={(days) => put({ days })} /></Section>
      <View style={{ gap: 8 }}><View style={{ flexDirection: 'row', gap: 12 }}><TimeField label={t('بتنزل', 'You leave')} value={f.leaves} onChange={(v) => put({ leaves: v ?? '08:00' })} /><TimeField label={t('بترجع', 'You come back')} value={f.returns} empty={t('مش راجع', 'One way')} onChange={(returns) => put({ returns })} /></View>
        <Tx size={14} color={wrong ? c.bad : c.inkMuted}>{wrong ? t('ميعاد الرجوع لازم يبقى بعد النزول.', 'The way back must be later than the way there.') : ride ? t(`بتوصل حوالي ${spoken(toClock((fromClock(f.leaves) + ride) % 1440), l)}`, `You arrive around ${spoken(toClock((fromClock(f.leaves) + ride) % 1440), l)}`) : t('الرجوع بيتضاف كمشوار لوحده.', 'The way back is added as a trip of its own.')}</Tx></View>
      <Stepper label={t('تزوّد كام دقيقة عشان طرد؟', 'Extra minutes you accept for a parcel')} value={f.detour} min={5} max={45} step={5} onChange={(detour) => put({ detour })} text={t(`${num(f.detour, l)} دقيقة`, `${num(f.detour, l)} min`)} />
      <View style={{ gap: 6 }}><Stations label={t('معاك مكان قد إيه؟', 'How much room do you have?')} value={f.room} onChange={(room) => put({ room })} options={[[1, t('جيب', 'A pocket')], [3, t('شنطة', 'A backpack')], [6, t('شنطة كبيرة', 'A large bag')]]} /><Tx size={14} color={c.inkMuted}>{sizeLabel(f.room === 1 ? 'S' : f.room === 3 ? 'M' : 'L', l)}</Tx></View>
      <Pick label={t('بتركب إيه؟', 'How do you travel?')} value={mode} onChange={(m) => put({ mode: m })} options={(['metro', 'microbus', 'bus', 'train', 'monorail', 'tram', 'mixed'] as const).map((m) => [m, transportLabel(m, l)] as const)} />
    </Screen>
  );
}
