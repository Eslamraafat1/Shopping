import { useState } from 'react';
import { View } from 'react-native';
import { digits } from '@/lib/rtl';
import { useT } from '@/lib/t';
import { Field } from '@/ui/kit';
import { Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

/** Three small boxes are quicker for a year long ago than any calendar. Gives "" until the date is real. */
export function BirthDate({ onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = useT(), { c } = useTheme(), [p, set] = useState({ d: '', m: '', y: '' });
  const put = (x: Partial<typeof p>): void => {
    const n = { ...p, ...x }; set(n);
    const d = Number(n.d), m = Number(n.m), y = Number(n.y), real = new Date(Date.UTC(y, m - 1, d));
    onChange(n.y.length === 4 && y > 1900 && real.getUTCMonth() === m - 1 && real.getUTCDate() === d && real.getTime() < Date.now() ? real.toISOString().slice(0, 10) : '');
  };
  const box = (k: 'd' | 'm' | 'y', label: string, n: number, grow: number) => <View style={{ flex: grow }}><Field label={label} code keyboardType="number-pad" maxLength={n} value={p[k]} onChangeText={(v) => put({ [k]: digits(v, n) })} style={{ textAlign: 'center', fontSize: 22 }} /></View>;
  return <View style={{ gap: 6 }}><Tx w="semi">{t('تاريخ ميلادك', 'Date of birth')}</Tx><View style={{ flexDirection: 'row', gap: 10 }}>{box('d', t('يوم', 'Day'), 2, 1)}{box('m', t('شهر', 'Month'), 2, 1)}{box('y', t('سنة', 'Year'), 4, 1.5)}</View><Tx size={14} color={c.inkMuted}>{t('لازم تكون ١٨ سنة أو أكتر.', 'You must be 18 or over.')}</Tx></View>;
}
