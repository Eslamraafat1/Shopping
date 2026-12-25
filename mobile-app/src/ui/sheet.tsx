import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import Animated, { Easing, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@/lib/t';
import { Dir } from './dir';
import { IconButton } from './kit';
import { Hx } from './text';
import { useTheme } from './theme';

/** Slides up within reach of the thumb. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const { c } = useTheme(), { t, l } = useT(), { bottom, top } = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Dir to={l === 'ar' ? 'rtl' : 'ltr'} style={{ flex: 1 }}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end', paddingTop: top + 40 }}>
          <Pressable accessibilityLabel={t('اقفل', 'Close')} onPress={onClose} style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, backgroundColor: 'rgba(26,11,23,0.62)' }} />
          <Animated.View entering={SlideInDown.duration(280).easing(Easing.out(Easing.cubic))} accessibilityViewIsModal style={{ maxHeight: '100%', backgroundColor: c.bg, borderTopStartRadius: 18, borderTopEndRadius: 18, borderTopWidth: 9, borderColor: c.mango }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingStart: 20, paddingEnd: 8, paddingTop: 8 }}><Hx w="bold" size={24} style={{ flex: 1 }}>{title}</Hx><IconButton name="close" label={t('اقفل', 'Close')} onPress={onClose} /></View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 8, paddingBottom: bottom + 24, gap: 18 }}>{children}</ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </Dir>
    </Modal>
  );
}
