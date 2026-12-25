import { memo } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { iconPaths, mirrored } from '@/config/icon-paths';
import { useT } from '@/lib/t';
import { useTheme } from './theme';

/** Drawn for the app by the same law as the website's set: one stroke and one filled dot. */
const own = {
  back: ['M20 12H5M11 6l-6 6 6 6', 20, 6], light: ['M13 3 6 13h5l-1 8 8-11h-6Z', 18, 18], strap: ['M12 2v6M12 8c-5 0-8 4-8 8s3 5 8 5 8-1 8-5-3-8-8-8', 12, 15], cash: ['M3 6h18v12H3ZM6 9v6M18 9v6', 12, 12], block: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M6 6l12 12', 17, 7], edit: ['M5 19l1-5L16 4l4 4L10 18Z', 19, 19], minus: ['M4 12h16', 12, 6], share: ['M12 15V3M7 8l5-5 5 5M5 13v7h14v-7', 12, 18.5], bin: ['M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', 12, 13], switch: ['M4 8h12l-3-3M20 16H8l3 3', 20, 8],
} as const satisfies Record<string, readonly [string, number, number]>;
export type IconName = keyof typeof iconPaths | keyof typeof own;
const all: Record<IconName, readonly [string, number, number]> = { ...iconPaths, ...own };

export const Icon = memo(function Icon({ name, size = 24, color, dot }: { name: IconName; size?: number; color?: string | undefined; dot?: string | undefined }) {
  const { c } = useTheme(), { rtl } = useT(), [d, x, y] = all[name], ink = color ?? c.ink;
  const turn = rtl && (mirrored.includes(name) || name === 'back');
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={turn ? { transform: [{ scaleX: -1 }] } : undefined} aria-hidden importantForAccessibility="no-hide-descendants">
      <Path d={d} stroke={ink} strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" /><Circle cx={x} cy={y} r={2} fill={dot ?? ink} />
    </Svg>
  );
});
