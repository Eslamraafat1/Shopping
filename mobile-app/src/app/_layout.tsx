import { useFonts } from 'expo-font';
import { LocaleProvider, Stack, useRouter, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Changa_400Regular } from '@expo-google-fonts/changa/400Regular';
import { Changa_600SemiBold } from '@expo-google-fonts/changa/600SemiBold';
import { Changa_700Bold } from '@expo-google-fonts/changa/700Bold';
import { Changa_800ExtraBold } from '@expo-google-fonts/changa/800ExtraBold';
import { Vazirmatn_400Regular } from '@expo-google-fonts/vazirmatn/400Regular';
import { Vazirmatn_500Medium } from '@expo-google-fonts/vazirmatn/500Medium';
import { Vazirmatn_600SemiBold } from '@expo-google-fonts/vazirmatn/600SemiBold';
import { Vazirmatn_700Bold } from '@expo-google-fonts/vazirmatn/700Bold';
import { applyDirection } from '@/lib/direction';
import { useLive } from '@/lib/live';
import { loadPrefs } from '@/lib/prefs';
import { usePushTaps } from '@/lib/push';
import { keep, persister, queries, useMe } from '@/lib/query';
import { useT } from '@/lib/t';
import { steps, useSync } from '@/offline/runtime';
import { Dir } from '@/ui/dir';
import { Button } from '@/ui/kit';
import { LogoMark } from '@/ui/logo';
import { Landing, SPLASH } from '@/ui/splash';
import { Hx, Tx } from '@/ui/text';
import { ThemeProvider, useTheme } from '@/ui/theme';
import { Toaster } from '@/ui/toast';

void SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: false });

export default function Root() {
  const [ready, setReady] = useState(false);
  const [fonts, problem] = useFonts({ Changa_400Regular, Changa_600SemiBold, Changa_700Bold, Changa_800ExtraBold, Vazirmatn_400Regular, Vazirmatn_500Medium, Vazirmatn_600SemiBold, Vazirmatn_700Bold });
  useEffect(() => { void (async () => { const [p] = await Promise.all([loadPrefs(), steps.load()]); if (!(await applyDirection(p.locale))) setReady(true); })(); }, []);
  const up = ready && (fonts || Boolean(problem));
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: SPLASH.field }}>
      {ready ? <PersistQueryClientProvider client={queries} persistOptions={{ persister, maxAge: 7 * 86_400_000, buster: '1', dehydrateOptions: { shouldDehydrateQuery: (q) => q.state.status === 'success' && keep(q.queryKey) } }}><ThemeProvider>{up ? <Shell /> : null}</ThemeProvider></PersistQueryClientProvider> : null}
      <Landing ready={up} />
    </GestureHandlerRootView>
  );
}
function Shell() {
  const { l } = useT(), { c } = useTheme(), still = useReducedMotion(), me = useMe(), dir = l === 'ar' ? 'rtl' : 'ltr';
  useSync(me.data?.userId ?? null); useLive(Boolean(me.data)); usePushTaps(Boolean(me.data));
  useEffect(() => { if (Platform.OS !== 'web') void SystemUI.setBackgroundColorAsync(c.bg); }, [c.bg]);
  return (
    <LocaleProvider direction={dir}><Dir to={dir} style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: still ? 'fade' : Platform.OS === 'ios' ? 'default' : 'slide_from_right' }}>
        <Stack.Screen name="index" options={{ animation: 'none' }} /><Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} /><Stack.Screen name="welcome" options={{ animation: 'fade' }} />
        <Stack.Screen name="(me)" options={{ animation: 'fade' }} /><Stack.Screen name="(company)" options={{ animation: 'fade' }} /><Stack.Screen name="(point)" options={{ animation: 'fade' }} />
        <Stack.Screen name="handover/[id]" options={{ animation: 'slide_from_bottom' }} /><Stack.Screen name="safety" options={{ animation: 'slide_from_bottom' }} /><Stack.Screen name="scan" options={{ animation: 'slide_from_bottom' }} />
      </Stack>
      <Toaster />
    </Dir></LocaleProvider>
  );
}
/** Something in a screen broke. The steps already on the phone are safe. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const { t } = useT(), router = useRouter();
  return (
    <ThemeProvider><View style={{ flex: 1, justifyContent: 'center', padding: 28, gap: 18, backgroundColor: '#eff3f1' }}><LogoMark size={92} /><Hx size={32} color="#2b0f25">{t('حاجة وقعت منّنا', 'We dropped something')}</Hx><Tx color="#2b0f25">{t('مش غلطتك. خطواتك المحفوظة على الموبايل زي ما هي.', 'It was not you. The steps kept on your phone are safe.')}</Tx><Button tone="ink" onPress={() => void retry()}>{t('جرّب تاني', 'Try again')}</Button><Button tone="onLine" onPress={() => { router.replace('/'); void retry(); }}>{t('ارجع للأول', 'Back to the start')}</Button></View></ThemeProvider>
  );
}
