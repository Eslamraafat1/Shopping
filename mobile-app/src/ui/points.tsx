import { useState } from 'react';
import { View } from 'react-native';
import { useNetwork } from '@/lib/query';
import { clock } from '@/lib/format';
import { useT } from '@/lib/t';
import { Field, HIT, Pick, Press } from './kit';
import { Icon } from './icon';
import { Sheet } from './sheet';
import { Tx } from './text';
import { useTheme } from './theme';

/** A station or shop, found by name or picked from the list. */
export function PointField({ label, value, onChange, error, exclude, hint, onlyMeeting = false }: { label: string; value: string; onChange: (id: string) => void; error?: string | undefined; exclude?: string; hint?: string; onlyMeeting?: boolean }) {
  const { c } = useTheme(), { l, t } = useT(), { points, areas, name } = useNetwork(), [open, setOpen] = useState(false), [find, setFind] = useState('');
  const area = (id: string): string => { const a = areas.find((x) => x.id === id); return a ? (l === 'ar' ? a.nameAr : a.nameEn) : ''; };
  const list = points.filter((p) => p.id !== exclude && (!onlyMeeting || p.kind === 'meeting') && `${p.nameAr} ${p.nameEn} ${area(p.areaId)}`.toLowerCase().includes(find.trim().toLowerCase()));
  return (
    <View style={{ gap: 6 }}>
      <Tx w="semi">{label}</Tx>
      <Press onPress={() => setOpen(true)} accessibilityLabel={`${label}: ${value ? name(value) : t('اختار', 'Choose')}`} style={{ minHeight: HIT, borderRadius: 8, borderWidth: 2.5, borderColor: error ? c.bad : c.ink, backgroundColor: c.surface, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 8 }}><Icon name="pin" dot={value ? c.mango : c.inkMuted} /><Tx w={value ? 'bold' : 'regular'} color={value ? c.ink : c.inkMuted} style={{ flex: 1 }}>{value ? name(value) : t('اختار نقطة', 'Choose a point')}</Tx></Press>
      {error ? <Tx w="semi" size={14} color={c.bad}>{error}</Tx> : hint ? <Tx size={14} color={c.inkMuted}>{hint}</Tx> : null}
      <Sheet open={open} onClose={() => setOpen(false)} title={label}>
        <Field label={t('دوّر بالاسم', 'Search by name')} value={find} onChangeText={setFind} autoCorrect={false} />
        {list.length ? <Pick hideLabel label={label} value={value || null} onChange={(id) => { onChange(id); setOpen(false); setFind(''); }} options={list.map((p) => [p.id, l === 'ar' ? p.nameAr : p.nameEn, `${p.kind === 'meeting' ? t('نقطة لقاء', 'Meeting point') : t('محل شريك', 'Partner shop')} · ${clock(p.opensMin, l)} – ${clock(p.closesMin, l)}`] as const)} /> : <Tx color={c.inkMuted}>{t('مالقيناش نقطة بالاسم ده.', 'No point with that name.')}</Tx>}
      </Sheet>
    </View>
  );
}
