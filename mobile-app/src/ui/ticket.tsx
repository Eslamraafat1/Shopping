import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from './theme';

const R = 14, CORNER = 8;
/** A paper ticket: a notch bitten out of each edge, a line of perforations between them, and a stub to tear off. */
export function Ticket({ children, stub, color, edge }: { children: ReactNode; stub: ReactNode; color?: string; edge?: string }) {
  const { c } = useTheme(), [box, setBox] = useState({ w: 0, top: 0, bottom: 0 }), { w, top, bottom } = box, h = top + bottom, ink = edge ?? '#2b0f25';
  const teeth = 5, shape = `M${CORNER} 1H${w - CORNER}Q${w - 1} 1 ${w - 1} ${CORNER}V${top - R}A${R} ${R} 0 0 0 ${w - 1} ${top + R}V${h - CORNER}Q${w - 1} ${h - 1} ${w - CORNER} ${h - 1}H${CORNER}Q1 ${h - 1} 1 ${h - CORNER}V${top + R}A${R} ${R} 0 0 0 1 ${top - R}V${CORNER}Q1 1 ${CORNER} 1Z`;
  return (
    <View onLayout={(e) => { const x = e.nativeEvent.layout.width; setBox((b) => (b.w === x ? b : { ...b, w: x })); }}>
      {w && top && bottom ? <Svg width={w} height={h} style={{ position: 'absolute' }} aria-hidden><Path d={shape} fill={color ?? c.mango} /><Path d={`M${R + 8} ${top}H${w - R - 6}`} stroke={ink} strokeWidth={4} strokeLinecap="round" strokeDasharray={`0.1 ${teeth * 2.2}`} /></Svg> : null}
      <View onLayout={(e) => { const x = e.nativeEvent.layout.height; setBox((b) => (b.top === x ? b : { ...b, top: x })); }} style={{ padding: 20, paddingBottom: 20 }}>{children}</View>
      <View onLayout={(e) => { const x = e.nativeEvent.layout.height; setBox((b) => (b.bottom === x ? b : { ...b, bottom: x })); }} style={{ padding: 20, paddingTop: 18 }}>{stub}</View>
    </View>
  );
}
