import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';
import { buzz } from '@/lib/haptics';
import { scannedValue } from '@/lib/links';
import { useT } from '@/lib/t';
import { Art } from '@/ui/art';
import { Button, Field, Note } from '@/ui/kit';
import { Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

/** The camera reads a label or a seal; typing does the same job when it cannot. */
export function Scanner({ onValue, busy = false, label }: { onValue: (v: string) => void; busy?: boolean; label?: string }) {
  const { t } = useT(), { c } = useTheme(), [allowed, ask] = useCameraPermissions(), [on, setOn] = useState(false), [light, setLight] = useState(false), [text, setText] = useState(''), [bad, setBad] = useState(false), last = useRef('');
  const start = async (): Promise<void> => { const p = allowed?.granted ? allowed : await ask(); setBad(!p.granted); setOn(p.granted); last.current = ''; };
  const corner = (v: 'top' | 'bottom', h: 'start' | 'end') => <View key={v + h} style={{ position: 'absolute', [v]: 18, [h]: 18, width: 44, height: 44, borderColor: c.mango, [v === 'top' ? 'borderTopWidth' : 'borderBottomWidth']: 8, [h === 'start' ? 'borderStartWidth' : 'borderEndWidth']: 8, [`border${v === 'top' ? 'Top' : 'Bottom'}${h === 'start' ? 'Start' : 'End'}Radius`]: 12 }} />;
  return (
    <View style={{ gap: 16 }}>
      {on ? <View style={{ height: 260, borderRadius: 12, overflow: 'hidden', backgroundColor: '#1a0b17' }}>
        <CameraView style={{ flex: 1 }} facing="back" enableTorch={light} barcodeScannerSettings={{ barcodeTypes: ['qr', 'code128'] }} onBarcodeScanned={({ data }) => { const v = scannedValue(data); if (!v || v === last.current) return; last.current = v; buzz('ok'); setOn(false); onValue(v); }} />
        {(['top', 'bottom'] as const).flatMap((v) => (['start', 'end'] as const).map((h) => corner(v, h)))}
      </View> : <Pressable accessible={false} onPress={() => void start()} style={{ height: 210, borderRadius: 12, overflow: 'hidden', backgroundColor: '#2b0f25', alignItems: 'center', justifyContent: 'center' }}><Art name="parcel" height={118} />{(['top', 'bottom'] as const).flatMap((v) => (['start', 'end'] as const).map((h) => corner(v, h)))}</Pressable>}
      {on ? <View style={{ flexDirection: 'row', gap: 10 }}><Button small tone="line" icon="light" style={{ flex: 1 }} onPress={() => setLight(!light)}>{light ? t('اطفي النور', 'Light off') : t('نوّر', 'Light on')}</Button><Button small tone="line" icon="close" style={{ flex: 1 }} onPress={() => setOn(false)}>{t('اقفل الكاميرا', 'Stop')}</Button></View>
        : <Button icon="scan" onPress={() => void start()}>{t('افتح الكاميرا وامسح', 'Open the camera and scan')}</Button>}
      {bad ? <Note><Tx w="medium">{t('الكاميرا مقفولة على التطبيق. تقدر تفتحها من إعدادات الموبايل، أو تكتب الكود.', 'The camera is off for this app. Turn it on in the phone settings, or type the code.')}</Tx>{Platform.OS === 'web' ? null : <Button small tone="quiet" onPress={() => void Linking.openSettings()}>{t('افتح الإعدادات', 'Open settings')}</Button>}</Note> : null}
      <Field label={label ?? t('أو اكتب الكود أو رقم الختم', 'Or type the code or seal number')} code value={text} onChangeText={(v) => setText(v.toUpperCase())} autoCapitalize="characters" autoCorrect={false} autoComplete="off" returnKeyType="search" onSubmitEditing={() => { if (text.trim()) onValue(scannedValue(text)); }} />
      {text.trim().length >= 4 ? <Button tone="line" icon="search" busy={busy} onPress={() => onValue(scannedValue(text))}>{t('هات الطرد', 'Find it')}</Button> : null}
    </View>
  );
}
