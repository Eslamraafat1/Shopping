import { DevSettings, I18nManager, Platform } from 'react-native';
import * as Updates from 'expo-updates';
import type { Locale } from '@/config/brand';
import { isRtl, needsRestart } from './rtl';

async function restart(): Promise<void> {
  if (__DEV__) DevSettings.reload();
  else await Updates.reloadAsync();
}
/**
 * Lays the app out for the language. Phones fix the direction when the app starts, so a change
 * needs one restart: this returns true when it has asked for it, and nothing should be drawn.
 */
export async function applyDirection(l: Locale): Promise<boolean> {
  if (Platform.OS === 'web') {
    document.documentElement.dir = isRtl(l) ? 'rtl' : 'ltr';
    document.documentElement.lang = l;
    return false;
  }
  if (!needsRestart(l, I18nManager.isRTL)) return false;
  I18nManager.allowRTL(isRtl(l));
  I18nManager.forceRTL(isRtl(l));
  try { await restart(); return true; } catch { return false; }
}
