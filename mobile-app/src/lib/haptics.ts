import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** tick: passing a station. bite: the punch through a ticket. */
export function buzz(kind: 'tick' | 'press' | 'bite' | 'ok' | 'bad'): void {
  if (Platform.OS === 'web') return;
  const run = kind === 'tick' ? Haptics.selectionAsync() : kind === 'press' ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light) : kind === 'bite' ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)
    : Haptics.notificationAsync(kind === 'ok' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
  run.catch(() => undefined);
}
