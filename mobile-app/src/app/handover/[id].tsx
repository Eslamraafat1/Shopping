import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { Scanner } from '@/features/scanner';
import { useStep } from '@/features/sheets';
import { useStepCode } from '@/features/step-code';
import { money } from '@/lib/format';
import { buzz } from '@/lib/haptics';
import { queries } from '@/lib/query';
import { digits } from '@/lib/rtl';
import { useT } from '@/lib/t';
import { useOnline } from '@/offline/runtime';
import { Dir } from '@/ui/dir';
import { Button, Check, CodePlate, Failed, Field, IconButton, Note } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { Sheet } from '@/ui/sheet';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

type To = 'commuter' | 'point' | 'recipient' | 'company';
type End = 'sent' | 'saved' | 'reported';
/**
 * The two-phone handover. Whoever gives stands on the right and their line runs off the left edge;
 * whoever takes stands on the left and the line comes in from the right. Side by side it is one line.
 */
export default function Handover() {
  const q = useLocalSearchParams<{ id: string; to: To; side: 'type' | 'show'; title?: string; cash?: string; seal?: string; from?: string }>(), { t } = useT(), router = useRouter(), online = useOnline();
  const show = q.side === 'show', gives = show || q.to === 'recipient', [end, setEnd] = useState<End | null>(null), step = useStepCode(q.id, show && !end, show), done = end !== null || step.done;
  useEffect(() => { if (step.done) { buzz('bite'); void queries.invalidateQueries(); } }, [step.done]);
  const other = q.to === 'point' ? t('المحل', 'the shop') : q.to === 'company' ? t('الراسل', 'the sender') : q.to === 'recipient' ? t('المستلم', 'the buyer') : q.from === 'shop' ? t('المحل', 'the shop') : t('الراسل', 'the sender');
  const receiver = q.to === 'commuter' ? t('للي هيشيله', 'the carrier') : q.to === 'point' ? t('للمحل', 'the shop') : q.to === 'company' ? t('للراسل', 'the sender') : t('للمستلم', 'the buyer');
  const title = done ? (end === 'reported' ? t('وصلنا البلاغ', 'We have the report') : end === 'saved' ? t('اتحفظت على موبايلك', 'Kept on your phone') : gives ? t('سلّمته', 'Handed over') : t('بقى معاك', 'It is with you')) : gives ? t('وقت التسليم', 'Time to hand it over') : t('وقت الاستلام', 'Time to take it');
  return (
    <Screen title={title} reload={false} line={end === 'reported' ? 'sky' : 'mango'} action={done ? <Button onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>{t('تمام', 'Done')}</Button> : undefined}>
      <TwoPhones gives={gives} state={done && end !== 'reported' ? (end === 'saved' ? 'saved' : 'done') : 'waiting'} />
      {done ? <View style={{ gap: 10 }}><Hx size={28}>{q.title}</Hx><Tx size={17}>{end === 'saved' ? t('مفيش نت دلوقتي. الخطوة متسجّلة بوقتها، وهتتبعت لوحدها أول ما الشبكة ترجع. لو السيرفر لقى فيها حاجة هنقولك.', 'There is no network. The step is recorded with its time and goes out by itself when the network is back. If the server finds a problem we will tell you.') : end === 'reported' ? t('ماتستلمش الطرد وماتفتحوش. الدعم هيراجع البلاغ ويكلّمك. البلاغ عمره ما بيتحسب عليك.', 'Do not take the parcel and do not open it. Support will review the report and contact you. Reporting never counts against you.') : gives ? t('اتسجّل عند الاتنين، والمسؤولية اتنقلت.', 'Recorded on both sides. It is no longer your responsibility.') : t('خليه مقفول ومختوم لحد ما توصل.', 'Keep it closed and sealed until you arrive.')}</Tx></View>
        : show ? <View style={{ gap: 18 }}>
          {step.code ? <><CodePlate code={step.code} label={t(`قول الكود ده ${receiver}`, `Tell ${receiver} this code`)} /><Tx size={17}>{t('حطوا الموبايلين جنب بعض، إنت على اليمين. أول ما يكتبه، النقطة هتعدّي عنده.', 'Put the two phones side by side, yours on the right. When they type it, the dot crosses over.')}</Tx>{online ? null : <Note>{t('إنت من غير نت. التسليم بيتسجّل من موبايله، وهيظهر عندك أول ما الشبكة ترجع.', 'You are offline. The handover is recorded on their phone and shows here when the network is back.')}</Note>}</>
            : step.error ? <Failed error={step.error} /> : <CodePlate code={null} label={t('الكود بيوصل…', 'Getting the code…')} />}
        </View> : <Entry q={q} other={other} gives={gives} onEnd={setEnd} />}
      {show || done ? <Image source={require('@assets/art/handover.webp') as number} contentFit="cover" accessible={false} style={{ marginHorizontal: -20, marginBottom: -28, marginTop: 'auto', height: 250 }} /> : null}
    </Screen>
  );
}
function Entry({ q, other: giver, gives, onEnd }: { q: { id: string; to: To; title?: string; cash?: string; seal?: string }; other: string; gives: boolean; onEnd: (e: End) => void }) {
  const { l, t } = useT(), send = useStep(), cash = Number(q.cash ?? 0), [seal, setSeal] = useState(q.seal ?? ''), [code, setCode] = useState(''), [paid, setPaid] = useState(false), [busy, setBusy] = useState<'ok' | 'bad' | null>(null), [scan, setScan] = useState(false), [broken, setBroken] = useState(false), [differs, setDiffers] = useState(false);
  const ready = seal.trim().length >= 4 && code.length === 6;
  const go = async (ok: boolean, other = false): Promise<void> => {
    setBusy(ok && !other ? 'ok' : 'bad');
    const r = await send({ shipmentId: q.id, kind: 'handover', title: q.title ?? '', body: { to: q.to, sealNumber: seal.trim().toUpperCase(), sealIntact: ok, ...(other ? { sealDiffers: true } : {}), code, ...(ok && cash ? { cashReceived: cash } : {}) } }, ok && !other ? t('تمام، اتسجّلت', 'Recorded') : t('وصلنا البلاغ', 'We have the report'));
    setBusy(null); setBroken(false); setDiffers(r === 'seal_differs');
    if (r === 'sent' || r === 'saved') { buzz('bite'); onEnd(r === 'saved' ? 'saved' : ok && !other ? 'sent' : 'reported'); } else if (r === 'wrong_code') setCode('');
  };
  return (
    <View style={{ gap: 20 }}>
      <Tx size={17}>{q.to === 'recipient' ? t('المستلم معاه الكود في رسالته. ماتسلّمش من غيره.', 'The buyer has the code in their message. Do not hand it over without it.') : t(`بص على الختم: سليم؟ اكتب رقمه، والكود اللي هيقولهولك ${giver}.`, `Look at the seal. Intact? Type its number and the code ${giver} tells you.`)}</Tx>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}><View style={{ flex: 1 }}><Field label={t('رقم الختم', 'Seal number')} code autoCapitalize="characters" autoCorrect={false} autoComplete="off" placeholder="BM-100001" value={seal} onChangeText={setSeal} maxLength={24} /></View><IconButton name="scan" label={t('امسح الختم بالكاميرا', 'Scan the seal')} onPress={() => setScan(true)} style={{ width: 58, height: 58 }} /></View>
      <Field label={t(`الكود من ${giver}`, `The code from ${giver}`)} big keyboardType="number-pad" autoComplete="off" value={code} onChangeText={(v) => setCode(digits(v, 6))} placeholder="······" style={{ letterSpacing: 10, writingDirection: 'ltr' }} />
      {cash ? <Check value={paid} onChange={setPaid} label={t(`استلمت ${money(cash, l)} كاش`, `I received ${money(cash, l)} in cash`)} /> : null}
      <Button icon="check" busy={busy === 'ok'} disabled={!ready || busy !== null || (cash > 0 && !paid)} onPress={() => void go(true)}>{gives ? t('الختم سليم، سلّمته', 'Seal intact, handed over') : t('الختم سليم، استلمت', 'Seal intact, I have it')}</Button>
      <Button tone="line" icon="alert" disabled={!ready || busy !== null} onPress={() => setBroken(true)}>{t('الختم مكسور', 'The seal is broken')}</Button>
      <Sheet open={scan} onClose={() => setScan(false)} title={t('امسح الختم', 'Scan the seal')}><Scanner label={t('أو اكتب رقمه', 'Or type its number')} onValue={(v) => { setSeal(v); setScan(false); }} /></Sheet>
      <Sheet open={differs} onClose={() => setDiffers(false)} title={t('الرقم مش مطابق', 'The number does not match')}><Tx>{t('اقراه تاني من على الختم وصلّحه. لو مكتوب عليه فعلًا رقم تاني، ماتكمّلش وبلّغنا: الطرد هيقف مكانه لحد ما الدعم يراجعه.', 'Read it from the seal again and correct it. If the seal really shows another number, stop and tell us: the parcel stays where it is until support reviews it.')}</Tx><Button onPress={() => setDiffers(false)}>{t('أصلّح الرقم', 'Correct the number')}</Button><Button tone="bad" busy={busy === 'bad'} onPress={() => void go(true, true)}>{t('الرقم على الختم فعلًا مختلف', 'The seal really shows another number')}</Button></Sheet>
      <Sheet open={broken} onClose={() => setBroken(false)} title={t('الختم مكسور؟', 'Is the seal broken?')}><Tx>{t('هنسجّل بلاغ والطرد هيقف مكانه لحد ما الدعم يراجعه. ماتفتحوش.', 'We open a report and the parcel stays where it is until support reviews it. Do not open it.')}</Tx><Button tone="bad" busy={busy === 'bad'} onPress={() => void go(false)}>{t('أيوه، سجّل البلاغ', 'Yes, open the report')}</Button></Sheet>
    </View>
  );
}
function TwoPhones({ gives, state }: { gives: boolean; state: 'waiting' | 'saved' | 'done' }) {
  const { width: w } = useWindowDimensions(), { t } = useT(), { c } = useTheme(), still = useReducedMotion(), ring = gives ? w * 0.62 : w * 0.38, y = 48, p = useSharedValue(0), pull = useSharedValue(0);
  useEffect(() => { if (state === 'waiting' && !still) pull.value = withRepeat(withSequence(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 700 })), -1); }, [pull, state, still]);
  // The giver's dot leaves first; a moment later it comes in on the other phone.
  useEffect(() => { p.value = state === 'waiting' ? 0 : still ? 1 : withDelay(gives ? 0 : 420, withTiming(state === 'saved' && gives ? 0.5 : 1, { duration: 620, easing: Easing.inOut(Easing.cubic) })); }, [gives, p, state, still]);
  const dot = useAnimatedStyle(() => ({ transform: [{ translateX: gives ? ring - p.value * (ring + 40) - (p.value === 0 ? pull.value * 18 : 0) : w + 30 - p.value * (w + 30 - ring) }] }));
  const fill = useAnimatedStyle(() => ({ width: gives ? p.value * ring : p.value * (w - ring) }));
  return (
    <Dir to="ltr" accessible accessibilityLabel={state === 'waiting' ? t('الخط مستني الموبايل التاني', 'The line is waiting for the other phone') : t('الخط كمل', 'The line is complete')} style={{ height: 96, marginHorizontal: -20 }}>
      <View style={{ position: 'absolute', top: y - 7, left: 0, right: 0, height: 14, backgroundColor: c.grout }} />
      <View style={{ position: 'absolute', top: y - 7, height: 14, backgroundColor: c.ink, ...(gives ? { left: ring, right: 0 } : { left: 0, width: ring }) }} />
      <Animated.View style={[{ position: 'absolute', top: y - 7, height: 14, backgroundColor: c.ink, ...(gives ? { right: w - ring } : { right: 0 }) }, fill]} />
      <View style={{ position: 'absolute', left: ring - 32, top: y - 32, width: 64, height: 64, borderRadius: 32, borderWidth: 11, borderColor: c.ink, backgroundColor: c.surface }} />
      <Animated.View style={[{ position: 'absolute', left: -17, top: y - 17, width: 34, height: 34, borderRadius: 17, backgroundColor: '#ffa91f', borderWidth: 5, borderColor: '#2b0f25' }, dot]} />
    </Dir>
  );
}
