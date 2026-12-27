import { useState } from 'react';
import { View } from 'react-native';
import type { Entry } from '@/api/types';
import { api } from '@/lib/api';
import { money, when } from '@/lib/format';
import { ledgerLabel } from '@/lib/labels';
import { useAction } from '@/lib/query';
import { toMinor } from '@/lib/rtl';
import { useT } from '@/lib/t';
import { newId } from '@/offline/runtime';
import { Button, Empty, Field } from '@/ui/kit';
import { Sheet } from '@/ui/sheet';
import { Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

/** One idempotency key for each request, so a second press never asks twice. */
export function PayoutSheet({ open, close, path, max, note }: { open: boolean; close: () => void; path: string; max: number; note: string }) {
  const { l, t } = useT(), [sum, setSum] = useState(''), [key, setKey] = useState(newId), amount = toMinor(sum), least = Math.min(1000, max), bad = amount !== null && (amount < least || amount > max);
  const ask = useAction(() => api('POST', path, { amount }, key), t('طلبك وصل. الحسابات هتحوّله.', 'Request received. Finance will send it.'), () => { setSum(''); setKey(newId()); close(); });
  return <Sheet open={open} onClose={close} title={t('اطلب تحويل', 'Request a payout')}><Tx>{note}</Tx><Field big keyboardType="decimal-pad" label={t('المبلغ بالجنيه', 'Amount in EGP')} hint={max <= 1000 ? t('رصيدك صغير، فبيتحوّل كله مرة واحدة.', 'Your balance is small, so it goes out in one go.') : t(`من ١٠ لحد ${money(max, l)}`, `From EGP 10 to ${money(max, l)}`)} error={bad ? max <= 1000 ? t(`اكتب ${money(max, l)}`, `Enter ${money(max, l)}`) : t('المبلغ لازم يبقى بين ١٠ جنيه ورصيدك.', 'The amount must be between EGP 10 and your balance.') : undefined} value={sum} onChangeText={setSum} /><Button small tone="quiet" onPress={() => setSum(String(max / 100))}>{t('كله', 'All of it')}</Button><Button busy={ask.isPending} disabled={amount === null || bad} onPress={() => ask.mutate()}>{t('ابعت الطلب', 'Send the request')}</Button></Sheet>;
}
export function Statement({ items, empty }: { items: readonly Entry[]; empty: string }) {
  const { l } = useT(), { c } = useTheme();
  if (items.length === 0) return <Empty title={empty} />;
  return <View>{items.map((e, i) => <View key={e.id} accessible style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 14, paddingVertical: 12, borderTopWidth: i ? 2 : 0, borderColor: c.grout }}><View style={{ flexShrink: 1 }}><Tx w="semi">{ledgerLabel(e.kind, l)}</Tx><Tx size={14} color={c.inkMuted}>{when(e.createdAt, l)}</Tx></View><Tx w="bold" size={18} color={e.amount > 0 ? c.ok : c.ink}>{money(e.amount, l)}</Tx></View>)}</View>;
}
