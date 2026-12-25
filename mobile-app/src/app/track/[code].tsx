import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import type { Track, TrackPoints } from '@/api/types';
import { Events } from '@/features/journey';
import { TextSheet } from '@/features/sheets';
import { api } from '@/lib/api';
import { API_URL } from '@/lib/env';
import { clock, money, time, when } from '@/lib/format';
import { useLive } from '@/lib/live';
import { rememberCode } from '@/lib/prefs';
import { useAction, useApi } from '@/lib/query';
import { digits } from '@/lib/rtl';
import { useNow } from '@/lib/now';
import { useT } from '@/lib/t';
import { Button, CodePlate, Failed, Field, Loading, Note, Panel, Pick, Row, Rows, Section, Stations } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { Sheet } from '@/ui/sheet';
import { StateLine } from '@/ui/state-line';
import { Code, Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

const over = ['delivered', 'settled', 'returned', 'cancelled'];
const evening = (days: number): string => { const d = new Date(Date.now() + 2 * 3_600_000); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + days, 19, 0)).toISOString(); };
/** Everything the buyer needs, with only a tracking code. */
export default function Tracking() {
  const now = useNow(), { code = '' } = useLocalSearchParams<{ code: string }>(), { l, t } = useT(), { c } = useTheme(), router = useRouter(), q = useApi<Track>(`/track/${code}`, 20_000), p = useApi<TrackPoints>(`/track/${code}/points`);
  const [open, setOpen] = useState<'code' | 'point' | 'time' | 'problem' | null>(null), [last4, setLast4] = useState(''), [mine, setMine] = useState<{ code: string; cod: number; currency: string } | null>(null), [days, setDays] = useState(1), [place, setPlace] = useState<string | null>(null);
  useLive(q.data ? !over.includes(q.data.state) : false, code);
  const found = q.data?.code; useEffect(() => { if (found) void rememberCode(found); }, [found]);
  const show = useAction(() => api<{ code: string; cod: number; currency: string }>('POST', `/track/${code}/code`, { last4 }), undefined, (r) => { setMine(r); setOpen(null); setLast4(''); });
  const move = useAction((pointId: string) => api('POST', `/track/${code}/point`, { pointId }), t('تمام، هتستلمه من هناك', 'Done. You will collect it there'), () => setOpen(null)), later = useAction(() => api('POST', `/track/${code}/reschedule`, { deadline: evening(days) }), t('اتحدد الميعاد الجديد', 'The new time is set'), () => setOpen(null));
  if (!q.data) return <Screen title={t('طردك', 'Your parcel')} line="aubergine">{q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : <Loading />}</Screen>;
  const d = q.data, ended = over.includes(d.state), failed = d.state === 'handover_failed', here = p.data?.items.find((x) => x.id === p.data.current), brandText = l === 'ar' ? d.brand?.messageAr : d.brand?.messageEn;
  const canShow = !ended && d.state !== 'incident' && d.state !== 'returning';
  return (
    <Screen title={d.brand ? t(`طردك من ${d.brand.name}`, `From ${d.brand.name}`) : t('طردك', 'Your parcel')} line="aubergine" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      action={ended ? undefined : failed ? <Button icon="calendar" onPress={() => setOpen('time')}>{t('اختار ميعاد تاني', 'Choose a new time')}</Button> : canShow && !mine ? <Button icon="lock" onPress={() => setOpen('code')}>{t('وريني كود الاستلام', 'Show my handover code')}</Button> : undefined}>
      {d.brand?.logoUrl ? <Image source={{ uri: `${API_URL}${d.brand.logoUrl}` }} contentFit="contain" contentPosition="left" style={{ height: 52, width: 160 }} accessibilityLabel={d.brand.name} /> : null}
      <View style={{ gap: 10 }}><StateLine state={d.state} big />{ended ? null : <Tx size={17}>{failed ? t('جينا ومالقيناش حد. اختار ميعاد يناسبك.', 'We came and nobody was there. Choose a time that suits you.') : <>{t('هيوصل قبل ', 'Arrives before ')}<Tx w="bold" size={17}>{when(d.windowEnd, l)}</Tx></>}</Tx>}</View>
      {mine && !ended ? <View style={{ gap: 12 }}><CodePlate code={mine.code} label={t('كود الاستلام بتاعك', 'Your handover code')} /><Tx>{t('قوله بس لما الطرد يبقى قدامك وختمه سليم. الكود ده معناه إنك استلمت.', 'Say it only when the parcel is in front of you with its seal intact. Giving it means you received it.')}</Tx>{mine.cod ? <Note tone="ok" icon="cash">{t(`جهّز ${money(mine.cod, l, mine.currency)} كاش.`, `Have ${money(mine.cod, l, mine.currency)} in cash ready.`)}</Note> : null}</View> : null}
      <Section title={ended ? t('كان في', 'It was at') : t('هتستلمه من', 'You collect it at')}><Panel><Hx w="bold" size={22}>{d.point[l]}</Hx>{here ? <Tx color={c.inkMuted}>{here.kind === 'meeting' ? t('نقطة لقاء', 'Meeting point') : t('محل شريك', 'Partner shop')} · {clock(here.opensMin, l)} – {clock(here.closesMin, l)}</Tx> : null}{p.data?.canChange && p.data.items.length > 1 ? <Button small tone="line" icon="pin" onPress={() => { setPlace(p.data.current); setOpen('point'); }}>{t('غيّر النقطة', 'Choose another point')}</Button> : null}</Panel></Section>
      {brandText ? <Tx size={17}>{brandText}</Tx> : null}
      <Section title={t('السكة لحد دلوقتي', 'The way so far')}><Events items={d.history} /></Section>
      <Rows><Row icon="alert" title={t('فيه مشكلة', 'Something is wrong')} note={t('الختم مكسور، حاجة ناقصة، أو أي حاجة', 'A broken seal, something missing, anything')} onPress={() => setOpen('problem')} /><View style={{ paddingVertical: 14, flexDirection: 'row', gap: 10, alignItems: 'center' }}><Tx color={c.inkMuted} size={14}>{t('كود التتبع', 'Tracking code')}</Tx><Code size={16}>{d.code}</Code></View></Rows>
      <Sheet open={open === 'code'} onClose={() => setOpen(null)} title={t('نتأكد إنه إنت', 'Making sure it is you')}><Field big label={t('آخر ٤ أرقام من موبايلك', 'Last 4 digits of your phone')} hint={t('الرقم اللي الطرد متبعت عليه.', 'The number this parcel was sent to.')} keyboardType="number-pad" value={last4} onChangeText={(v) => setLast4(digits(v, 4))} style={{ letterSpacing: 14, writingDirection: 'ltr' }} /><Button busy={show.isPending} disabled={last4.length !== 4} onPress={() => show.mutate()}>{t('وريني الكود', 'Show the code')}</Button></Sheet>
      <Sheet open={open === 'point'} onClose={() => setOpen(null)} title={t('تستلمه منين؟', 'Where do you collect it?')}>{p.data ? <Pick hideLabel label={t('النقط', 'Points')} value={place} onChange={setPlace} options={p.data.items.map((x) => [x.id, x[l], `${clock(x.opensMin, l)} – ${clock(x.closesMin, l)}`] as const)} /> : null}<Button busy={move.isPending} disabled={!place || place === p.data?.current} onPress={() => { if (place) move.mutate(place); }}>{t('هستلمه من هنا', 'I will collect it here')}</Button></Sheet>
      <Sheet open={open === 'time'} onClose={() => setOpen(null)} title={t('إمتى يناسبك؟', 'When suits you?')}><Stations hideLabel label={t('اليوم', 'Day')} value={days} onChange={setDays} options={[[0, t('النهارده', 'Today')], [1, t('بكرة', 'Tomorrow')], [2, t('بعد بكرة', 'In two days')]]} /><Tx>{t(`هيوصلك قبل ${when(evening(days), l)}.`, `It arrives before ${when(evening(days), l)}.`)}</Tx><Button busy={later.isPending} disabled={Date.parse(evening(days)) < now + 3_600_000} onPress={() => later.mutate()}>{t('الميعاد ده مناسب', 'That time suits me')}</Button></Sheet>
      <TextSheet open={open === 'problem'} close={() => setOpen(null)} title={t('إيه المشكلة؟', 'What is wrong?')} lead={t('لو الختم مكسور ماتستلمش وماتقولش الكود.', 'If the seal is broken, do not take it and do not say the code.')} min={5} send={(details) => api('POST', `/track/${code}/problem`, { details })} done={t('وصلنا بلاغك، وحد مننا هيراجعه.', 'We have your report. A person will look at it.')} />
      {q.dataUpdatedAt ? <Tx size={13} color={c.inkMuted} center>{t(`آخر تحديث ${time(q.dataUpdatedAt, l)}`, `Last updated ${time(q.dataUpdatedAt, l)}`)}</Tx> : null}
    </Screen>
  );
}
