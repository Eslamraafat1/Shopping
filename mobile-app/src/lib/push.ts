import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { api } from './api';
import { prefs } from './prefs';

/** Where a notice leads. Its data holds ids only: no names, places or sums. */
export function noticePath(kind: string, data: Record<string, unknown>): string {
  if (kind === 'message' && typeof data.conversationId === 'string') return `/chat/${data.conversationId}`;
  if (kind.startsWith('verification')) return '/verify';
  if (kind.startsWith('appeal') || kind === 'trust_lowered') return '/trust';
  if (kind === 'offer') return '/today';
  if (typeof data.shipmentId === 'string') { if (kind === 'matched' || kind === 'handover_failed') return `/shipment/${data.shipmentId}`; if (['sealed', 'arrived', 'try_again', 'bring_back'].includes(kind)) return `/carry/${data.shipmentId}`; }
  return '/notifications';
}
export type PushAnswer = 'on' | 'refused' | 'unavailable';
/** Asked only from a button that says what will be sent. */
export async function enablePush(): Promise<PushAnswer> {
  if (Platform.OS === 'web' || (Platform.OS === 'ios' && !Device.isDevice)) return 'unavailable';
  // eslint-disable-next-line import/namespace -- the plugin cannot follow this package's compiled enum; the type checker does
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('default', { name: prefs().locale === 'ar' ? 'طرود ورسايل' : 'Parcels and messages', importance: Notifications.AndroidImportance.DEFAULT });
  let p = await Notifications.getPermissionsAsync();
  if (!p.granted && p.canAskAgain) p = await Notifications.requestPermissionsAsync();
  if (!p.granted) return 'refused';
  const projectId = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;
  if (Platform.OS !== 'android' && !projectId) return 'unavailable';
  try {
    // Android talks to Firebase itself and needs no Expo account. An iPhone goes through Expo.
    const token = Platform.OS === 'android' ? String((await Notifications.getDevicePushTokenAsync()).data) : (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await api('PUT', '/me/push-token', { token, platform: Platform.OS });
    return 'on';
  } catch { return 'unavailable'; }
}
export async function pushIsOn(): Promise<boolean> { return Platform.OS !== 'web' && (await Notifications.getPermissionsAsync()).granted; }

if (Platform.OS !== 'web') Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });
/** Opens what a notice is about, also when the notice started the app. */
export function usePushTaps(ready: boolean): void {
  useEffect(() => {
    if (Platform.OS === 'web' || !ready) return;
    const open = (r: Notifications.NotificationResponse | null): void => { if (!r) return; const d = r.notification.request.content.data as Record<string, unknown>; Notifications.clearLastNotificationResponse(); router.push(noticePath(String(d.kind ?? ''), d)); };
    open(Notifications.getLastNotificationResponse());
    // The phone's address for notices can change, so one that already said yes tells us again at each start. It asks nothing.
    void pushIsOn().then((on) => { if (on) void enablePush(); });
    const s = Notifications.addNotificationResponseReceivedListener(open);
    return () => s.remove();
  }, [ready]);
}
