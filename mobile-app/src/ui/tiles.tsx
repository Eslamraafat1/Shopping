import { useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from './theme';

/** The glazed wall of a station: grout, and one bright edge on every tile. */
export function Tiles({ size = 54, height, color, shine }: { size?: number; height?: number; color?: string; shine?: string }) {
  const w = useWindowDimensions(), { c, dark } = useTheme(), h = height ?? w.height, cols = Math.ceil(w.width / size), rows = Math.ceil(h / size);
  let grout = '', glaze = '';
  for (let x = 1; x <= cols; x++) grout += `M${x * size} 0V${h}`;
  for (let y = 1; y <= rows; y++) grout += `M0 ${y * size}H${w.width}`;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if ((x * 7 + y * 5) % 3 !== 0) glaze += `M${x * size + 9} ${y * size + 20}V${y * size + 14}Q${x * size + 9} ${y * size + 9} ${x * size + 14} ${y * size + 9}H${x * size + 26}`;
  return <Svg width={w.width} height={h} style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none" aria-hidden><Path d={grout} stroke={color ?? c.grout} strokeWidth={2} opacity={dark ? 0.6 : 1} /><Path d={glaze} stroke={shine ?? (dark ? '#4d2f45' : '#ffffff')} strokeWidth={3} strokeLinecap="round" fill="none" /></Svg>;
}
