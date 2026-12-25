import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode, type Ref } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import type { LineColor } from '@/api/types';
import { queries, useMe } from '@/lib/query';
import { useT } from '@/lib/t';
import { useOnline, useSteps } from '@/offline/runtime';
import { Art, type ArtName } from './art';
import { Icon } from './icon';
import { IconButton, Press } from './kit';
import { Hx, Tx } from './text';
import { useTheme } from './theme';

const INK = '#2b0f25', STEP = 28, TOP = 14;
/** The lower edge of a header: the line you ride, one 45 degree step, and the dot riding in on it. */
function Edge({ color, dotAt = 0.62, height = 58 }: { color: string; dotAt?: number; height?: number }) {
  const { width: w } = useWindowDimensions(), { rtl } = useT(), { c } = useTheme(), still = useReducedMotion(), a = Math.round(w * 0.36), low = TOP + STEP, p = useSharedValue(still ? 1 : 0), end = w * dotAt;
  useEffect(() => { if (!still) p.value = withDelay(120, withTiming(1, { duration: 760, easing: Easing.out(Easing.cubic) })); }, [p, still]);
  const ride = useAnimatedStyle(() => { const x = -20 + p.value * (end + 20), y = x < a ? TOP : x > a + STEP ? low : TOP + (x - a); return { transform: [{ translateX: (x - 11) * (rtl ? -1 : 1) }, { translateY: y - 11 }] }; });
  const line = `M-10 ${TOP}H${a - 5}Q${a} ${TOP} ${a + 3.5} ${TOP + 3.5}L${a + STEP - 3.5} ${low - 3.5}Q${a + STEP} ${low} ${a + STEP + 5} ${low}H${w + 10}`;
  return (
    <View style={{ height, marginBottom: -(height - low - 5), zIndex: 1 }} pointerEvents="none">
      <Svg width={w} height={height} style={rtl ? { transform: [{ scaleX: -1 }] } : undefined}><Path d={`${line}V-1H-10Z`} fill={color} /><Path d={line} stroke={INK === color ? c.mango : INK} strokeWidth={9} fill="none" /></Svg>
      <Animated.View style={[{ position: 'absolute', top: 0, start: 0, width: 22, height: 22, borderRadius: 11, borderWidth: 4.5, borderColor: INK, backgroundColor: '#ffa91f' }, ride]} />
    </View>
  );
}
/** A handle from the carriage ceiling, always within sight: it opens the safety page and calls nobody. */
export function Strap() {
  const { t } = useT(), router = useRouter(), { top } = useSafeAreaInsets(), still = useReducedMotion(), swing = useSharedValue(0);
  useEffect(() => { if (!still) swing.value = withDelay(500, withSequence(withTiming(7, { duration: 260 }), withTiming(-5, { duration: 420 }), withTiming(3, { duration: 420 }), withTiming(0, { duration: 420 }))); }, [still, swing]);
  const hang = useAnimatedStyle(() => ({ transform: [{ rotate: `${swing.value}deg` }] }));
  return (
    <Animated.View style={[{ position: 'absolute', top: 0, end: 10, zIndex: 20, transformOrigin: 'top' }, hang]}>
      <Press onPress={() => router.push('/safety')} accessibilityLabel={t('الأمان: افتح صفحة المساعدة', 'Safety: open the help page')} style={{ width: 66, height: top + 74, alignItems: 'center' }}>
        <Svg width={66} height={top + 74}><Path d={`M33 0V${top + 14}`} stroke={INK} strokeWidth={13} /><Path d={`M18 ${top + 14}H48L60 ${top + 58}Q61 ${top + 68} 52 ${top + 68}H14Q5 ${top + 68} 6 ${top + 58}Z`} fill="#ffffff" stroke={INK} strokeWidth={7} strokeLinejoin="round" /></Svg>
        <View style={{ position: 'absolute', top: top + 25, alignItems: 'center' }}><Hx size={15} color="#ad1f2d" accessibilityRole="text" maxFontSizeMultiplier={1.1}>{t('أمان', 'Safety').replace('Safety', 'Safe')}</Hx></View>
      </Press>
    </Animated.View>
  );
}
/** Says that something is waiting on this phone, and leads to the list of it. */
function SyncStrip() {
  const { t } = useT(), { c } = useTheme(), router = useRouter(), me = useMe(), online = useOnline(), mine = useSteps().filter((s) => s.userId === me.data?.userId), stuck = mine.filter((s) => s.status === 'refused').length;
  if (mine.length === 0 && online) return null;
  const text = stuck ? t('فيه خطوة السيرفر ماقبلهاش. بصّ عليها.', 'The server did not accept a step. Take a look.') : mine.length ? (online ? t('بنبعت الخطوات اللي اتحفظت على موبايلك…', 'Sending the steps kept on your phone…') : t('خطواتك محفوظة على الموبايل، وهتتبعت أول ما النت يرجع.', 'Your steps are kept on the phone and go out when the network is back.')) : t('مفيش نت. اللي قدامك آخر حاجة وصلت.', 'No network. This is the last thing that reached you.');
  const body = <><View style={{ width: 40, flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: c.bg, opacity: 0.5 }} />{[0, 1, 2].slice(0, Math.max(1, Math.min(3, mine.length))).map((i) => <View key={i} style={{ position: 'absolute', start: i * 13, width: 13, height: 13, borderRadius: 7, backgroundColor: stuck ? c.bad : c.mango, borderWidth: 2, borderColor: c.ink }} />)}</View><Tx w="semi" size={14} color={c.bg} style={{ flex: 1 }}>{text}</Tx></>;
  const style = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, minHeight: 52, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: c.ink };
  return mine.length ? <Press onPress={() => router.push('/steps')} style={style}>{body}<Icon name="arrow" size={18} color={c.bg} /></Press> : <View accessibilityLiveRegion="polite" style={style}>{body}</View>;
}

type Props = {
  title: string; lead?: string | undefined; line?: LineColor; /** Root pages have a tall header that scrolls away; others keep a short one with a way back. */ root?: boolean; who?: ArtName;
  children: ReactNode; /** Kept at the bottom, under the thumb. */ action?: ReactNode; plain?: boolean; above?: ReactNode; onBack?: () => void; scroll?: Ref<ScrollViewInstance>; reload?: boolean;
};
export function Screen({ title, lead, line = 'mango', root = false, who, children, action, plain = false, above, onBack, scroll, reload = true }: Props) {
  const { c, dark, on } = useTheme(), { t } = useT(), { top, bottom } = useSafeAreaInsets(), router = useRouter(), me = useMe(), [busy, setBusy] = useState(false);
  const color = c[line], ink = on(line), safe = Boolean(me.data?.commuter), light = line === 'aubergine' && !dark, hang = Boolean(who?.startsWith('strap'));
  const refresh = (): void => { setBusy(true); void queries.invalidateQueries().finally(() => setBusy(false)); };
  const back = (): void => { if (onBack) onBack(); else if (router.canGoBack()) router.back(); else router.replace('/'); };
  const head = root ? (
    <View style={{ minHeight: who ? top + 176 : top + 108 }}>
      <View style={{ flex: 1, backgroundColor: color, paddingTop: top + 18, paddingStart: 20, paddingEnd: hang ? 96 : who && safe ? 156 : safe || who ? 96 : 20, justifyContent: 'flex-end' }}>{above}<Hx size={31} color={ink}>{title}</Hx>{lead ? <Tx color={ink} w="medium" size={15} style={{ marginTop: 2 }}>{lead}</Tx> : null}<View style={{ height: 10 }} /></View>
      <Edge color={color} dotAt={who ? 0.66 : 0.8} />
      {who ? <Art name={who} height={safe ? (hang ? 116 : 104) : 128} style={{ position: 'absolute', bottom: 2, end: hang || !safe ? 27 : 88, zIndex: 2 }} /> : null}
    </View>
  ) : (
    <View style={{ zIndex: 3 }}><View style={{ backgroundColor: color, paddingTop: top + 6, paddingStart: 6, paddingEnd: safe ? 84 : 20, flexDirection: 'row', alignItems: 'center', minHeight: top + 62 }}><IconButton name="back" label={t('ارجع', 'Back')} onPress={back} color={ink} /><Hx w="bold" size={23} color={ink} style={{ flex: 1 }} numberOfLines={2}>{title}</Hx></View><Edge color={color} dotAt={0.78} /></View>
  );
  const body = <View style={{ paddingHorizontal: 20, paddingTop: root ? 26 : 22, paddingBottom: action ? 24 : bottom + 32, gap: 28, flexGrow: 1, width: '100%', maxWidth: 680, alignSelf: 'center' }}><SyncStrip />{!root && lead ? <Tx size={17}>{lead}</Tx> : null}{children}</View>;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={light ? 'light' : 'dark'} />
      {root ? null : head}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        {plain ? <View style={{ flex: 1 }}>{children}</View> : <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }} refreshControl={reload && Platform.OS !== 'web' ? <RefreshControl refreshing={busy} onRefresh={refresh} tintColor={c.ink} colors={[INK]} progressViewOffset={top} /> : undefined}>{root ? head : null}{body}</ScrollView>}
        {action ? <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: Math.max(bottom, 12) + (root ? 0 : 4), gap: 10, borderTopWidth: 3, borderColor: c.ink, backgroundColor: c.bg }}><View style={{ gap: 10, width: '100%', maxWidth: 640, alignSelf: 'center' }}>{action}</View></View> : null}
      </KeyboardAvoidingView>
      {root ? <View style={{ position: 'absolute', top: 0, start: 0, end: 0, height: top, backgroundColor: color }} /> : null}
      {safe ? <Strap /> : null}
    </View>
  );
}
