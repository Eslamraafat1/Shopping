import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { brand } from '@/config/brand';
import { useT } from '@/lib/t';
import { Hx } from './text';
import { useTheme } from './theme';

export const LOGO_BODY = 'M8 14v9c0 9.4 5.6 15 15 15h18c9.4 0 15-5.6 15-15v-9';
/** The letter ب: its body is the line you ride, its dot is the parcel you carry. */
export function LogoMark({ size = 40, line, dot }: { size?: number; line?: string; dot?: string }) {
  const { c } = useTheme();
  return <Svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden><Path d={LOGO_BODY} stroke={line ?? c.aubergine} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" /><Circle cx={32} cy={54} r={6.5} fill={dot ?? c.mango} /></Svg>;
}
export function Logo({ size = 34, color, line, dot }: { size?: number; color?: string; line?: string; dot?: string }) {
  const { l } = useT();
  return <View accessible accessibilityRole="image" accessibilityLabel={brand.name[l]} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><LogoMark size={size} {...(line ? { line } : {})} {...(dot ? { dot } : {})} /><Hx w="bold" size={size * 0.68} {...(color ? { color } : {})} accessibilityRole="text">{brand.name[l]}</Hx></View>;
}
