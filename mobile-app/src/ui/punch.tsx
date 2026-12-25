import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { buzz } from '@/lib/haptics';
import { useT } from '@/lib/t';
import { Riding } from './kit';
import { Hx } from './text';
import { useTheme } from './theme';

const HOLD = 520, D = 44;
/**
 * Hold to punch the ticket. The bite falls out and becomes the dot you carry.
 * A short tap asks for a second one, so nobody has to be able to hold; a screen reader needs one tap.
 */
export function Punch({ label, onDone, busy = false, paper }: { label: string; onDone: () => void; busy?: boolean; paper?: string }) {
  const { c } = useTheme(), { t, rtl } = useT(), still = useReducedMotion(), [ask, setAsk] = useState(false), [cut, setCut] = useState(false), [was, setWas] = useState(busy), [reader, setReader] = useState(false), fill = useSharedValue(0), fall = useSharedValue(0), done = useRef(false), width = useSharedValue(300);
  useEffect(() => { void AccessibilityInfo.isScreenReaderEnabled().then(setReader).catch(() => undefined); const s = AccessibilityInfo.addEventListener('screenReaderChanged', setReader); return () => s.remove(); }, []);
  useEffect(() => { if (busy) return; done.current = false; fall.set(0); fill.set(withTiming(0, { duration: 160 })); }, [busy, fall, fill]);
  // A punch the server refused gives the ticket back whole.
  if (was !== busy) { setWas(busy); if (!busy) { setCut(false); setAsk(false); } }
  const finish = (): void => { if (done.current || busy) return; done.current = true; buzz('bite'); setCut(true); fill.set(withTiming(1, { duration: 80 })); fall.set(still ? 1 : withDelay(40, withTiming(1, { duration: 520, easing: Easing.in(Easing.quad) }))); setTimeout(onDone, still ? 0 : 420); };
  const bar = useAnimatedStyle(() => ({ width: fill.value * width.value })), bite = useAnimatedStyle(() => ({ opacity: fall.value < 1 ? 1 : 0, transform: [{ translateY: fall.value * 230 }, { translateX: fall.value * 26 * (rtl ? 1 : -1) }, { rotate: `${fall.value * 200}deg` }] }));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={reader ? undefined : t('اضغط مطوّل، أو دوس مرتين', 'Press and hold, or tap twice')} accessibilityState={{ busy }} disabled={busy} onLayout={(e) => { width.set(e.nativeEvent.layout.width); }} delayLongPress={HOLD} onLongPress={finish}
      onPressIn={() => { buzz('tick'); fill.set(withTiming(1, { duration: HOLD, easing: Easing.linear })); }} onPressOut={() => { if (!done.current) fill.set(withTiming(0, { duration: 160 })); }} onPress={() => { if (reader || ask) finish(); else setAsk(true); }}
      style={{ minHeight: 72, borderRadius: 10, backgroundColor: '#2b0f25', flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14 }}>
      <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, start: 0, backgroundColor: '#6a1b52', borderRadius: 10 }, bar]} />
      <View style={{ width: D, height: D, borderRadius: D / 2, borderWidth: 4, borderColor: '#ffffff', backgroundColor: cut ? (paper ?? c.mango) : 'transparent' }} />
      {busy && !cut ? <Riding width={90} /> : <Hx w="bold" size={20} color="#ffffff" accessibilityRole="text" style={{ flex: 1 }}>{ask ? t('متأكد؟ دوس تاني', 'Sure? Tap again') : label}</Hx>}
      {cut ? <Animated.View style={[{ position: 'absolute', start: 14, width: D, height: D, borderRadius: D / 2, backgroundColor: c.mango, borderWidth: 4, borderColor: '#2b0f25' }, bite]} /> : null}
    </Pressable>
  );
}
