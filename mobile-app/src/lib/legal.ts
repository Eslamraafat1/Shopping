import * as WebBrowser from 'expo-web-browser';
import type { Locale } from '@/config/brand';
import { SITE_URL } from './env';

export type LegalPage = 'terms' | 'privacy' | 'commuter-terms' | 'company-terms' | 'prohibited' | 'claims';
/** Legal pages live on the website, so there is one version of them. */
export function openLegal(page: LegalPage, l: Locale): void { void WebBrowser.openBrowserAsync(`${SITE_URL}/${l}/${page}`); }
