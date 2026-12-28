import { useState } from 'react';
import { View } from 'react-native';
import { useCommuter } from '@/features/commuter';
import { PayoutSheet, Statement } from '@/features/money';
import { money } from '@/lib/format';
import { useT } from '@/lib/t';
import { Button, Failed, Loading, Plate, plateSize, Section } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

export default function Money() {
  const { l, t } = useT(), { c } = useTheme(), h = useCommuter(), [open, setOpen] = useState(false), d = h.data, limit = d?.trust.level.maxCashHeld ?? 0, share = d && limit ? Math.min(1, d.cashHeld / limit) : 0;
  return (
    <Screen root title={t('فلوسي', 'My money')} action={d && d.earned > 0 ? <Button icon="wallet" onPress={() => setOpen(true)}>{t('حوّلّي', 'Send it to me')}</Button> : undefined}>
      {!d ? (h.error ? <Failed error={h.error} retry={() => void h.refetch()} /> : <Loading />) : <>
        <Plate color={c.mango} ink="#2b0f25"><Tx w="semi" color="#2b0f25" center>{t('كسبته وجاهز', 'Earned and ready')}</Tx><Hx size={plateSize(money(d.earned, l), 54)} color="#2b0f25" center accessibilityRole="text" adjustsFontSizeToFit numberOfLines={1}>{money(d.earned, l)}</Hx>{d.earned > 0 && d.earned < 1000 ? <Tx size={14} color="#2b0f25" center>{t('رصيدك أقل من ١٠ جنيه، فبيتحوّل كله مرة واحدة.', 'You have less than EGP 10, so it goes out in one go.')}</Tx> : null}</Plate>
        <Section title={t('كاش معاك مش بتاعك', 'Cash you hold for others')}>
          <View style={{ gap: 10 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><Hx size={36} accessibilityRole="text">{money(d.cashHeld, l)}</Hx><Tx color={c.inkMuted}>{t(`حدّك ${money(limit, l)}`, `Your limit is ${money(limit, l)}`)}</Tx></View>
            <View style={{ height: 22, justifyContent: 'center' }}><View style={{ height: 9, borderRadius: 5, backgroundColor: c.grout }} /><View style={{ position: 'absolute', start: 0, width: `${share * 100}%`, height: 9, borderRadius: 5, backgroundColor: share > 0.8 ? c.bad : c.ink }} /><View style={{ position: 'absolute', start: `${share * 92}%`, width: 22, height: 22, borderRadius: 11, borderWidth: 5, borderColor: '#2b0f25', backgroundColor: '#ffa91f' }} /></View>
            <Tx>{d.cashHeld ? t('سلّمه لفريق الحسابات عندنا، وهيتشال من هنا أول ما يأكدوا إنه وصل.', 'Hand it to our finance team. It leaves this balance when they confirm they have it.') : t('مفيش كاش عليك دلوقتي.', 'You owe no cash right now.')}</Tx></View>
        </Section>
        <Section title={t('كشف الحساب', 'Statement')}><Statement items={d.statement} empty={t('أول طرد هيظهر هنا', 'Your first parcel will show here')} /></Section>
        <PayoutSheet open={open} close={() => setOpen(false)} path="/me/commuter/payouts" max={d.earned} note={t('الحسابات بتراجع الطلب وبتحوّله على طريقة الدفع اللي اتفقت عليها.', 'Finance reviews the request and sends it by the payment method you agreed with them.')} />
      </>}
    </Screen>
  );
}
