import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { brand } from '@/config/brand';

/** Where the API lives. In development it is found on the computer that runs Metro. */
function apiUrl(): string {
  if (Platform.OS === 'web') return window.location.origin;
  const set = process.env.EXPO_PUBLIC_API_URL;
  if (set) return set.replace(/\/+$/, '');
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return __DEV__ && host ? `http://${host}:4310` : `https://${brand.domain}`;
}
export const API_URL = apiUrl();
/** Legal pages and tracking links are the website's. */
export const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL ?? (Platform.OS === 'web' ? `https://${brand.domain}` : API_URL)).replace(/\/+$/, '');
