import type { ComponentType, ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

type Props = { dir?: 'rtl' | 'ltr'; children?: ReactNode; style?: StyleProp<ViewStyle>; accessible?: boolean; accessibilityLabel?: string; pointerEvents?: 'box-none' | 'none' | 'auto'; onLayout?: (e: { nativeEvent: { layout: { width: number; height: number } } }) => void };
/** A view with its own reading direction. The browser needs the attribute, phones the style. */
const Raw = View as unknown as ComponentType<Props>;
export function Dir({ to, style, ...rest }: Omit<Props, 'dir'> & { to: 'rtl' | 'ltr' }) { return <Raw {...rest} dir={to} style={[{ direction: to }, style]} />; }
