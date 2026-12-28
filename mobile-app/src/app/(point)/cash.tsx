import { usePoint } from '@/features/point';
import { money } from '@/lib/format';
import { useT } from '@/lib/t';
import { Failed, Loading, Plate, plateSize, Section } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

export default function PointCash() {
  const { l, t } = useT(), { c } = useTheme(), h = usePoint(), d = h.data, ink = '#2b0f25';
  return (
    <Screen root line="aubergine" title={t('الكاش والأرباح', 'Cash and earnings')}>
      {!d ? (h.error ? <Failed error={h.error} retry={() => void h.refetch()} /> : <Loading />) : <>
        <Plate color={c.mango} ink={ink}><Tx w="semi" color={ink} center>{t('أرباحك', 'Your earnings')}</Tx><Hx size={plateSize(money(d.earned, l), 50)} center color={ink} accessibilityRole="text" adjustsFontSizeToFit numberOfLines={1}>{money(d.earned, l)}</Hx></Plate>
        <Section title={t('كاش عندك لازم يتورّد', 'Cash to deposit')}><Hx size={42} accessibilityRole="text">{money(d.cashHeld, l)}</Hx><Tx>{t('الكاش ده بتاع الشركات. سلّمه لفريق الحسابات، وهيتشال من هنا أول ما يأكدوا إنه وصل.', 'This cash belongs to the companies. Hand it to our finance team; it leaves this page when they confirm they have it.')}</Tx></Section></>}
    </Screen>
  );
}
