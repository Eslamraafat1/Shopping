import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useTheme } from './theme';

export type StopState = 'past' | 'now' | 'next' | 'bad';
/** Things that happen in order hang on a line that runs down the page; the dot is where we are. */
export function Rail({ children }: { children: ReactNode }) { return <View>{children}</View>; }
export function Stop({ children, state = 'next', first = false, last = false, color }: { children: ReactNode; state?: StopState; first?: boolean; last?: boolean; color?: string }) {
  const { c } = useTheme(), line = color ?? c.aubergine, edge = state === 'bad' ? c.bad : state === 'next' ? c.inkMuted : line;
  return (
    <View style={{ flexDirection: 'row', gap: 16 }}>
      <View style={{ width: 34, alignItems: 'center' }}>
        <View style={{ position: 'absolute', width: 9, top: first ? 17 : 0, height: first ? 0 : 17, backgroundColor: state === 'next' ? c.grout : line }} />
        {last ? null : <View style={{ position: 'absolute', width: 9, top: 17, bottom: 0, backgroundColor: state === 'past' ? line : c.grout }} />}
        <View style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 6, borderColor: edge, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>{state === 'now' || state === 'bad' ? <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: state === 'bad' ? c.bad : c.mango }} /> : null}</View>
      </View>
      <View style={{ flex: 1, paddingTop: 4, paddingBottom: last ? 0 : 26, gap: 10 }}>{children}</View>
    </View>
  );
}
