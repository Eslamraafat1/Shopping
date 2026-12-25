import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '@/config/brand';
import { useT } from '@/lib/t';
import { Button, IconButton, Plate } from '@/ui/kit';
import { Logo } from '@/ui/logo';
import { Hx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

/** The station from above. Everyone here was already going somewhere. */
export default function Welcome() {
  const { t, l } = useT(), { c, dark } = useTheme(), { top, bottom } = useSafeAreaInsets(), router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Image source={dark ? require('@assets/art/station-night.webp') as number : require('@assets/art/station.webp') as number} contentFit="cover" contentPosition="top" style={{ position: 'absolute', top: 0, start: 0, end: 0, bottom: 200 }} accessible={false} />
      <View style={{ paddingTop: top + 14, paddingHorizontal: 18 }}>
        <Plate><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Logo size={34} /><IconButton name="settings" label={t('اللغة والشكل', 'Language and theme')} onPress={() => router.push('/settings')} style={{ margin: -8 }} /></View><Hx size={33} style={{ marginTop: 6 }}>{brand.tagline[l]}</Hx></Plate>
      </View>
      <View style={{ flex: 1 }} />
      <View style={{ backgroundColor: c.bg, borderTopWidth: 9, borderColor: c.aubergine, padding: 20, paddingBottom: Math.max(bottom, 14) + 4, gap: 10 }}>
        <Button onPress={() => router.push('/sign-in?mode=up')}>{t('اركب معانا', 'Get on board')}</Button>
        <View style={{ flexDirection: 'row', gap: 10 }}><Button tone="line" style={{ flex: 1 }} onPress={() => router.push('/sign-in')}>{t('عندي حساب', 'Sign in')}</Button><Button tone="line" style={{ flex: 1 }} icon="search" onPress={() => router.push('/track')}>{t('فين طردي؟', 'Track')}</Button></View>
      </View>
    </View>
  );
}
