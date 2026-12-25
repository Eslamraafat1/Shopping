import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { stateLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { Hx, Tx } from './text';
import { useTheme } from './theme';

const place: Record<string, number> = { draft: 0, confirmed: 0, matching: 0.5, matched: 1, sealed: 1.5, picked_up: 2, in_transit: 2.5, ready_for_handover: 3, rescheduled: 3, handover_failed: 3, delivered: 4, settled: 4, returning: 1.5, returned: 0, incident: 2, cancelled: 0 };
const bad = ['handover_failed', 'incident', 'cancelled'], done = ['delivered', 'settled'];
/** The parcel's whole journey as one line with its dot on it. */
export function StateLine({ state, big = false, color, track }: { state: string; big?: boolean; color?: string; track?: string }) {
  const { l, rtl } = useT(), { c } = useTheme(), at = place[state] ?? 0, x = 12 + at * 46, wrong = bad.includes(state);
  const ink = wrong ? c.bad : done.includes(state) ? c.ok : (color ?? c.aubergine), base = track ?? c.grout;
  return (
    <View accessible accessibilityLabel={stateLabel(state, l)} style={big ? { gap: 6 } : { flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {big ? <Hx size={27} color={color && !wrong ? color : wrong ? c.bad : done.includes(state) ? c.ok : c.ink}>{stateLabel(state, l)}</Hx> : null}
      <View style={[big ? { width: '100%', aspectRatio: 208 / 24 } : { width: 92, height: 11 }, rtl ? { transform: [{ scaleX: -1 }] } : null]}>
        <Svg width="100%" height="100%" viewBox="0 0 208 24" fill="none">
          <Path d="M12 12H196" stroke={base} strokeWidth={8} strokeLinecap="round" /><Path d={`M12 12H${x}`} stroke={ink} strokeWidth={8} strokeLinecap="round" />
          {[0, 1, 2, 3, 4].map((i) => <Circle key={i} cx={12 + i * 46} cy={12} r={6.5} fill={c.surface} stroke={i <= at ? ink : base} strokeWidth={4} />)}
          <Circle cx={x} cy={12} r={9.5} fill={wrong ? c.bad : '#ffa91f'} stroke="#2b0f25" strokeWidth={3} />
        </Svg>
      </View>
      {big ? null : <Tx w="bold" size={14} color={wrong ? c.bad : done.includes(state) ? c.ok : c.ink} style={{ flexShrink: 1 }}>{stateLabel(state, l)}</Tx>}
    </View>
  );
}
