import { Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import { useMemo, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import type { Line, LineColor, Point } from '@/api/types';
import { buzz } from '@/lib/haptics';
import { useT } from '@/lib/t';
import { Dir } from '@/ui/dir';
import { Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';
import { buildNetwork, edgePath, extend, nearest, placeLabels, routePath } from './layout';

const INK = '#2b0f25';
export type Drawn = { ids: readonly string[]; color: LineColor };
/**
 * Our own network map, drawn with Skia. With onRoute the finger draws: it takes hold of a station
 * and the line follows it from stop to stop. The finger only reads the route, so it never scrolls.
 */
export function LineMap({ points, lines, name, width, height, route = [], onRoute, onDone, drawn, faint = false, label }: {
  points: readonly Point[]; lines: readonly Line[]; name: (id: string) => string; width: number; height: number; route?: readonly string[]; onRoute?: (ids: string[]) => void; onDone?: () => void; /** Lines to show, such as the trips of a week. */ drawn?: readonly Drawn[]; faint?: boolean; label: string;
}) {
  const { c } = useTheme(), { rtl } = useT(), { fontScale } = useWindowDimensions(), net = useMemo(() => buildNetwork(points, lines, { width, height, padX: 30, padY: 26 }), [points, lines, width, height]);
  const held = useRef<string[]>([]), x = useSharedValue(-40), y = useSharedValue(-40), size = useSharedValue(0), [touching, setTouching] = useState(false);
  const last = route.at(-1), from = last ? net.stations.get(last) : undefined;
  const move = (px: number, py: number, start: boolean): void => {
    x.value = px; y.value = py;
    const s = nearest(net, { x: px, y: py }, start ? 48 : 30);
    if (!s) return;
    const next = start && held.current.at(-1) !== s ? [s] : extend(net, held.current, s);
    if (next.length === held.current.length && next.at(-1) === held.current.at(-1)) return;
    held.current = next; buzz('tick'); onRoute?.(next);
  };
  const pan = usePanGesture({ runOnJS: true, enabled: Boolean(onRoute), minDistance: 0,
    onBegin: (e) => { held.current = [...route]; setTouching(true); size.value = withSpring(1); move(e.x, e.y, true); },
    onUpdate: (e) => move(e.x, e.y, false),
    onFinalize: () => { setTouching(false); size.value = withSpring(0); if (held.current.length > 1) { buzz('bite'); onDone?.(); } } });
  const radius = useDerivedValue(() => 11 + size.value * 9), end = useDerivedValue(() => 6 + size.value * 6);
  const tail = useDerivedValue(() => `M${from?.x ?? x.value} ${from?.y ?? y.value}L${x.value} ${y.value}`, [from]);
  const color = (id: string): string => c[lines.find((l) => l.id === id)?.color ?? 'mango'], stations = [...net.stations.values()], on = new Set([...route, ...(drawn ?? []).flatMap((d) => d.ids)]), soft = faint || route.length > 0 || Boolean(drawn?.length);
  const labels = placeLabels(net, { width, height }, (id) => name(id).length * (rtl ? 7 : 7.6) * Math.min(1.25, Math.max(1, fontScale)) + 8, on);
  const map = (
    <Dir to="ltr" style={{ width, height }} accessible accessibilityLabel={label}>
      <Canvas style={{ position: 'absolute', width, height }}>
        <Group opacity={soft ? 0.42 : 1}>{net.edges.flatMap((e) => e.lines.map((id, i) => <Path key={`${e.a}${e.b}${id}`} path={edgePath(net, e, i, 9)} style="stroke" strokeWidth={8} strokeCap="round" strokeJoin="round" color={color(id)} />))}</Group>
        {stations.map((s) => <Group key={s.id}><Circle cx={s.x} cy={s.y} r={s.lines.length > 1 ? 11 : 8.5} color={soft && !on.has(s.id) ? c.inkMuted : c.ink} /><Circle cx={s.x} cy={s.y} r={s.lines.length > 1 ? 6.5 : 4.5} color={c.surface} /></Group>)}
        {(drawn ?? []).map((d, i) => <Group key={i}><Path path={routePath(net, d.ids)} style="stroke" strokeWidth={17} strokeCap="round" strokeJoin="round" color={c.ink} /><Path path={routePath(net, d.ids)} style="stroke" strokeWidth={9} strokeCap="round" strokeJoin="round" color={c[d.color]} /></Group>)}
        {touching && from ? <Path path={tail} style="stroke" strokeWidth={12} strokeCap="round" color={c.mango} opacity={0.75} /> : null}
        {route.length > 1 ? <Group><Path path={routePath(net, route)} style="stroke" strokeWidth={21} strokeCap="round" strokeJoin="round" color={c.ink} /><Path path={routePath(net, route)} style="stroke" strokeWidth={12} strokeCap="round" strokeJoin="round" color={c.mango} /></Group> : null}
        {[...route, ...(drawn ?? []).flatMap((d) => [d.ids[0]!, d.ids.at(-1)!])].map((id, i) => { const s = net.stations.get(id); if (!s) return null; const stop = i === 0 || i === route.length - 1 || i >= route.length; return <Group key={`${id}${i}`}><Circle cx={s.x} cy={s.y} r={stop ? 14 : 8} color={INK} /><Circle cx={s.x} cy={s.y} r={stop ? 8.5 : 4} color="#ffffff" /></Group>; })}
        {onRoute && touching ? <Group><Circle cx={x} cy={y} r={radius} color={INK} /><Circle cx={x} cy={y} r={end} color="#ffa91f" /></Group> : null}
      </Canvas>
      {stations.map((s) => { const strong = on.has(s.id), p = labels.get(s.id); return p ? (
        <View key={s.id} pointerEvents="none" style={{ position: 'absolute', top: p.top, left: p.left - 20, width: p.width + 40, height: 24, alignItems: 'center', justifyContent: 'center' }}>
          <Tx w={strong ? 'bold' : 'semi'} size={14} maxFontSizeMultiplier={1.25} numberOfLines={1} color={soft && !strong ? c.inkMuted : c.ink} style={{ backgroundColor: p.clear ? undefined : c.bg, paddingHorizontal: 3, borderRadius: 4, lineHeight: 24, writingDirection: rtl ? 'rtl' : 'ltr' }}>{name(s.id)}</Tx></View>) : null; })}
    </Dir>
  );
  return onRoute ? <GestureDetector gesture={pan}>{map}</GestureDetector> : map;
}
