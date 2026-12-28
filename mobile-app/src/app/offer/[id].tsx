import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import type { Offer } from '@/api/types';
import { api } from '@/lib/api';
import { money, num, time, when } from '@/lib/format';
import { categoryLabel, sizeLabel, sizeShort } from '@/lib/labels';
import { openLegal } from '@/lib/legal';
import { useAction, useApi } from '@/lib/query';
import { describeReason } from '@/lib/reasons';
import { useT } from '@/lib/t';
import { Icon } from '@/ui/icon';
import { Button, Empty, Facts, Failed, Loading, Note, Row, Rows } from '@/ui/kit';
import { BlockSheet } from '@/features/block-sheet';
import { Punch } from '@/ui/punch';
import { Screen } from '@/ui/screen';
import { Hx, Tx } from '@/ui/text';
import { Ticket } from '@/ui/ticket';
import { useTheme } from '@/ui/theme';

/** A paper ticket: everything you must know before agreeing is printed on it. */
export default function OfferTicket() {
  const { id } = useLocalSearchParams<{ id: string }>(), { l, t } = useT(), { c } = useTheme(), router = useRouter(), q = useApi<{ items: Offer[] }>('/offers', 30_000), o = q.data?.items.find((x) => x.id === id), ink = '#2b0f25', [stop, setStop] = useState(false);
  const take = useAction((x: Offer) => api('POST', `/offers/${x.id}/accept`).then(() => x), t('الطرد بقى على سكتك', 'It is on your way now'), (x) => router.replace(`/carry/${x.shipmentId}`));
  const skip = useAction(() => api('POST', `/offers/${id}/refuse`), t('ولا يهمك', 'No problem'), () => router.back());
  if (!o) return <Screen title={t('التذكرة', 'The ticket')}>{q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : !q.data || take.isPending || take.isSuccess ? <Loading /> : <Empty who="walkG" title={t('العرض ده قفل', 'This offer has closed')} action={<Button style={{ alignSelf: 'stretch', marginTop: 8 }} onPress={() => router.replace('/today')}>{t('ارجع للنهارده', 'Back to today')}</Button>}>{t('حد سبقك، أو وقته خلص. مش عليك حاجة.', 'Someone took it, or its time ran out. Nothing counts against you.')}</Empty>}</Screen>;
  return (
    <Screen title={t('طرد على سكتك', 'A parcel on your way')} reload={false} action={<Button tone="quiet" busy={skip.isPending} disabled={take.isPending} onPress={() => skip.mutate()}>{t('مش دلوقتي', 'Not this one')}</Button>}>
      <Ticket stub={<View style={{ gap: 14 }}>
        <View style={{ gap: 7 }}>{o.reasons.map((r) => <View key={r.code} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Icon name="check" size={20} color={ink} /><Tx color={ink} w="medium" style={{ flex: 1 }}>{describeReason(r, l)}</Tx></View>)}</View>
        <Punch label={t('آخده بالمرّة', 'Take it along')} busy={take.isPending} onDone={() => take.mutate(o)} />
        <Tx size={14} color={ink} center>{t('اضغط مطوّل عشان تختم التذكرة', 'Press and hold to punch the ticket')}</Tx></View>}>
        <View style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}><View style={{ flex: 1 }}><Hx size={27} color={ink}>{categoryLabel(o.category, l)}</Hx><Tx color={ink} size={17}>{o.description}</Tx><Tx color={ink} size={15}>{t('من ', 'From ')}<Tx color={ink} size={15} w="bold">{o.company}</Tx></Tx></View><View style={{ alignItems: 'flex-end' }}><Hx size={40} color={ink} accessibilityRole="text">{money(o.payout, l)}</Hx><Tx size={14} color={ink}>{t('أجرك', 'You are paid')}</Tx></View></View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}><Hx w="bold" size={21} color={ink} accessibilityRole="text">{time(o.pickupAt, l)}</Hx><View style={{ flex: 1, height: 8, backgroundColor: ink, marginHorizontal: 10, borderRadius: 4 }} /><Hx w="bold" size={21} color={ink} accessibilityRole="text">{time(o.dropoffAt, l)}</Hx></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: -12 }}><Tx size={14} color={ink} style={{ flex: 1 }}>{t('تستلم من ', 'Pick up at ')}<Tx size={14} w="bold" color={ink}>{o.from[l]}</Tx></Tx><Tx w="bold" color={ink}>{t(`بيزوّدك ${num(o.addedMinutes, l)} دقيقة`, `Adds ${num(o.addedMinutes, l)} min`)}</Tx><Tx size={14} color={ink} style={{ flex: 1, textAlign: 'right' }}>{t('تسلّم في ', 'Drop off at ')}<Tx size={14} w="bold" color={ink}>{o.to[l]}</Tx></Tx></View>
          <Facts color={ink} muted={ink} items={[[t('الحجم', 'Size'), sizeShort(o.size, l)], [t('الوزن', 'Weight'), t(`${num(o.weightG / 1000, l, 1)} كيلو`, `${num(o.weightG / 1000, l, 1)} kg`)], [t('قيمته', 'Value'), money(o.declaredValue, l, o.currency)], [t('كاش تحصّله', 'Cash to collect'), o.cod ? money(o.cod, l, o.currency) : t('مفيش', 'None')]]} />
        </View>
      </Ticket>
      {o.atAddress ? <Note><Tx w="semi">{t('هتاخده من عنوان الشركة في نفس المنطقة، مش من النقطة. العنوان بيظهرلك لما يتختم.', 'You collect it from the company’s address in that area, not from the point. The address appears once it is sealed.')}</Tx></Note> : null}
      <View style={{ gap: 8 }}><Tx>{sizeLabel(o.size, l)}. {t('الراسل بيصوّره ويختمه قبل ما تستلمه، وماينفعش تفتحه.', 'The sender photographs and seals it before you take it, and you never open it.')}</Tx><Tx w="semi">{t('الرفض مابيأثرش عليك في أي حاجة.', 'Saying no never counts against you.')}</Tx><Tx size={14} color={c.inkMuted}>{t(`العرض مفتوح لحد ${when(o.expiresAt, l)}.`, `Open until ${when(o.expiresAt, l)}.`)}</Tx><Tx w="bold" accessibilityRole="link" onPress={() => openLegal('prohibited', l)} style={{ textDecorationLine: 'underline', paddingVertical: 8 }}>{t('إيه الممنوع على الشبكة؟', 'What is not allowed on the network?')}</Tx></View>
      <Rows>{[<Row key="b" icon="block" title={t('ماتعرضوش عليا طرود الشركة دي', 'Stop offers from this company')} onPress={() => setStop(true)} />]}</Rows>
      <BlockSheet open={stop} close={() => setStop(false)} company={{ id: o.companyId, name: o.company }} note={t('عروضها هتختفي من عندك دلوقتي. الشركة مش هتعرف، وتقدر ترجع في كلامك من الإعدادات.', 'Its offers disappear now. The company is not told, and you can undo this in Settings.')} onDone={() => router.back()} />
    </Screen>
  );
}
