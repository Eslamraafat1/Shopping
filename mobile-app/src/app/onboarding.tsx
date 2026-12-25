import { Canvas, Circle, Path } from '@shopify/react-native-skia';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, FadeIn, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import type { LineColor } from '@/api/types';
import { rounded } from '@/map/layout';
import { buzz } from '@/lib/haptics';
import { setPrefs } from '@/lib/prefs';
import { useT } from '@/lib/t';
import { Art } from '@/ui/art';
import { Dir } from '@/ui/dir';
import { Button, Press } from '@/ui/kit';
import { Logo } from '@/ui/logo';
import { Punch } from '@/ui/punch';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';
import { Ticket } from '@/ui/ticket';
import { Tiles } from '@/ui/tiles';

const INK = '#2b0f25';
/** Three things to do, not three things to read. Each can also be passed with the button. */
export default function Onboarding() {
  const { t } = useT(), { c } = useTheme(), { top, bottom } = useSafeAreaInsets(), { width, height } = useWindowDimensions(), router = useRouter(), [step, setStep] = useState(0), [done, setDone] = useState(false);
  const line = (['mango', 'sky', 'pistachio'] as const satisfies readonly LineColor[])[step]!, room = Math.min(380, height - top - bottom - 330);
  const next = (): void => { if (step < 2) { setStep(step + 1); setDone(false); } else void setPrefs({ onboarded: true }).then(() => router.replace('/welcome')); };
  const words = [
    [t('ارسم مشوارك', 'Draw your trip'), done ? t('ده مشوارك. إنت أصلًا رايح.', 'That is your trip. You are going anyway.') : t('امسك الراجل ووصّله لآخر الخط بصباعك.', 'Take hold of him and slide to the end of the line.')],
    [t('الطرد نقطة على سكتك', 'A parcel is a dot on your way'), done ? t('بالمرّة. من غير ما تغيّر سكتك.', 'Along the way, without changing yours.') : t('اسحب الطرد وادّيهولها.', 'Drag the parcel and hand it to her.')],
    [t('إنت اللي بتختم', 'You punch the ticket'), done ? t('كده اتفقنا.', 'Now it is agreed.') : t('كل حاجة مكتوبة على التذكرة قبل ما توافق. جرّب: اضغط مطوّل.', 'Everything is on the ticket before you agree. Try it: press and hold.')],
  ] as const;
  return (
    <View style={{ flex: 1, backgroundColor: c[line], paddingTop: top + 14, paddingBottom: bottom + 16 }}>
      <StatusBar style="dark" /><Tiles color="rgba(43,15,37,0.10)" shine="rgba(255,255,255,0.35)" />
      <View style={{ paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Logo size={34} color={INK} line={INK} dot="#ffffff" /><Press onPress={() => void setPrefs({ onboarded: true }).then(() => router.replace('/welcome'))} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 }}><Tx w="bold" color={INK}>{t('عدّي', 'Skip')}</Tx></Press></View>
      <View style={{ flex: 1, justifyContent: 'center' }}><Animated.View key={step} entering={FadeIn.duration(260)}>
        {step === 0 ? <Draw width={width} height={room} onDone={() => setDone(true)} /> : step === 1 ? <Give width={width} height={room} onDone={() => setDone(true)} /> : <Sign onDone={() => setDone(true)} done={done} />}
      </Animated.View></View>
      <View style={{ paddingHorizontal: 20, gap: 14 }}>
        <View accessible accessibilityLiveRegion="polite" style={{ minHeight: 118 }}><Hx size={34} color={INK}>{words[step]![0]}</Hx><Tx w="medium" size={17} color={INK}>{words[step]![1]}</Tx></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
          <View accessible accessibilityLabel={t(`خطوة ${step + 1} من ٣`, `Step ${step + 1} of 3`)} style={{ flexDirection: 'row', alignItems: 'center' }}>{[0, 1, 2].map((i) => <View key={i} style={{ flexDirection: 'row', alignItems: 'center' }}>{i > 0 ? <View style={{ width: 18, height: 7, backgroundColor: INK, opacity: i <= step ? 1 : 0.3 }} /> : null}<View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 5, borderColor: INK, opacity: i <= step ? 1 : 0.45, backgroundColor: i === step ? '#ffffff' : i < step ? INK : 'transparent' }} /></View>)}</View>
          <Button tone={done ? 'ink' : 'onLine'} style={{ flex: 1 }} onPress={next}>{step === 2 ? t('يلا بينا', "Let's go") : t('اللي بعده', 'Next')}</Button>
        </View>
      </View>
    </View>
  );
}
/** A nudge that shows what the finger should do, until it has done it. */
function useNudge(): { value: number } { const still = useReducedMotion(), n = useSharedValue(0); useEffect(() => { if (!still) n.value = withRepeat(withSequence(withTiming(1, { duration: 620, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 620, easing: Easing.inOut(Easing.quad) })), -1); }, [n, still]); return n; }

function Draw({ width: w, height: h, onDone }: { width: number; height: number; onDone: () => void }) {
  const { rtl, t } = useT(), nudge = useNudge(), a = h * 0.44, b = Math.min(h - 34, a + 100), d = b - a, x0 = 58, x1 = w - 58, m = w / 2 - d / 2;
  const path = rounded([{ x: x0, y: a }, { x: m, y: a }, { x: m + d, y: b }, { x: x1, y: b }], 18), long = (m - x0) + d * Math.SQRT2 + (x1 - m - d), p = useSharedValue(0), over = useSharedValue(false), stops = [x0, m, m + d, x1];
  const pan = usePanGesture({ minDistance: 0, onUpdate: (e) => { 'worklet'; if (over.value) return; const x = rtl ? w - e.x : e.x, was = p.value, now = Math.min(1, Math.max(0, (x - x0) / (x1 - x0))); p.value = now; for (const s of [(m - x0) / (x1 - x0), (m + d - x0) / (x1 - x0)]) if ((was < s) !== (now < s)) scheduleOnRN(buzz, 'tick'); if (now > 0.95) { over.value = true; p.value = withTiming(1); scheduleOnRN(buzz, 'bite'); scheduleOnRN(onDone); } }, onFinalize: () => { 'worklet'; if (!over.value) p.value = withSpring(0, { overshootClamping: true }); } });
  const end = useDerivedValue(() => { const x = x0 + p.value * (x1 - x0); return ((Math.min(x, m) - x0) + Math.max(0, Math.min(x, m + d) - m) * Math.SQRT2 + Math.max(0, x - m - d)) / long; });
  const who = useAnimatedStyle(() => { const x = x0 + p.value * (x1 - x0) + (p.value === 0 ? nudge.value * 16 : 0), y = x < m ? a : x > m + d ? b : a + x - m; return { transform: [{ translateX: x - 34 }, { translateY: y - 152 }] }; });
  const finish = (): void => { over.value = true; p.value = withTiming(1, { duration: 700 }); onDone(); };
  return (
    <GestureDetector gesture={pan}><View accessible accessibilityRole="button" accessibilityLabel={t('ارسم الخط', 'Draw the line')} onAccessibilityTap={finish} style={{ height: h }}>
      <Dir to="ltr" style={{ width: w, height: h, transform: [{ scaleX: rtl ? -1 : 1 }] }}>
        <Canvas style={{ position: 'absolute', width: w, height: h }}><Path path={path} style="stroke" strokeWidth={14} strokeCap="round" color="rgba(43,15,37,0.28)" /><Path path={path} end={end} style="stroke" strokeWidth={18} strokeCap="round" color={INK} />{stops.map((x, i) => <Circle key={x} cx={x} cy={i < 2 ? a : b} r={16} color={INK} />)}{stops.map((x, i) => <Circle key={x} cx={x} cy={i < 2 ? a : b} r={9} color="#ffffff" />)}</Canvas>
        <Animated.View style={[{ position: 'absolute', top: 0, left: 0, width: 68, alignItems: 'center' }, who]}><Art name="walkB" height={150} style={{ transform: [] }} /></Animated.View>
      </Dir></View></GestureDetector>
  );
}
function Give({ width: w, height: h, onDone }: { width: number; height: number; onDone: () => void }) {
  const { rtl, t } = useT(), nudge = useNudge(), [has, setHas] = useState(false), x = useSharedValue(0), y = useSharedValue(0), walk = useSharedValue(0), side = rtl ? -1 : 1, floor = h - 34, targetX = w * 0.5, take = (): void => { setHas(true); buzz('bite'); onDone(); walk.value = withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }); };
  const pan = usePanGesture({ minDistance: 0, onUpdate: (e) => { 'worklet'; x.value = e.translationX; y.value = e.translationY; }, onDeactivate: (e) => { 'worklet'; if (e.translationX * side > targetX * 0.42 && Math.abs(e.translationY + h * 0.18) < h * 0.42) scheduleOnRN(take); else { x.value = withSpring(0); y.value = withSpring(0); } } });
  const parcel = useAnimatedStyle(() => ({ transform: [{ translateX: x.value + (x.value === 0 ? nudge.value * 14 * side : 0) }, { translateY: y.value }] })), her = useAnimatedStyle(() => ({ transform: [{ translateX: walk.value * 46 * side }] }));
  return (
    <View style={{ height: h }}>
      <View style={{ position: 'absolute', start: 0, end: 0, top: floor, height: 14, backgroundColor: INK }} />
      <Animated.View style={[{ position: 'absolute', bottom: h - floor - 4, end: w * 0.16 }, her]}><Art name={has ? 'walkE' : 'walkC'} height={Math.min(250, h - 60)} /></Animated.View>
      {has ? null : <GestureDetector gesture={pan}><Animated.View accessible accessibilityRole="button" accessibilityLabel={t('ادّيها الطرد', 'Give her the parcel')} onAccessibilityTap={take} style={[{ position: 'absolute', bottom: h - floor - 6, start: 26 }, parcel]}><Art name="parcel" height={92} /></Animated.View></GestureDetector>}
    </View>
  );
}
function Sign({ onDone, done }: { onDone: () => void; done: boolean }) {
  const { t } = useT(), { c } = useTheme();
  return <View style={{ paddingHorizontal: 20 }}><Ticket color="#ffffff" stub={<Punch label={done ? t('اتختمت', 'Punched') : t('اضغط مطوّل', 'Press and hold')} busy={done} onDone={onDone} paper={c.pistachio} />}><Tx w="semi" color={INK}>{t('تذكرة تجربة', 'A practice ticket')}</Tx><Hx size={26} color={INK}>{t('إيه هو، قد إيه، وبكام', 'What it is, how big, and what it pays')}</Hx><Tx color={INK}>{t('وهيزوّدك كام دقيقة. ولو مش مناسب، سيبه.', 'And how many minutes it adds. Skip it if it does not suit you.')}</Tx></Ticket></View>;
}
