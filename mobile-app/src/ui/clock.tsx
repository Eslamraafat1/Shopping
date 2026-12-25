import { useState } from 'react';
import { View } from 'react-native';
import type { Locale } from '@/config/brand';
import { buzz } from '@/lib/haptics';
import { clockText } from '@/lib/rtl';
import { useT } from '@/lib/t';
import { time } from '@/lib/format';
import { Button, HIT, Press, Stations } from './kit';
import { Sheet } from './sheet';
import { Hx, Tx } from './text';
import { useTheme } from './theme';
import { Icon } from './icon';

/** Sunday first, as the API counts them. */
export const shortDays = (l: Locale): string[] => (l === 'ar' ? ['أحد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
/** "08:05" as people say it: ٨:٠٥ ص. */
export const spoken = (hhmm: string, l: 'ar' | 'en'): string => time(new Date(`2026-01-05T${hhmm}:00+02:00`), l);
/** A time, chosen in three taps: the half of the day, the hour, the minutes. */
export function TimeField({ label, value, onChange, empty, step = 5 }: { label: string; value: string | null; onChange: (v: string | null) => void; empty?: string; step?: 5 | 15 }) {
  const { c } = useTheme(), { l, t } = useT(), [open, setOpen] = useState(false), at = value ?? '16:00', h = Number(at.slice(0, 2)), m = Number(at.slice(3)), late = h >= 12;
  const put = (hour: number, minute: number): void => { buzz('tick'); onChange(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`); };
  const grid = (items: number[], on: number, text: (n: number) => string, pick: (n: number) => void, name: string) => (
    <View accessibilityRole="radiogroup" accessibilityLabel={name} style={{ gap: 6 }}><Tx w="semi">{name}</Tx><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{items.map((n) => <Press key={n} onPress={() => pick(n)} accessibilityRole="radio" accessibilityState={{ checked: n === on }} style={{ width: items.length > 4 ? '14.6%' : '22.5%', flexGrow: 1, minHeight: 50, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: n === on ? '#2b0f25' : c.grout, backgroundColor: n === on ? c.mango : c.surface }}><Hx w="bold" size={19} color={n === on ? '#2b0f25' : c.ink} accessibilityRole="text">{text(n)}</Hx></Press>)}</View></View>);
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Tx w="semi">{label}</Tx>
      <Press onPress={() => { if (!value) onChange(at); setOpen(true); }} accessibilityLabel={`${label}: ${value ? spoken(value, l) : empty ?? ''}`} style={{ minHeight: HIT, borderRadius: 8, borderWidth: 2.5, borderColor: c.ink, backgroundColor: c.surface, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 }}>
        <Icon name="clock" /><Hx w="bold" size={value ? 20 : 16} accessibilityRole="text" color={value ? c.ink : c.inkMuted} style={{ flexShrink: 1 }}>{value ? spoken(value, l) : empty ?? ''}</Hx></Press>
      <Sheet open={open} onClose={() => setOpen(false)} title={label}>
        <Hx size={52} center>{spoken(at, l)}</Hx>
        <Stations hideLabel label={t('الصبح ولا المسا', 'Morning or evening')} value={late ? 1 : 0} onChange={(v) => put((h % 12) + v * 12, m)} options={[[0, t('الصبح', 'Morning')], [1, t('بعد الضهر', 'Afternoon')]]} />
        {grid([12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], h % 12 || 12, (n) => clockText(String(n), l), (n) => put((n % 12) + (late ? 12 : 0), m), t('الساعة', 'Hour'))}
        {grid(Array.from({ length: 60 / step }, (_, i) => i * step), m, (n) => clockText(String(n).padStart(2, '0'), l), (n) => put(h, n), t('الدقيقة', 'Minutes'))}
        <Button onPress={() => setOpen(false)}>{t('تمام', 'Done')}</Button>
        {empty ? <Button tone="quiet" onPress={() => { onChange(null); setOpen(false); }}>{empty}</Button> : null}
      </Sheet>
    </View>
  );
}
const order = [6, 0, 1, 2, 3, 4, 5];
/** The week as a strip of a weekly ticket: a day you ride has been punched. Weeks start on Saturday here. */
export function DayStrip({ label, value, onChange, times }: { label: string; value: number[]; onChange?: (v: number[]) => void; times?: Record<number, string> }) {
  const { c } = useTheme(), { l } = useT(), ink = '#2b0f25';
  const long = (l === 'ar' ? ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'] : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']), short = l === 'ar' ? ['أحد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return (
    <View accessibilityLabel={label} style={{ flexDirection: 'row', borderRadius: 8, overflow: 'hidden', borderWidth: 2.5, borderColor: c.ink }}>
      {order.map((d, i) => { const on = value.includes(d), cell = <><Tx w={on ? 'bold' : 'medium'} size={13} color={on ? ink : c.inkMuted} maxFontSizeMultiplier={1.2} numberOfLines={1}>{short[d]!}</Tx><View style={{ width: 19, height: 19, borderRadius: 10, backgroundColor: on ? ink : 'transparent', borderWidth: on ? 0 : 3, borderColor: c.grout }} />{times ? <Tx w="bold" size={12} color={on ? ink : 'transparent'} maxFontSizeMultiplier={1.1} numberOfLines={1}>{times[d] ? clockText(times[d]!, l) : '·'}</Tx> : null}</>;
        const style = { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 5, minHeight: 70, paddingVertical: 8, backgroundColor: on ? c.mango : c.surface, borderStartWidth: i > 0 ? 2 : 0, borderColor: c.ink };
        return onChange ? <Press key={d} down={false} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={long[d]!} onPress={() => onChange(on ? value.filter((x) => x !== d) : [...value, d].sort())} style={style}>{cell}</Press> : <View key={d} accessible accessibilityLabel={`${long[d]!} ${times?.[d] ? spoken(times[d]!, l) : ''}`} style={style}>{cell}</View>; })}
    </View>
  );
}
