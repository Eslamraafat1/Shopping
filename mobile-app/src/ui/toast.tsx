import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import Animated, { FadeOutUp, SlideInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './icon';
import { Tx } from './text';
import { useTheme } from './theme';

type Message = { id: number; text: string; bad: boolean };
let push: ((m: Message) => void) | null = null;
let count = 0;
/** Says what just happened, beside the safety handle and never over it, on screen and to a screen reader. */
export function toast(text: string, bad = false): void {
  push?.({ id: ++count, text, bad });
  AccessibilityInfo.announceForAccessibility?.(text);
}
export function Toaster() {
  const [m, set] = useState<Message | null>(null), { c } = useTheme(), { top } = useSafeAreaInsets();
  useEffect(() => { push = set; return () => { push = null; }; }, []);
  useEffect(() => { if (!m) return; const id = setTimeout(() => set(null), m.bad ? 5000 : 3200); return () => clearTimeout(id); }, [m]);
  if (!m) return null;
  return (
    <Animated.View key={m.id} entering={SlideInUp.duration(220)} exiting={FadeOutUp.duration(160)} accessibilityLiveRegion="polite" pointerEvents="none"
      style={{ position: 'absolute', top: top + 8, start: 12, end: 92, zIndex: 50, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 8, backgroundColor: c.ink }}>
      <Icon name={m.bad ? 'alert' : 'check'} color={c.bg} dot={c.mango} />
      <Tx w="semi" color={c.bg} style={{ flex: 1 }}>{m.text}</Tx>
    </Animated.View>
  );
}
