import * as Location from 'expo-location';
import { useState } from 'react';
import { View } from 'react-native';
import type { CommuterHome, Rule } from '@/api/types';
import { useCommuter } from '@/features/commuter';
import { workBody } from '@/features/work-body';
import { api } from '@/lib/api';
import { num, time } from '@/lib/format';
import { modeLabel } from '@/lib/labels';
import { useAction, useNetwork } from '@/lib/query';
import { fromClock, toClock } from '@/lib/rtl';
import { useT } from '@/lib/t';
import { DayStrip, TimeField } from '@/ui/clock';
import { Button, Failed, IconButton, Loading, Panel, Section, Stations, Stepper } from '@/ui/kit';
import { PointField } from '@/ui/points';
import { Screen } from '@/ui/screen';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';
import { toast } from '@/ui/toast';

const colour = { route: 'mango', on_demand: 'sky', full_time: 'pistachio' } as const;
export default function Work() { const { t } = useT(), h = useCommuter(); return h.data ? <Editor h={h.data} /> : <Screen title={t('بتشتغل إزاي؟', 'How you work')}>{h.error ? <Failed error={h.error} retry={() => void h.refetch()} /> : <Loading />}</Screen>; }
function Editor({ h }: { h: CommuterHome }) {
  const { l, t } = useT(), { c } = useTheme(), [rules, setRules] = useState<Rule[]>(() => h.rules.map(({ mode, days, startMin, endMin, maxParcels }) => ({ mode, days, startMin, endMin, maxParcels }))), [touched, setTouched] = useState(false);
  const save = useAction(() => api('PUT', '/me/commuter/work', workBody(h, { rules })), t('اتحفظ', 'Saved'), () => setTouched(false)), change = (f: (r: Rule[]) => Rule[]): void => { setRules(f); setTouched(true); }, set = (i: number, x: Partial<Rule>): void => change((r) => r.map((y, k) => (k === i ? { ...y, ...x } : y)));
  const bad = rules.some((r) => r.days.length === 0 || r.endMin <= r.startMin);
  return (
    <Screen title={t('بتشتغل إزاي؟', 'How you work')} reload={!touched} action={touched ? <Button busy={save.isPending} disabled={bad} onPress={() => save.mutate()}>{t('احفظ الميكس', 'Save the mix')}</Button> : undefined}>
      <Now h={h} />
      <Section title={t('الميكس بتاعي', 'My mix')}>
        <Tx>{rules.length ? t('كل قاعدة بتقول إمتى تشتغل وبأي نظام. برّه القواعد مفيش عروض.', 'Each rule says when you work and how. Outside them no offers come.') : t('من غير قواعد إنت «على سكتي» طول الوقت: بنعرض عليك اللي يناسب مشوارك بس.', 'With no rules you are always “on my way”: we only show what fits your trip.')}</Tx>
        {rules.length ? <Week rules={rules} /> : null}
        {rules.map((r, i) => <Panel key={i} style={{ borderTopWidth: 9, borderColor: c[colour[r.mode]] }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Hx w="bold" size={20}>{t(`قاعدة ${num(i + 1, l)}`, `Rule ${i + 1}`)}</Hx><IconButton name="bin" label={t('شيل القاعدة', 'Remove the rule')} onPress={() => change((x) => x.filter((_, k) => k !== i))} /></View>
          <Stations hideLabel label={t('النظام', 'Mode')} value={r.mode} onChange={(mode) => set(i, { mode })} options={(['route', 'on_demand', 'full_time'] as const).map((m) => [m, modeLabel(m, l)] as const)} />
          <DayStrip label={t('الأيام', 'Days')} value={r.days} onChange={(days) => set(i, { days })} />
          <View style={{ flexDirection: 'row', gap: 12 }}><TimeField step={15} label={t('من', 'From')} value={toClock(r.startMin)} onChange={(v) => { if (v) set(i, { startMin: fromClock(v) }); }} /><TimeField step={15} label={t('لحد', 'Until')} value={toClock(r.endMin)} onChange={(v) => { if (v) set(i, { endMin: fromClock(v) }); }} /></View>
          {r.endMin <= r.startMin ? <Tx w="semi" size={14} color={c.bad}>{t('النهاية لازم تبقى بعد البداية.', 'The end must be later than the start.')}</Tx> : null}
          <Stepper label={t('أقصى طرود مع بعض', 'Most parcels at once')} min={1} max={15} value={r.maxParcels} onChange={(maxParcels) => set(i, { maxParcels })} text={num(r.maxParcels, l)} />
        </Panel>)}
        <Button tone="line" icon="add" onPress={() => change((r) => [...r, { mode: 'route', days: [0, 1, 2, 3, 4], startMin: 480, endMin: 1080, maxParcels: 2 }])}>{t('ضيف قاعدة', 'Add a rule')}</Button>
      </Section>
    </Screen>
  );
}
/** Location is read once, when this button is pressed, and only the nearest public point is kept. */
function Now({ h }: { h: CommuterHome }) {
  const { l, t } = useT(), { c } = useTheme(), { points, name } = useNetwork(), p = h.preferences, [near, setNear] = useState(''), [hours, setHours] = useState(2), [busy, setBusy] = useState(false), at = near || (points[0]?.id ?? ''), live = Boolean(p?.onDemandUntil && Date.parse(p.onDemandUntil) > Date.now());
  const go = useAction((b: Record<string, unknown>) => api('POST', '/me/on-demand', b), t('تمام', 'Done'));
  const here = async (): Promise<void> => {
    setBusy(true);
    try { const ok = await Location.requestForegroundPermissionsAsync(); if (!ok.granted) { toast(t('مش لازم. اختار النقطة بإيدك.', 'No need. Choose the point yourself.'), true); return; } const x = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }); const best = [...points].sort((a, b) => far(a, x.coords) - far(b, x.coords))[0]; if (best) setNear(best.id); } catch { toast(t('ماعرفناش مكانك. اختار النقطة بإيدك.', 'We could not find you. Choose the point yourself.'), true); } finally { setBusy(false); }
  };
  return (
    <Panel style={{ borderTopWidth: 9, borderColor: c.sky }}><Hx w="bold" size={23}>{t('فاضي دلوقتي؟', 'Free right now?')}</Hx>
      {live ? <><Tx size={17}>{t(`إنت متاح لحد ${time(p!.onDemandUntil!, l)} جنب ${name(p!.onDemandPointId)}.`, `You are available until ${time(p!.onDemandUntil!, l)} near ${name(p!.onDemandPointId)}.`)}</Tx><Button tone="line" busy={go.isPending} onPress={() => go.mutate({ on: false })}>{t('كفاية كده', 'Stop now')}</Button></>
        : <><Tx>{t('هنعرض عليك شغل قريب من النقطة اللي تختارها. مابنتتبعش مكانك.', 'We offer jobs near the point you choose. We do not track where you are.')}</Tx><PointField label={t('جنب فين؟', 'Near where?')} value={at} onChange={setNear} /><Button small tone="quiet" icon="pin" busy={busy} onPress={() => void here()}>{t('أقرب نقطة ليا', 'The point nearest me')}</Button><Tx size={14} color={c.inkMuted}>{t('بنقرا مكانك مرة واحدة على موبايلك عشان نختار النقطة، ومابنبعتوش.', 'Your place is read once, on your phone, to choose the point. It is not sent.')}</Tx><Stations label={t('لمدة', 'For')} value={hours} onChange={setHours} options={[[1, t('ساعة', '1 hour')], [2, t('ساعتين', '2 hours')], [4, t('٤ ساعات', '4 hours')]]} /><Button icon="play" busy={go.isPending} disabled={!at || h.status !== 'verified'} onPress={() => go.mutate({ on: true, hours, pointId: at })}>{t('أنا متاح', 'I am available')}</Button>{h.status !== 'verified' ? <Tx size={14} color={c.inkMuted}>{t('بيشتغل أول ما نوثّق حسابك.', 'This works once you are verified.')}</Tx> : null}</>}
    </Panel>
  );
}
const far = (a: { lat: number; lng: number }, b: { latitude: number; longitude: number }): number => (a.lat - b.latitude) ** 2 + ((a.lng - b.longitude) * 0.87) ** 2;
function Week({ rules }: { rules: Rule[] }) {
  const { l, t } = useT(), { c } = useTheme(), days = l === 'ar' ? ['أحد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return <View accessible accessibilityLabel={t('رسم لأسبوعك حسب القواعد', 'Your week according to these rules')} style={{ gap: 5 }}>{[6, 0, 1, 2, 3, 4, 5].map((d) => <View key={d} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Tx size={13} w="semi" color={c.inkMuted} style={{ width: 44 }} maxFontSizeMultiplier={1.1}>{days[d]}</Tx><View style={{ flex: 1, height: 20, justifyContent: 'center' }}><View style={{ height: 5, borderRadius: 3, backgroundColor: c.grout }} />{rules.filter((r) => r.days.includes(d) && r.endMin > r.startMin).map((r, k) => <View key={k} style={{ position: 'absolute', height: 16, borderRadius: 8, borderWidth: 2.5, borderColor: c.ink, backgroundColor: c[colour[r.mode]], start: `${(r.startMin / 1440) * 100}%`, width: `${((r.endMin - r.startMin) / 1440) * 100}%` }} />)}</View></View>)}</View>;
}
