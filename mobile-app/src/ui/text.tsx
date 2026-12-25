import { Platform, Text, type TextProps, type TextStyle } from 'react-native';
import { useT } from '@/lib/t';
import { useTheme } from './theme';

const body = { regular: 'Vazirmatn_400Regular', medium: 'Vazirmatn_500Medium', semi: 'Vazirmatn_600SemiBold', bold: 'Vazirmatn_700Bold' } as const;
const display = { regular: 'Changa_400Regular', semi: 'Changa_600SemiBold', bold: 'Changa_700Bold', extra: 'Changa_800ExtraBold' } as const;
type Common = TextProps & { size?: number; color?: string; center?: boolean };

/** Text to read. Grows with the phone's text size. */
export function Tx({ w = 'regular', size = 16, color, center, style, ...rest }: Common & { w?: keyof typeof body }) {
  const { c } = useTheme(), { rtl } = useT();
  return <Text maxFontSizeMultiplier={2} {...rest} style={[{ fontFamily: body[w], fontSize: size, lineHeight: Math.round(size * 1.65), color: color ?? c.ink, writingDirection: rtl ? 'rtl' : 'ltr' }, center && centred, style]} />;
}
/** Station lettering. Large already, so it grows less; the line height leaves room for Arabic dots. */
export function Hx({ w = 'extra', size = 26, color, center, style, ...rest }: Common & { w?: keyof typeof display }) {
  const { c } = useTheme(), { rtl } = useT();
  return <Text maxFontSizeMultiplier={1.35} accessibilityRole="header" {...rest} style={[{ fontFamily: display[w], fontSize: size, lineHeight: Math.round(size * 1.42), color: color ?? c.ink, writingDirection: rtl ? 'rtl' : 'ltr' }, center && centred, style]} />;
}
/** Codes and seal numbers: always left to right, always Latin digits, spaced so they can be read aloud. */
export function Code({ children, size = 18, color, style, ...rest }: Omit<Common, 'center'>) {
  const { c } = useTheme();
  return <Text maxFontSizeMultiplier={1.5} {...rest} style={[{ fontFamily: display.bold, fontSize: size, lineHeight: Math.round(size * 1.42), letterSpacing: size * 0.06, color: color ?? c.ink, writingDirection: 'ltr', fontVariant: ['tabular-nums'] }, style]}>{children}</Text>;
}
const centred: TextStyle = { textAlign: 'center' };
/** The left of the screen itself, for codes typed into a field. An iPhone laid out from right to left swaps the two names. */
export const trueLeft = (rtl: boolean): 'left' | 'right' => (Platform.OS === 'ios' && rtl ? 'right' : 'left');
