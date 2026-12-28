import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View, type PressableProps, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, Easing } from 'react-native-reanimated';
import { ApiError, errorText } from '@/lib/api';
import { buzz } from '@/lib/haptics';
import { clockText } from '@/lib/rtl';
import { useT } from '@/lib/t';
import { Art, type ArtName } from './art';
import { Icon, type IconName } from './icon';
import { Code, Hx, trueLeft, Tx } from './text';
import { useTheme } from './theme';

export const HIT = 58;
type Style = StyleProp<ViewStyle>;
/** Everything that can be pressed gives way a little under the thumb. */
export function Press({ children, style, down = true, onPress, ...rest }: Omit<PressableProps, 'style' | 'children'> & { children: ReactNode; style?: Style; down?: boolean }) {
  return <Pressable accessibilityRole="button" {...rest} onPress={onPress ? (e) => { buzz('press'); onPress(e); } : undefined} style={({ pressed }) => [style, pressed && down ? { transform: [{ translateY: 2 }], opacity: 0.86 } : null]}>{children}</Pressable>;
}
/** Work in progress: the dot rides along its line. */
export function Riding({ width = 64, color, dot }: { width?: number; color?: string; dot?: string }) {
  const { c } = useTheme(), { rtl } = useT(), still = useReducedMotion(), x = useSharedValue(0);
  useEffect(() => { if (still) return; x.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, true); return () => cancelAnimation(x); }, [still, x]);
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * (width - 14) * (rtl ? -1 : 1) }] }));
  return <View style={{ width, height: 14, justifyContent: 'center' }}><View style={{ height: 5, borderRadius: 3, backgroundColor: color ?? c.grout }} /><Animated.View style={[{ position: 'absolute', start: 0, width: 14, height: 14, borderRadius: 7, backgroundColor: dot ?? c.mango }, move]} /></View>;
}

type Tone = 'primary' | 'ink' | 'line' | 'bad' | 'quiet' | 'onLine';
export function Button({ children, onPress, tone = 'primary', icon, busy = false, disabled = false, style, label, small = false }: { children: string; onPress: () => void; tone?: Tone; icon?: IconName; busy?: boolean; disabled?: boolean; style?: Style; label?: string; small?: boolean }) {
  const { c } = useTheme(), off = disabled || busy;
  // "ink" and "onLine" sit on a full field of a line's colour, which stays the same in both themes.
  const look = { primary: [c.aubergine, c.onAubergine, null], ink: ['#2b0f25', '#ffffff', null], line: [null, c.ink, c.ink], bad: [c.bad, c.surface, null], quiet: [null, c.ink, null], onLine: [null, '#2b0f25', '#2b0f25'] }[tone] as [string | null, string, string | null];
  return (
    <Press onPress={onPress} disabled={off} accessibilityLabel={label ?? children} accessibilityState={{ disabled: off, busy }}
      style={[{ minHeight: small ? 48 : HIT, borderRadius: 8, paddingHorizontal: tone === 'quiet' ? 10 : small ? 16 : 20, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: look[0] ?? 'transparent', borderWidth: look[2] ? 2.5 : 0, borderColor: look[2] ?? 'transparent', opacity: disabled && !busy ? 0.42 : 1 }, style]}>
      {busy ? <Riding width={56} color={look[1]} /> : <>{icon ? <Icon name={icon} color={look[1]} dot={tone === 'primary' || tone === 'ink' ? c.mango : look[1]} /> : null}<Hx w="bold" size={small ? 16 : 19} color={look[1]} center accessibilityRole="text" style={{ flexShrink: 1, textDecorationLine: tone === 'quiet' ? 'underline' : 'none' }}>{children}</Hx></>}
    </Press>
  );
}
export function IconButton({ name, label, onPress, color, style }: { name: IconName; label: string; onPress: () => void; color?: string; style?: Style }) {
  return <Press onPress={onPress} accessibilityLabel={label} hitSlop={4} style={[{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }, style]}><Icon name={name} size={26} color={color} /></Press>;
}
/** An enamel station plate: two borders and a screw in each corner. For codes and sums. */
export function Plate({ children, color, ink, style }: { children: ReactNode; color?: string; ink?: string; style?: Style }) {
  const { c } = useTheme(), edge = ink ?? c.ink, screw: ViewStyle = { position: 'absolute', width: 7, height: 7, borderRadius: 4, backgroundColor: edge };
  return (
    <View style={[{ backgroundColor: color ?? c.surface, borderRadius: 12, padding: 5, borderWidth: 3, borderColor: edge }, style]}>
      <View style={{ borderWidth: 1.5, borderColor: edge, borderRadius: 6, paddingHorizontal: 20, paddingVertical: 16 }}>{children}</View>
      <View style={[screw, { top: 11, start: 11 }]} /><View style={[screw, { top: 11, end: 11 }]} /><View style={[screw, { bottom: 11, start: 11 }]} /><View style={[screw, { bottom: 11, end: 11 }]} />
    </View>
  );
}
/** Six digits to say out loud, in two groups. */
export function CodePlate({ code, label }: { code: string | null; label: string }) {
  const { t } = useT(), ink = '#2b0f25', { c } = useTheme();
  return <Plate color={c.mango} ink={ink}><Tx w="semi" color={ink} center>{label}</Tx><View style={{ alignItems: 'center' }}><Code size={50} color={ink} accessibilityLabel={code ? code.split('').join(' ') : t('الكود لسه بيتحمّل', 'The code is loading')} adjustsFontSizeToFit numberOfLines={1}>{code ? `${code.slice(0, 3)} ${code.slice(3)}` : '··· ···'}</Code></View></Plate>;
}
export function Section({ title, children, action, style }: { title?: string; children: ReactNode; action?: ReactNode; style?: Style }) {
  return <View style={[{ gap: 14 }, style]}>{title ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><Hx w="bold" size={23} style={{ flexShrink: 1 }}>{title}</Hx>{action}</View> : null}{children}</View>;
}
/** A plain block of the surface colour. No shadow: the tile edge is enough. */
export function Panel({ children, style }: { children: ReactNode; style?: Style }) { const { c } = useTheme(); return <View style={[{ backgroundColor: c.surface, borderRadius: 10, padding: 18, gap: 14 }, style]}>{children}</View>; }
export function Tag({ children, tone = 'plain' }: { children: string; tone?: 'plain' | 'ok' | 'warn' | 'bad' }) {
  const { c } = useTheme(), color = tone === 'plain' ? c.ink : c[tone];
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><View style={{ width: 11, height: 11, borderRadius: 6, borderWidth: 3, borderColor: color }} /><Tx w="bold" size={14} color={color}>{children}</Tx></View>;
}
/** Something to know before going on. */
export function Note({ children, tone = 'warn', icon }: { children: ReactNode; tone?: 'warn' | 'bad' | 'ok'; icon?: IconName }) {
  const { c } = useTheme();
  return <View accessibilityRole={tone === 'bad' ? 'alert' : undefined} style={{ flexDirection: 'row', gap: 12, padding: 16, borderRadius: 10, borderWidth: 2.5, borderColor: c[tone], backgroundColor: c.surface }}><Icon name={icon ?? (tone === 'ok' ? 'check' : 'alert')} color={c[tone]} /><View style={{ flex: 1 }}>{typeof children === 'string' ? <Tx w="medium">{children}</Tx> : children}</View></View>;
}
/** A line of a list that leads somewhere. */
export function Row({ title, note, icon, onPress, end, tone }: { title: string; note?: string | undefined; icon?: IconName; onPress?: () => void; end?: ReactNode; tone?: 'bad' }) {
  const { c } = useTheme(), color = tone === 'bad' ? c.bad : c.ink;
  const body = <>{icon ? <Icon name={icon} size={26} color={color} dot={tone ? undefined : c.mango} /> : null}<View style={{ flex: 1 }}><Tx w="semi" size={17} color={color}>{title}</Tx>{note ? <Tx size={14} color={c.inkMuted}>{note}</Tx> : null}</View>{end}{onPress ? <Icon name="arrow" size={20} color={c.inkMuted} /> : null}</>;
  const style: ViewStyle = { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 };
  return onPress ? <Press onPress={onPress} accessibilityLabel={note ? `${title}. ${note}` : title} style={style}>{body}</Press> : <View style={style}>{body}</View>;
}
export function Rows({ children }: { children: ReactNode[] }) {
  const { c } = useTheme(), list = children.flat().filter(Boolean);
  return <View>{list.map((x, i) => <View key={i} style={i > 0 ? { borderTopWidth: 2, borderColor: c.grout } : null}>{x}</View>)}</View>;
}
/** Name and value pairs, on the two edges. */
export function Facts({ items, color, muted }: { items: readonly (readonly [string, ReactNode] | null)[]; color?: string; muted?: string }) {
  const { c } = useTheme();
  return <View style={{ gap: 8 }}>{items.flatMap((x) => (x ? [<View key={x[0]} accessible style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 20 }}><Tx size={15} color={muted ?? c.inkMuted}>{x[0]}</Tx>{typeof x[1] === 'string' ? <Tx w="bold" size={16} color={color ?? c.ink} style={{ flexShrink: 1, textAlign: 'end' }}>{x[1]}</Tx> : x[1]}</View>] : []))}</View>;
}

export function Field({ label, hint, error, big = false, code = false, style, ...input }: TextInputProps & { label: string; hint?: string | undefined; error?: string | undefined; big?: boolean; code?: boolean }) {
  const { c } = useTheme(), { rtl, l } = useT(), [on, setOn] = useState(false), figures = !code && !big && /^(number|decimal)/.test(input.keyboardType ?? '');
  return (
    <View style={{ gap: 6 }}>
      <Tx w="semi">{label}</Tx>
      <TextInput accessibilityLabel={hint ? `${label}. ${hint}` : label} placeholderTextColor={c.inkMuted} selectionColor={c.aubergine} maxFontSizeMultiplier={1.5} {...input} {...(figures && input.value ? { value: clockText(input.value, l) } : {})}
        onFocus={(e) => { setOn(true); input.onFocus?.(e); }} onBlur={(e) => { setOn(false); input.onBlur?.(e); }}
        style={[{ minHeight: big ? 72 : 58, borderRadius: 8, borderWidth: 2.5, borderColor: error ? c.bad : on ? c.aubergine : c.ink, backgroundColor: c.surface, color: c.ink, paddingHorizontal: 16, paddingVertical: 10, fontSize: big ? 32 : 18, fontFamily: code || big ? 'Changa_700Bold' : 'Vazirmatn_500Medium', textAlign: big ? 'center' : code ? trueLeft(rtl) : 'start', writingDirection: code ? 'ltr' : rtl ? 'rtl' : 'ltr' }, input.multiline ? { minHeight: 120, textAlignVertical: 'top', fontSize: 17 } : null, code && !big ? { letterSpacing: 1 } : null, { outlineStyle: 'none' } as object, style]} />
      {error ? <Tx w="semi" size={14} color={c.bad} accessibilityRole="alert">{error}</Tx> : hint ? <Tx size={14} color={c.inkMuted}>{hint}</Tx> : null}
    </View>
  );
}
/** A tick that is punched, like a ticket. */
export function Check({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const { c } = useTheme();
  return <Press onPress={() => onChange(!value)} accessibilityRole="checkbox" accessibilityState={{ checked: value }} accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: HIT, paddingVertical: 6 }}>
    <View style={{ width: 34, height: 34, borderRadius: 8, borderWidth: 3, borderColor: c.ink, backgroundColor: value ? c.mango : c.surface, alignItems: 'center', justifyContent: 'center' }}>{value ? <Icon name="check" size={22} color="#2b0f25" /> : null}</View><Tx w="medium" style={{ flex: 1 }}>{label}</Tx></Press>;
}
/** On or off, drawn as a dot that changes platform. */
export function Switch({ label, note, value, onChange, busy = false }: { label: string; note?: string; value: boolean; onChange: (v: boolean) => void; busy?: boolean }) {
  const { c } = useTheme();
  return <Press onPress={() => onChange(!value)} disabled={busy} accessibilityRole="switch" accessibilityState={{ checked: value, busy }} accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: HIT, paddingVertical: 8 }}>
    <View style={{ flex: 1 }}><Tx w="semi" size={17}>{label}</Tx>{note ? <Tx size={14} color={c.inkMuted}>{note}</Tx> : null}</View>
    <View style={{ width: 62, height: 34, justifyContent: 'center' }}><View style={{ height: 12, borderRadius: 6, backgroundColor: value ? c.aubergine : c.grout }} /><View style={{ position: 'absolute', [value ? 'end' : 'start']: 0, width: 32, height: 32, borderRadius: 16, borderWidth: 5, borderColor: value ? c.aubergine : c.inkMuted, backgroundColor: value ? c.mango : c.surface }} /></View></Press>;
}
type Option<V> = readonly [V, string] | readonly [V, string, string];
/** Two to four answers as stations on one line. */
export function Stations<V extends string | number>({ label, options, value, onChange, hideLabel = false }: { label: string; options: readonly Option<V>[]; value: V; onChange: (v: V) => void; hideLabel?: boolean }) {
  const { c } = useTheme(), at = options.findIndex((o) => o[0] === value), half = 50 / options.length;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ gap: 6 }}>
      {hideLabel ? null : <Tx w="semi">{label}</Tx>}
      <View style={{ flexDirection: 'row' }}>
        <View style={{ position: 'absolute', top: 18, start: `${half}%`, end: `${half}%`, height: 8, backgroundColor: c.grout }} />
        <View style={{ position: 'absolute', top: 18, start: `${half}%`, width: `${Math.max(0, at) * half * 2}%`, height: 8, backgroundColor: c.aubergine }} />
        {options.map((o, i) => <Press key={o[0]} onPress={() => onChange(o[0])} accessibilityRole="radio" accessibilityState={{ checked: i === at }} accessibilityLabel={o[1]} style={{ flex: 1, alignItems: 'center', gap: 4, minHeight: 72, paddingTop: 5 }}>
          <View style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 5, borderColor: i <= at ? c.aubergine : c.inkMuted, backgroundColor: i === at ? c.mango : c.surface }} />
          <Tx w={i === at ? 'bold' : 'medium'} size={15} center color={i === at ? c.ink : c.inkMuted}>{o[1]}</Tx></Press>)}
      </View>
    </View>
  );
}
/** Longer answers, one under the other on a line that runs down the side. */
export function Pick<V extends string | number>({ label, options, value, onChange, hideLabel = false }: { label: string; options: readonly Option<V>[]; value: V | null; onChange: (v: V) => void; hideLabel?: boolean }) {
  const { c } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ gap: 4 }}>
      {hideLabel ? null : <Tx w="semi">{label}</Tx>}
      <View>{options.map((o, i) => { const on = o[0] === value; return <Press key={o[0]} onPress={() => onChange(o[0])} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={o[2] ? `${o[1]}. ${o[2]}` : o[1]} style={{ minHeight: HIT, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 9 }}>
        <View style={{ position: 'absolute', start: 13, width: 8, top: i === 0 ? '50%' : 0, bottom: i === options.length - 1 ? '50%' : 0, backgroundColor: c.grout }} />
        <View style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 5, borderColor: on ? c.aubergine : c.inkMuted, backgroundColor: on ? c.mango : c.surface }} />
        <View style={{ flex: 1 }}><Tx w={on ? 'bold' : 'medium'} size={17}>{o[1]}</Tx>{o[2] ? <Tx size={14} color={c.inkMuted}>{o[2]}</Tx> : null}</View></Press>; })}</View>
    </View>
  );
}
export function Stepper({ label, value, onChange, min, max, step = 1, text }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step?: number; text: string }) {
  const { c } = useTheme(), { t } = useT(), go = (d: number): void => { const n = Math.min(max, Math.max(min, value + d)); if (n !== value) { buzz('tick'); onChange(n); } };
  const side = (d: number, icon: IconName, name: string) => <Press onPress={() => go(d)} accessibilityLabel={`${label}: ${name}`} disabled={d < 0 ? value <= min : value >= max} style={{ width: 58, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 2.5, borderColor: c.ink, backgroundColor: c.surface, opacity: (d < 0 ? value <= min : value >= max) ? 0.4 : 1 }}><Icon name={icon} /></Press>;
  return <View style={{ gap: 6 }}><Tx w="semi">{label}</Tx><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>{side(-step, 'minus', t('أقل', 'less'))}<View accessible accessibilityLiveRegion="polite" style={{ flex: 1, alignItems: 'center' }}><Hx w="bold" size={26} accessibilityRole="text">{text}</Hx></View>{side(step, 'add', t('أكتر', 'more'))}</View></View>;
}

export function Loading({ label }: { label?: string }) { const { t } = useT(); return <View accessible accessibilityLabel={label ?? t('بيحمّل', 'Loading')} style={{ alignItems: 'center', paddingVertical: 56 }}><Riding width={150} /></View>; }
export function Empty({ title, children, who, action }: { title: string; children?: string; who?: ArtName; action?: ReactNode }) {
  const { c } = useTheme();
  return <View style={{ alignItems: 'center', gap: 8, paddingVertical: 12 }}>{who ? <View style={{ alignItems: 'center', alignSelf: 'stretch' }}><Art name={who} height={who === 'microbus' ? 88 : 150} /><View style={{ height: 9, borderRadius: 5, backgroundColor: c.ink, alignSelf: 'stretch', marginTop: -3 }} /></View> : null}<Hx w="bold" size={21} center style={{ marginTop: 8 }}>{title}</Hx>{children ? <Tx center color={c.inkMuted}>{children}</Tx> : null}{action}</View>;
}
export function Failed({ error, retry }: { error: unknown; retry?: () => void }) {
  const { l, t } = useT(), offline = error instanceof ApiError && error.status === 0;
  return <Empty title={errorText(error, l)} who={offline ? 'sitC' : 'sitB'} action={retry ? <Button tone="line" onPress={retry} style={{ marginTop: 8, alignSelf: 'stretch' }}>{t('جرّب تاني', 'Try again')}</Button> : undefined}>{offline ? t('الحاجات اللي فتحتها قبل كده لسه موجودة، وخطواتك بتتحفظ على الموبايل.', 'What you opened before is still here, and your steps are kept on the phone.') : undefined!}</Empty>;
}
export const hair = StyleSheet.hairlineWidth;
/** A long amount gets smaller letters, so it is never cut on a small phone. */
export const plateSize = (text: string, most: number): number => Math.min(most, Math.floor(490 / text.length));
