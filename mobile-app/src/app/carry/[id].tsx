import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { handoverHref, needOf, useCarrying, useCommuter } from '@/features/commuter';
import { BlockSheet } from '@/features/block-sheet';
import { FailSheet, ReportSheet, startChat, TextSheet } from '@/features/sheets';
import { api } from '@/lib/api';
import { SITE_URL } from '@/lib/env';
import { money, num, when } from '@/lib/format';
import { categoryLabel, explainError, sizeShort } from '@/lib/labels';
import { useAction, useNetwork } from '@/lib/query';
import { shareLink } from '@/lib/share';
import { useT } from '@/lib/t';
import { between, buildNetwork } from '@/map/layout';
import { LineMap } from '@/map/line-map';
import { Button, Empty, Facts, Failed, Loading, Note, Row, Rows, Section } from '@/ui/kit';
import { Rail, Stop, type StopState } from '@/ui/rail';
import { Screen } from '@/ui/screen';
import { Sheet } from '@/ui/sheet';
import { Code, Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

/** One parcel, one line, three stops. The next thing to do is always the button under the thumb. */
export default function CarryScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>(), { l, t } = useT(), { c } = useTheme(), router = useRouter(), h = useCommuter(20_000), x = useCarrying(h.data).find((y) => y.shipmentId === id), net = useNetwork(), { width } = useWindowDimensions(), w = Math.min(width, 680) - 40;
  const [open, setOpen] = useState<'fail' | 'report' | 'message' | 'block' | 'back' | null>(null);
  const share = useAction(() => api<{ token: string }>('POST', `/shipments/${id}/share`), undefined, (r) => void shareLink(`${SITE_URL}/${l}/shared/${r.token}`, t('اللينك اتنسخ', 'Link copied')));
  const call = useAction(() => api('POST', `/shipments/${id}/call`), t('هنتصل بيك ونوصّلك بالمستلم. رقمك ورقمه مابيظهروش.', 'We will call you and connect the buyer. Neither number is shown.'));
  const back = useAction(() => api('POST', `/offers/${x?.offerId}/refuse`), t('تمام، هندوّر على حد تاني. مش عليك حاجة.', 'Done. We will find someone else. It does not count against you.'), () => { setOpen(null); router.replace('/today'); });
  const route = useMemo(() => (x && net.ready ? between(buildNetwork(net.points, net.lines, { width: w, height: 360, padX: 30, padY: 26 }), x.fromPointId, x.toPointId) ?? [] : []), [net.lines, net.points, net.ready, w, x]);
  if (!x || needOf(x) === 'done') return <Screen title={t('الطرد', 'The parcel')}>{!h.data ? (h.error ? <Failed error={h.error} retry={() => void h.refetch()} /> : <Loading />) : <Empty who="walkB" title={x ? t('سلّمته', 'You handed it over') : t('الطرد ده مابقاش معاك', 'You no longer have this parcel')} action={<Button style={{ alignSelf: 'stretch', marginTop: 8 }} onPress={() => router.replace('/today')}>{t('ارجع للنهارده', 'Back to today')}</Button>}>{x?.unsent ? t('الخطوة محفوظة على موبايلك وهتتبعت لوحدها.', 'The step is kept on your phone and goes out by itself.') : t('أجرك بيتضاف في «فلوسي» بعد الحساب.', 'Your pay is added under Money once the parcel is settled.')}</Empty>}</Screen>;
  const need = needOf(x), picked = x.status === 'carrying', main = need === 'pick_up' ? t('أنا عنده، هستلم', 'I am there, pick it up') : need === 'give_shop' ? t('وصلت المحل، هسلّم', 'At the shop, hand it over') : need === 'give_buyer' ? t(`سلّم ${x.recipientFirstName}`, `Hand it to ${x.recipientFirstName}`) : need === 'give_back' ? t('رجّعه للراسل', 'Give it back to the sender') : null;
  // The buyer collects from this shop later, or is already there: both are allowed.
  const shop = need === 'give_buyer' && x.toKind === 'partner_shop';
  const first: StopState = picked ? 'past' : 'now', ride: StopState = picked && need !== 'held' ? 'past' : picked ? 'bad' : 'next', end: StopState = picked && need !== 'held' ? 'now' : 'next';
  return (
    <Screen title={x.description} action={shop ? <><Button icon="shop" onPress={() => router.push(handoverHref(x, 'give_shop'))}>{t('سيبه مع المحل', 'Leave it with the shop')}</Button><Button tone="line" onPress={() => router.push(handoverHref(x, need))}>{t(`سلّم ${x.recipientFirstName} بإيدك`, `Hand it to ${x.recipientFirstName} yourself`)}</Button></> : main ? <Button icon="parcel" onPress={() => router.push(handoverHref(x, need))}>{main}</Button> : undefined}>
      {x.stuck ? <Note tone="bad"><Tx w="semi">{t('السيرفر ماقبلش آخر خطوة: ', 'The server did not accept the last step: ')}{explainError(x.stuck, x.stuckDetails, l)}</Tx><Button small tone="quiet" onPress={() => router.push('/steps')}>{t('شوف الخطوات', 'See the steps')}</Button></Note> : null}
      {need === 'held' ? <Note tone="bad">{t('فيه بلاغ على الطرد ده. ماتسلّموش ومتفتحوش لحد ما الدعم يكلّمك.', 'There is a report on this parcel. Do not hand it over or open it until support contacts you.')}</Note> : null}
      {need === 'wait_company' ? <Note>{t('خليه معاك زي ما هو. الشركة بتقرر: ميعاد تاني ولا يرجع. هنبعتلك قرارها.', 'Keep it as it is. The company is deciding between a new time and a return. We will send you its decision.')}</Note> : null}
      {need === 'wait_time' ? <Note>{t('اتحدد ميعاد تاني. هنفتحلك التسليم أول ما ييجي.', 'A new time is set. Handover opens when it comes.')}</Note> : null}
      <Rail>
        <Stop first state={first} color={c.mango}><Tx size={14} color={c.inkMuted}>{picked ? t('استلمته من', 'You picked it up at') : t('استلمه من', 'Pick it up at')}</Tx><Hx w="bold" size={21}>{net.name(x.fromPointId)}</Hx>{!picked && x.pickupAt ? <Tx w="semi">{when(x.pickupAt, l)}</Tx> : null}{!picked && x.atAddress ? <Tx w="semi" selectable>{x.pickupAddress ? `${t('العنوان: ', 'Address: ')}${x.pickupAddress}` : t('من عنوان الشركة. بيظهر هنا أول ما الطرد يتختم.', 'From the company’s address. It appears here once the parcel is sealed.')}</Tx> : null}{need === 'wait_early' ? <Tx>{t('لسه في الطريق للمحل مع حد تاني. هنقولك أول ما يوصل.', 'Someone else is still bringing it to the shop. We will tell you when it gets there.')}</Tx> : need === 'wait_seal' ? <Tx>{t('الراسل بيجهّزه ويختمه. هنقولك أول ما يخلص.', 'The sender is preparing and sealing it. We will tell you when it is ready.')}</Tx> : null}</Stop>
        <Stop state={ride} color={c.mango}><Hx w="bold" size={21}>{t('معاك في الشنطة', 'In your bag')}</Hx><Tx>{t('ماتفتحوش. لو الختم اتكسر أو شكّيت في حاجة، بلّغ على طول.', 'Do not open it. If the seal breaks or something feels wrong, report it at once.')}</Tx></Stop>
        <Stop last state={end} color={c.mango}><Tx size={14} color={c.inkMuted}>{need === 'give_back' ? t('رجّعه لـ', 'Take it back to') : t('سلّمه في', 'Hand it over at')}</Tx><Hx w="bold" size={21}>{need === 'give_back' ? x.company : net.name(x.toPointId)}</Hx><Tx>{need === 'give_back' ? t('هتوريه كود يكتبه عنده.', 'You show a code and they type it in.') : x.last ? t(`لـ ${x.recipientFirstName}`, `To ${x.recipientFirstName}`) : t('لمحل الاستلام، وحد تاني يكمّل بيه', 'To the partner shop; someone else takes it on')}{x.dropoffAt && need !== 'give_back' ? ` · ${when(x.dropoffAt, l)}` : ''}</Tx>{x.last && x.cod ? <Tx w="bold" color={c.warn}>{shop ? t(`لو سلّمتها لـ ${x.recipientFirstName} بنفسك، حصّل ${money(x.cod, l)} كاش`, `If you hand it to ${x.recipientFirstName} yourself, collect ${money(x.cod, l)} in cash`) : t(`حصّل ${money(x.cod, l)} كاش`, `Collect ${money(x.cod, l)} in cash`)}</Tx> : null}</Stop>
      </Rail>
      {route.length > 1 ? <LineMap label={t(`خريطة الخطوط من ${net.name(x.fromPointId)} إلى ${net.name(x.toPointId)}`, `Line map from ${net.name(x.fromPointId)} to ${net.name(x.toPointId)}`)} points={net.points} lines={net.lines} name={net.short} width={w} height={360} route={route} /> : null}
      <Section title={t('على الطرد', 'On the label')}><Facts items={[[t('أجرك', 'Your pay'), money(x.payout, l)], [t('الراسل', 'Sender'), x.company], [t('النوع', 'Kind'), `${categoryLabel(x.category, l)}، ${sizeShort(x.size, l)}`.replace('،', l === 'ar' ? '،' : ',')], [t('الوزن', 'Weight'), t(`${num(x.weightG / 1000, l, 1)} كيلو`, `${num(x.weightG / 1000, l, 1)} kg`)], [t('قيمته', 'Value'), money(x.declaredValue, l)], [t('الكود', 'Code'), <Code key="c" size={16}>{x.code}</Code>], [t('آخر ميعاد', 'Deadline'), when(x.deadline, l)]]} /></Section>
      <Rows>
        {need === 'give_buyer' ? <Row icon="user" title={t('ماحدش استلم', 'Nobody received it')} onPress={() => setOpen('fail')} /> : null}
        {!picked && x.offerId && !x.unsent ? <Row icon="close" title={t('مش هقدر آخده', 'I cannot take it')} note={t('قبل الاستلام مش عليك حاجة', 'Free until you pick it up')} onPress={() => setOpen('back')} /> : null}
        <Row icon="shield" title={t('شارك التسليم مع حد تثق فيه', 'Share with someone you trust')} note={t('بيشوف المكان والحالة بس، والوصلة بتقف لوحدها.', 'They see the place and state only, and the link ends by itself.')} onPress={() => share.mutate()} />
        {picked && x.last ? <Row icon="phone" title={t('كلّم المستلم', 'Call the buyer')} note={t('من غير ما حد يشوف رقم التاني', 'Neither of you sees the other’s number')} onPress={() => call.mutate()} /> : null}
        <Row icon="message" title={t('اكتب للراسل', 'Write to the sender')} onPress={() => setOpen('message')} />
        <Row icon="alert" tone="bad" title={t('بلّغ عن الطرد', 'Report this parcel')} onPress={() => setOpen('report')} />
        <Row icon="block" title={t('ماتعرضوش عليا طرود الشركة دي', 'Stop offers from this company')} onPress={() => setOpen('block')} />
      </Rows>
      <FailSheet id={id} title={x.description} open={open === 'fail'} close={() => setOpen(null)} /><ReportSheet id={id} title={x.description} open={open === 'report'} close={() => setOpen(null)} />
      <TextSheet open={open === 'message'} close={() => setOpen(null)} title={t(`رسالة لـ ${x.company}`, `Message ${x.company}`)} label={t('رسالتك', 'Your message')} min={1} send={(b) => startChat(id, b)} done={t('اتبعتت. الرد هيظهر في «الرسايل».', 'Sent. The answer appears under Messages.')} />
      <BlockSheet open={open === 'block'} close={() => setOpen(null)} company={{ id: x.companyId, name: x.company }} note={t('الطرد اللي معاك دلوقتي بتكمّله عادي. وتقدر ترجع في كلامك من الإعدادات.', 'You still finish the parcel you have now. You can undo this in Settings.')} />
      <Sheet open={open === 'back'} onClose={() => setOpen(null)} title={t('مش هتقدر تاخد الطرد؟', 'You cannot take this parcel?')}><Tx>{t('طول ما ماستلمتوش، تقدر ترجع في كلامك من غير ما يأثر عليك. قولنا بدري عشان نلحق نلاقي حد غيرك. لو ماقلتش وماجيتش، ده اللي بينقّص نقطك.', 'Until you pick it up you can step back at no cost. Tell us early so we can find someone else. Not coming without telling us is what costs you points.')}</Tx><Button busy={back.isPending} onPress={() => back.mutate()}>{t('أيوه، شوفوا حد تاني', 'Yes, find someone else')}</Button><Button tone="line" onPress={() => setOpen(null)}>{t('لأ، هاخده', 'No, I will take it')}</Button></Sheet>
    </Screen>
  );
}
