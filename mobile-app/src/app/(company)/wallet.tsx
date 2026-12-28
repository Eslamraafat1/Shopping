import { useState } from 'react';
import { View } from 'react-native';
import type { Wallet } from '@/api/types';
import { useCompany } from '@/features/company';
import { PayoutSheet, Statement } from '@/features/money';
import { money, when } from '@/lib/format';
import { statusLabel } from '@/lib/labels';
import { useApi } from '@/lib/query';
import { useT } from '@/lib/t';
import { Button, Failed, Loading, Plate, plateSize, Row, Rows, Section, Tag } from '@/ui/kit';
import { Rail, Stop } from '@/ui/rail';
import { Screen } from '@/ui/screen';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

export default function WalletScreen() {
  const { l, t } = useT(), { c: k } = useTheme(), c = useCompany(), q = useApi<Wallet>(c ? `/companies/${c.id}/wallet` : null), [open, setOpen] = useState(false), d = q.data, owner = c?.role !== 'staff', ink = '#2b0f25';
  return (
    <Screen root line={c?.line ?? 'sky'} title={t('المحفظة', 'Wallet')} action={d && owner && d.available > 0 ? <Button icon="wallet" onPress={() => setOpen(true)}>{t('حوّلوهالي', 'Pay it out')}</Button> : undefined}>
      {!d || !c ? (q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : <Loading />) : <>
        <Plate color={k[c.line]} ink={ink}><Tx w="semi" color={ink} center>{t('جاهزة للتحويل دلوقتي', 'Ready to pay out')}</Tx><Hx size={plateSize(money(d.available, l), 50)} color={ink} center accessibilityRole="text" adjustsFontSizeToFit numberOfLines={1}>{money(d.available, l)}</Hx>{owner && (d.available >= 1000 || d.available <= 0) ? null : <Tx size={14} color={ink} center>{owner ? t('رصيدك أقل من ١٠ جنيه، فبيتحوّل كله مرة واحدة.', 'You have less than EGP 10, so it goes out in one go.') : t('صاحب الشركة بس اللي يقدر يطلب تحويل.', 'Only the owner can request a payout.')}</Tx>}</Plate>
        <Section title={t('الكاش فين دلوقتي؟', 'Where the cash is now')}><Rail><Stop first state="now" color={k[c.line]}><Tx color={k.inkMuted}>{t('لسه مع اللي شايلين', 'Still with carriers')}</Tx><Hx w="bold" size={28}>{money(d.withCarriers, l)}</Hx></Stop>{d.reserved ? <Stop state="past" color={k[c.line]}><Tx color={k.inkMuted}>{t('محجوز لشحن طرود مؤكدة', 'Held for shipping on confirmed parcels')}</Tx><Hx w="bold" size={28}>{money(d.reserved, l)}</Hx></Stop> : null}<Stop last state="past" color={k[c.line]}><Tx color={k.inkMuted}>{t('رصيدك كله', 'Your whole balance')}</Tx><Hx w="bold" size={28}>{money(d.owed, l)}</Hx></Stop></Rail></Section>
        {d.payouts.length ? <Section title={t('التحويلات', 'Payouts')}><Rows>{d.payouts.map((p) => <Row key={p.id} title={money(p.amount, l)} note={when(p.paidAt ?? p.createdAt, l)} end={<Tag tone={p.status === 'paid' ? 'ok' : p.status === 'failed' ? 'bad' : 'warn'}>{statusLabel(p.status, l)}</Tag>} />)}</Rows></Section> : null}
        <Section title={t('كشف الحساب', 'Statement')}><Statement items={d.entries} empty={t('أول شحنة تتحاسب هتظهر هنا', 'Your first settled parcel will show here')} /></Section>
        <View><PayoutSheet open={open} close={() => setOpen(false)} path={`/companies/${c.id}/payouts`} max={d.available} note={t('الحسابات بتراجع الطلب وبتحوّله على حساب الشركة.', 'Finance reviews the request and sends it to the company account.')} /></View></>}
    </Screen>
  );
}
