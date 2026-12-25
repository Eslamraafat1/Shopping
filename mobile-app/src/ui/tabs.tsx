import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { LineColor } from '@/api/types';
import { useT } from '@/lib/t';
import { Icon, type IconName } from './icon';
import { Press } from './kit';
import { Tx } from './text';
import { useTheme } from './theme';

export type Tab = { name: string; icon: IconName; ar: string; en: string };
const RING = 46;
/** The main pages are stations of one line, and the train is where you are. */
export function TabBar({ state, navigateToTab, tabs, line }: Pick<BottomTabBarProps, 'state' | 'navigateToTab'> & { tabs: readonly Tab[]; line: LineColor }) {
  const { c, on } = useTheme(), { t, rtl } = useT(), { bottom } = useSafeAreaInsets(), { width } = useWindowDimensions(), still = useReducedMotion();
  const each = width / tabs.length, name = state.routes[state.index]?.name, at = Math.max(0, tabs.findIndex((x) => x.name === name)), x = useSharedValue(at);
  useEffect(() => { x.value = still ? at : withTiming(at, { duration: 340, easing: Easing.inOut(Easing.cubic) }); }, [at, still, x]);
  const train = useAnimatedStyle(() => ({ transform: [{ translateX: (x.value * each + each / 2 - 29) * (rtl ? -1 : 1) }] }));
  return (
    <View accessibilityRole="tablist" style={{ backgroundColor: c.surface, borderTopWidth: 3, borderColor: c.ink, paddingBottom: Math.max(bottom, 8), flexDirection: 'row' }}>
      <View style={{ position: 'absolute', top: 27, start: 0, end: 0, height: 9, backgroundColor: c[line] }} />
      {tabs.map((_, i) => <View key={i} style={{ position: 'absolute', top: 31.5 - RING / 2 + 3, start: i * each + each / 2 - 20, width: 40, height: 40, borderRadius: 20, borderWidth: 4, borderColor: c.inkMuted, backgroundColor: c.surface }} />)}
      <Animated.View style={[{ position: 'absolute', top: 5, start: 0, width: 58, height: 53, borderRadius: 16, borderWidth: 4, borderColor: c.ink, backgroundColor: c[line] }, train]} />
      {tabs.map((tab, i) => { const active = i === at, route = state.routes.find((r) => r.name === tab.name); return (
        <Press key={tab.name} down={false} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={t(tab.ar, tab.en)} onPress={() => { if (route && !active) navigateToTab(route.key); }} style={{ flex: 1, alignItems: 'center', minHeight: 82, paddingTop: 20 }}>
          <Icon name={tab.icon} size={23} color={active ? on(line) : c.inkMuted} /><View style={{ height: 15 }} /><Tx w={active ? 'bold' : 'medium'} size={13} color={active ? c.ink : c.inkMuted} maxFontSizeMultiplier={1.2} numberOfLines={1}>{t(tab.ar, tab.en)}</Tx></Press>); })}
    </View>
  );
}
