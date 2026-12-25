import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';
import { buzz } from '@/lib/haptics';
import { LOGO_BODY } from './logo';

/** Must match the native splash in app.config.ts: same field, same letter, same place. */
export const SPLASH = { field: '#6a1b52', size: 168 };
const U = SPLASH.size / 64, DOT = 13 * U;
/** The phone's own splash shows the letter without its dot. Here the dot lands, and becomes the first page. */
export function Landing({ ready }: { ready: boolean }) {
  const still = useReducedMotion(), [gone, setGone] = useState(false), y = useSharedValue(-420), grow = useSharedValue(1), fade = useSharedValue(1), dip = useSharedValue(0);
  useEffect(() => {
    if (!ready) return;
    if (still) { y.value = 0; fade.value = withDelay(250, withTiming(0, { duration: 200 }, () => scheduleOnRN(setGone, true))); return; }
    y.value = withTiming(0, { duration: 430, easing: Easing.bezier(0.5, 0, 0.85, 0.6) }, () => { scheduleOnRN(buzz, 'press'); });
    dip.value = withDelay(430, withSequence(withTiming(9, { duration: 90 }), withTiming(0, { duration: 260, easing: Easing.out(Easing.back(2.4)) })));
    grow.value = withDelay(930, withTiming(34, { duration: 420, easing: Easing.in(Easing.cubic) }));
    fade.value = withDelay(1330, withTiming(0, { duration: 180 }, () => scheduleOnRN(setGone, true)));
  }, [dip, fade, grow, ready, still, y]);
  const field = useAnimatedStyle(() => ({ opacity: fade.value })), body = useAnimatedStyle(() => ({ transform: [{ translateY: dip.value }] })), dot = useAnimatedStyle(() => ({ transform: [{ translateY: y.value + dip.value }, { scale: grow.value }] }));
  if (gone) return null;
  return (
    <Animated.View pointerEvents="none" onLayout={() => { void SplashScreen.hideAsync(); }} style={[StyleSheet.absoluteFill, { backgroundColor: SPLASH.field, alignItems: 'center', justifyContent: 'center', zIndex: 100, overflow: 'hidden' }, field]}>
      <View style={{ width: SPLASH.size, height: SPLASH.size }}>
        <Animated.View style={body}><Svg width={SPLASH.size} height={SPLASH.size} viewBox="0 0 64 64" fill="none"><Path d={LOGO_BODY} stroke="#ffffff" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" /></Svg></Animated.View>
        <Animated.View style={[{ position: 'absolute', left: (SPLASH.size - DOT) / 2, top: 54 * U - DOT / 2, width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: '#ffa91f' }, dot]} />
      </View>
    </Animated.View>
  );
}
