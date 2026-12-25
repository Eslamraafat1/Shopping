import { useRouter } from 'expo-router';
import { View } from 'react-native';
import type { Offer, Trip } from '@/api/types';
import { needOf, nextRide, useCarrying, useCommuter } from '@/features/commuter';
import { money, num, time, when } from '@/lib/format';
import { categoryLabel, sizeShort } from '@/lib/labels';
import { useApi, useNetwork } from '@/lib/query';
import { useNow } from '@/lib/now';
import { useT } from '@/lib/t';
import type { LocalCarry } from '@/offline/overlay';
import { Icon } from '@/ui/icon';
import { Button, Empty, Failed, Loading, Note, Panel, Press, Section } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { StateLine } from '@/ui/state-line';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';
import { Ticket } from '@/ui/ticket';

export default function Today() {
  const { l, t } = useT(), router = useRouter(), h = useCommuter(60_000), o = useApi<{ items: Offer[] }>('/offers', 45_000), trips = useApi<{ items: Trip[] }>('/trips'), { short } = useNetwork(), mine = useCarrying(h.data).filter((c) => !c.finished);
  const now = useNow(), d = h.data, next = trips.data ? nextRide(trips.data.items) : null, paused = d?.preferences?.paused ?? false, busy = d?.preferences?.onDemandUntil && Date.parse(d.preferences.onDemandUntil) > now;
  return (
    <Screen root who="strapA" title={d ? t(`يا ${d.firstName}، رايح فين؟`, `Where to, ${d.firstName}?`) : t('رايح فين؟', 'Where to?')} lead={next ? t(`مشوارك الجاي ${when(next.at, l)}`, `Your next trip is ${when(next.at, l)}`) : undefined}>
      {!d ? (h.error ? <Failed error={h.error} retry={() => void h.refetch()} /> : <Loading />) : <>
        {d.status !== 'verified' ? (d.documents.length === 0 ? <Panel><Hx w="bold" size={21}>{t('فاضل خطوة واحدة', 'One step left')}</Hx><Tx>{t('صوّر بطاقتك وصورتك عشان تبدأ تستقبل طرود.', 'Photograph your ID and yourself to start receiving parcels.')}</Tx><Button icon="camera" onPress={() => router.push('/verify')}>{t('وثّق حسابي', 'Verify me')}</Button></Panel>
          : <Note icon="clock">{d.status === 'rejected' ? t('محتاجين صورة أوضح. افتح «التوثيق».', 'We need a clearer photo. Open Verification.') : d.status === 'suspended' ? t('حسابك موقوف دلوقتي. كلّم الدعم.', 'Your account is suspended. Write to support.') : t('بنراجع بياناتك. هنبعتلك أول ما نخلص.', 'We are checking your documents and will tell you when it is done.')}</Note>) : null}
        {paused ? <Panel><Tx w="semi">{t('كل حاجة واقفة، ومش هيوصلك عروض.', 'Everything is paused and no offers will come.')}</Tx><Button small tone="line" icon="play" onPress={() => router.push('/safety')}>{t('ارجع اشتغل', 'Resume')}</Button></Panel> : null}
        {mine.length ? <Section title={t('معاك دلوقتي', 'With you now')}>{mine.map((c) => <CarryCard key={c.legId} c={c} />)}</Section> : null}
        <Section title={t('على سكتك', 'On your way')}>
          {!o.data ? (o.error ? <Failed error={o.error} retry={() => void o.refetch()} /> : <Loading />) : o.data.items.length ? o.data.items.map((x) => <OfferStub key={x.id} o={x} />)
            : trips.data?.items.length === 0 ? <Empty who="walkD" title={t('ارسم مشوارك الأول', 'Draw your trip first')} action={<Button icon="line" style={{ alignSelf: 'stretch', marginTop: 8 }} onPress={() => router.push('/trip/new')}>{t('ارسم مشواري', 'Draw my trip')}</Button>}>{t('بنعرض عليك الطرود اللي على سكتك بس.', 'We only show parcels that fit your way.')}</Empty>
              : <Empty who={mine.length ? 'walkF' : 'sitC'} title={t('مفيش طرود على مشوارك دلوقتي', 'Nothing on your trip right now')}>{t('كمّل يومك عادي. هنقولك لما يظهر حاجة.', 'Carry on with your day. We will tell you when something appears.')}</Empty>}
        </Section>
        {next ? <Press onPress={() => router.push('/trips')} accessibilityLabel={t(`مشوارك الجاي من ${short(next.trip.fromPointId)} إلى ${short(next.trip.toPointId)} ${when(next.at, l)}`, `Next trip from ${short(next.trip.fromPointId)} to ${short(next.trip.toPointId)}, ${when(next.at, l)}`)}><RouteStrip from={short(next.trip.fromPointId)} to={short(next.trip.toPointId)} time={time(next.at, l)} /></Press> : null}
        {d.status === 'verified' && !paused ? <Button tone="line" icon="light" onPress={() => router.push('/work')}>{busy ? t(`متاح لحد ${time(d.preferences!.onDemandUntil!, l)}`, `Available until ${time(d.preferences!.onDemandUntil!, l)}`) : t('فاضي دلوقتي؟', 'Free right now?')}</Button> : null}
      </>}
    </Screen>
  );
}
function RouteStrip({ from, to, time: at }: { from: string; to: string; time: string }) {
  const { c } = useTheme();
  return <View style={{ gap: 4 }}><View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 6, borderColor: c.ink, backgroundColor: c.surface }} /><View style={{ flex: 1, height: 9, backgroundColor: c.mango }} /><Hx w="bold" size={20} accessibilityRole="text" style={{ paddingHorizontal: 12 }}>{at}</Hx><View style={{ flex: 1, height: 9, backgroundColor: c.mango }} /><View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 6, borderColor: c.ink, backgroundColor: c.surface }} /></View><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Tx w="bold">{from}</Tx><Tx w="bold">{to}</Tx></View></View>;
}
function CarryCard({ c: x }: { c: LocalCarry }) {
  const { l, t } = useT(), { c } = useTheme(), { name } = useNetwork(), router = useRouter(), need = needOf(x);
  const line = { wait_early: t('لسه جاي للمحل مع حد تاني', 'Someone else is still bringing it to the shop'), wait_seal: t('الراسل بيجهّزه ويختمه', 'The sender is preparing and sealing it'), pick_up: t(`استلمه من ${name(x.fromPointId)}`, `Pick it up at ${name(x.fromPointId)}`), give_shop: t(`سلّمه في ${name(x.toPointId)}`, `Hand it over at ${name(x.toPointId)}`), give_buyer: t(`سلّمه لـ ${x.recipientFirstName} في ${name(x.toPointId)}`, `Hand it to ${x.recipientFirstName} at ${name(x.toPointId)}`), give_back: t('رجّعه للراسل', 'Take it back to the sender'), wait_company: t('خليه معاك. الشركة بتقرر.', 'Keep it. The company is deciding.'), wait_time: t('اتحدد ميعاد تاني', 'A new time is set'), held: t('فيه بلاغ. ماتسلّموش لحد ما نكلّمك.', 'There is a report. Do not hand it over until we contact you.'), done: '' }[need];
  const at = x.status === 'carrying' ? x.dropoffAt : x.pickupAt, act = ['pick_up', 'give_shop', 'give_buyer', 'give_back'].includes(need);
  return (
    <Press onPress={() => router.push(`/carry/${x.shipmentId}`)} accessibilityLabel={`${x.description}. ${line}`} style={{ backgroundColor: c.surface, borderRadius: 10, borderWidth: 3, borderColor: c.ink, overflow: 'hidden' }}>
      <View style={{ padding: 18, gap: 12 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><Tx w="bold" size={17} style={{ flex: 1 }}>{x.description}</Tx><Hx w="bold" size={21} accessibilityRole="text">{money(x.payout, l)}</Hx></View><StateLine state={x.state} /><View><Hx w="bold" size={21} accessibilityRole="text">{line}</Hx>{at && act ? <Tx color={c.inkMuted}>{when(at, l)}</Tx> : null}</View>{x.unsent ? <Tx w="semi" size={14} color={c.warn}>{t('آخر خطوة لسه على موبايلك', 'The last step is still on your phone')}</Tx> : null}</View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: act ? c.mango : c.grout, paddingHorizontal: 18, minHeight: 54 }}><Hx w="bold" size={18} color={act ? '#2b0f25' : c.ink} accessibilityRole="text">{act ? t('يلا', 'Go') : t('التفاصيل', 'Details')}</Hx><Icon name="arrow" color={act ? '#2b0f25' : c.ink} /></View>
    </Press>
  );
}
/** Enough to decide whether to look closer. The whole ticket is one tap away. */
function OfferStub({ o }: { o: Offer }) {
  const { l, t } = useT(), router = useRouter(), ink = '#2b0f25';
  return (
    <Press onPress={() => router.push(`/offer/${o.id}`)} accessibilityLabel={t(`${categoryLabel(o.category, l)}، ${money(o.payout, l)}، هيزوّدك ${num(o.addedMinutes, l)} دقيقة`, `${categoryLabel(o.category, l)}, ${money(o.payout, l)}, adds ${num(o.addedMinutes, l)} minutes`)}>
      <Ticket stub={<View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Tx w="bold" color={ink}>{t(`+${num(o.addedMinutes, l)} دقيقة`, `+${num(o.addedMinutes, l)} min`)} · {time(o.pickupAt, l)}</Tx><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Hx w="bold" size={18} color={ink} accessibilityRole="text">{t('افتح التذكرة', 'Open ticket')}</Hx><Icon name="arrow" size={20} color={ink} /></View></View>}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 14 }}><View style={{ flex: 1 }}><Hx w="bold" size={22} color={ink} accessibilityRole="text">{categoryLabel(o.category, l)}</Hx><Tx color={ink}>{o.description}، {sizeShort(o.size, l)}</Tx></View><Hx size={34} color={ink} accessibilityRole="text">{money(o.payout, l)}</Hx></View>
      </Ticket>
    </Press>
  );
}
