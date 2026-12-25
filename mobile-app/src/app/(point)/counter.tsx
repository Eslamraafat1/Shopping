import { FindParcel } from '@/features/found';
import { usePoint } from '@/features/point';
import { when } from '@/lib/format';
import { sizeShort } from '@/lib/labels';
import { useT } from '@/lib/t';
import { Empty, Failed, Loading, Section } from '@/ui/kit';
import { Rail, Stop } from '@/ui/rail';
import { Screen } from '@/ui/screen';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

export default function Counter() {
  const { l, t } = useT(), { c } = useTheme(), h = usePoint(30_000), d = h.data;
  return (
    <Screen root who="walkH" line="aubergine" title={t('هات الطرد', 'Bring the parcel')} lead={d ? (l === 'ar' ? d.nameAr : d.nameEn) : undefined}>
      <FindParcel atShop />
      {!d ? (h.error ? <Failed error={h.error} retry={() => void h.refetch()} /> : <Loading />) : <Section title={t('جاي في السكة', 'On the way to you')}>{d.arriving.length === 0 ? <Empty who="microbus" title={t('مفيش حاجة جاية دلوقتي', 'Nothing is coming right now')} /> : <Rail>{d.arriving.map((a, i) => <Stop key={a.id} first={i === 0} last={i === d.arriving.length - 1} state="next"><Hx w="bold" size={19}>{t(`طرد ${sizeShort(a.size, l)}`, `${sizeShort(a.size, l)} parcel`)}</Hx>{a.expectedAt ? <Tx color={c.inkMuted}>{when(a.expectedAt, l)}</Tx> : null}</Stop>)}</Rail>}</Section>}
    </Screen>
  );
}
