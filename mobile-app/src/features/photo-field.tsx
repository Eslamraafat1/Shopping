import { Image } from 'expo-image';
import * as Picker from 'expo-image-picker';
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { preparePhoto } from '@/lib/photo';
import { useT } from '@/lib/t';
import { Button, Riding } from '@/ui/kit';
import { Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';
import { toast } from '@/ui/toast';

/** One photo, taken now or chosen, made smaller on the phone before it goes anywhere. */
export function PhotoField({ label, hint, value, onChange, front = false, library = true }: { label: string; hint?: string; value: string | null; onChange: (uri: string) => void; front?: boolean; library?: boolean }) {
  const { t } = useT(), { c } = useTheme(), [busy, setBusy] = useState(false);
  const pick = async (camera: boolean): Promise<void> => {
    if (camera && Platform.OS !== 'web' && !(await Picker.requestCameraPermissionsAsync()).granted) { toast(t('الكاميرا مقفولة على التطبيق. افتحها من إعدادات الموبايل.', 'The camera is off for this app. Turn it on in the phone settings.'), true); return; }
    const options: Picker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, exif: false, cameraType: front ? Picker.CameraType.front : Picker.CameraType.back };
    try {
      const r = camera && Platform.OS !== 'web' ? await Picker.launchCameraAsync(options) : await Picker.launchImageLibraryAsync(options);
      if (r.canceled || !r.assets[0]) return;
      setBusy(true); onChange(await preparePhoto(r.assets[0].uri));
    } catch { toast(t('الصورة مانفعتش. جرّب تاني.', 'That photo did not work. Try again.'), true); } finally { setBusy(false); }
  };
  return (
    <View style={{ gap: 8 }}>
      <Tx w="semi">{label}</Tx>{hint ? <Tx size={14} color={c.inkMuted}>{hint}</Tx> : null}
      {value || busy ? <View style={{ height: 200, borderRadius: 10, overflow: 'hidden', borderWidth: 2.5, borderColor: c.ink, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>{busy ? <Riding width={120} /> : <Image source={{ uri: value! }} contentFit="cover" style={{ width: '100%', height: '100%' }} accessibilityLabel={label} />}</View> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}><Button small tone="line" icon="camera" style={{ flex: 1 }} onPress={() => void pick(true)}>{value ? t('صوّر تاني', 'Take another') : t('صوّر', 'Take a photo')}</Button>{library && Platform.OS !== 'web' ? <Button small tone="quiet" onPress={() => void pick(false)}>{t('من الصور', 'From photos')}</Button> : null}</View>
    </View>
  );
}
