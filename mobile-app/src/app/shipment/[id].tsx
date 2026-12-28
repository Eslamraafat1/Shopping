import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import type { Journey, Shipment, StepCode } from '@/api/types';
import { useCompany } from '@/features/company';
import { Custody, Events } from '@/features/journey';
import { startChat, TextSheet } from '@/features/sheets';
import { api } from '@/lib/api';
import { API_URL, SITE_URL } from '@/lib/env';
import { money, when } from '@/lib/format';
import { categoryLabel, incidentLabel, sizeShort, statusLabel } from '@/lib/labels';
import { sessionCookie } from '@/lib/auth';
import { useAction, useApi } from '@/lib/query';
import { shareLink } from '@/lib/share';
import { useT } from '@/lib/t';
import { useSteps } from '@/offline/runtime';
import { Button, Facts, Failed, Loading, Row, Rows, Section, Stations, Tag } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { Sheet } from '@/ui/sheet';
import { StateLine } from '@/ui/state-line';
import { Code, Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

export default function ShipmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(), { l, t } = useT(), { c: k } = useTheme(), c = useCompany(), router = useRouter(), s = useApi<Shipment>(`/shipments/${id}`, 20_000), j = useApi<Journey>(`/shipments/${id}/journey`, 20_000), code = useApi<StepCode>(`/shipments/${id}/code`), waiting = useSteps().some((x) => x.shipmentId === id && x.status !== 'refused');
  const [open, setOpen] = useState<'claim' | 'report' | 'message' | 'cancel' | 'rate' | null>(null), [stars, setStars] = useState(5), [photo, setPhoto] = useState<{ uri: string; headers?: Record<string, string> } | null>(null);
  const run = useAction((path: 'confirm' | 'cancel' | 'reschedule' | 'return') => api('POST', `/shipments/${id}/${path}`, path === 'reschedule' ? { deadline: new Date(Date.now() + 26 * 3_600_000).toISOString() } : undefined), t('تمام', 'Done'), () => setOpen(null)), rate = useAction(() => api('POST', `/shipments/${id}/rating`, { stars }), t('شكرًا، وصل تقييمك', 'Thank you, we have your rating'), () => setOpen(null));
  if (!s.data || !j.data) return <Screen title={t('الشحنة', 'Parcel')} line={c?.line ?? 'sky'}>{s.error ?? j.error ? <Failed error={s.error ?? j.error} retry={() => { void s.refetch(); void j.refetch(); }} /> : <Loading />}</Screen>;
  const p = s.data, x = j.data, leg = x.legs[0], face = x.legs.find((g) => g.photo), ink = '#2b0f25', busy = run.isPending, link = `${SITE_URL}/${l}/track/${p.code}`, ended = ['delivered', 'settled', 'returned'].includes(p.state);
  const see = async (path: string): Promise<void> => { const cookie = await sessionCookie(); setPhoto({ uri: `${API_URL}/api/photo/${id}/${path}`, ...(cookie ? { headers: { cookie } } : {}) }); };
  const next = ((): { title: string; text: string; main?: ReactNode; side?: ReactNode } | null => {
    const cancel = <Button tone="onLine" small disabled={busy} onPress={() => setOpen('cancel')}>{t('الغِها', 'Cancel it')}</Button>;
    switch (p.state) {
      case 'draft': return { title: t('لسه مسودة', 'Still a draft'), text: c?.verified ? t('أكّدها عشان نبدأ ندوّر على حد رايح هناك.', 'Confirm it and we start looking for someone going there.') : t('هتقدر تأكدها أول ما نوثّق الشركة.', 'You can confirm it once your company is verified.'), main: c?.verified ? <Button busy={busy} onPress={() => run.mutate('confirm')}>{t('أكّد ودوّر على مشوار', 'Confirm and find a trip')}</Button> : undefined, side: cancel };
      case 'matching': return { title: t('بندوّر على حد رايح هناك', 'Looking for someone going there'), text: x.overflowedAt ? t('سألنا شبكتك الأول، ودلوقتي بنسأل الشبكة كلها.', 'We asked your own network first; now we are asking everyone.') : t('هنقولك أول ما حد يوافق. مش محتاج تعمل حاجة.', 'We will tell you when someone agrees. You do not need to do anything.'), side: cancel };
      case 'matched': return waiting ? { title: t('الختم على موبايلك', 'The seal is on your phone'), text: t('هيتبعت أول ما النت يرجع.', 'It goes out when the network is back.') } : { title: t(`${leg?.name ?? 'حد'} رايح هناك`, `${leg?.name ?? 'Someone'} is going there`), text: t(`صوّر الطرد، اختمه، وسلّمه في ${x.from?.ar ?? ''}${leg?.plannedPickupAt ? ` ${when(leg.plannedPickupAt, l)}` : ''}.`, `Photograph it, seal it, and hand it over at ${x.from?.en ?? ''}${leg?.plannedPickupAt ? `, ${when(leg.plannedPickupAt, l)}` : ''}.`), main: <Button icon="seal" onPress={() => router.push(`/seal/${id}`)}>{t('صوّر واختم', 'Photograph and seal')}</Button> };
      case 'sealed': return { title: t('وقت التسليم', 'Time to hand it over'), text: t(`لما ${leg?.name ?? 'اللي هيشيلها'} يوصل وتتأكد إنه هو، افتح الكود.`, `When ${leg?.name ?? 'the carrier'} arrives and you are sure it is them, open the code.`), main: code.data?.step ? <Button icon="parcel" onPress={() => router.push(`/handover/${id}?to=commuter&side=show&title=${encodeURIComponent(p.description)}`)}>{t('هو قدامي، افتح الكود', 'They are here, open the code')}</Button> : undefined };
      case 'returning': return { title: t('راجعالك', 'Coming back to you'), text: t('لما ترجعلك، اتأكد من الختم واكتب الكود اللي مع اللي شايلها.', 'When it reaches you, check the seal and type the code the carrier shows.'), main: <Button icon="refund" onPress={() => router.push(`/handover/${id}?to=company&side=type&seal=${encodeURIComponent(x.seal?.number ?? '')}&title=${encodeURIComponent(p.description)}`)}>{t('وصلتني، هستلمها', 'It is here, take it back')}</Button> };
      case 'handover_failed': return { title: t('ماحدش استلم', 'Nobody received it'), text: t('نحاول تاني بكرة، ولا ترجعلك؟', 'Try again tomorrow, or have it back?'), main: <Button busy={busy} onPress={() => run.mutate('reschedule')}>{t('جرّبوا بكرة', 'Try tomorrow')}</Button>, side: <Button tone="onLine" small disabled={busy} onPress={() => run.mutate('return')}>{t('رجّعوها', 'Bring it back')}</Button> };
      default: return null;
    }
  })();
  return (
    <Screen title={p.description} line={c?.line ?? 'sky'} action={next?.main}>
      <StateLine state={p.state} big />
      {next ? <View accessibilityLiveRegion="polite" style={{ backgroundColor: k.mango, borderRadius: 10, padding: 18, gap: 8 }}><Hx w="bold" size={23} color={ink}>{next.title}</Hx><Tx color={ink}>{next.text}</Tx>{next.side ? <View style={{ alignSelf: 'flex-start', marginTop: 4 }}>{next.side}</View> : null}</View> : null}
      <Section title={ended ? t('عدّت على مين', 'Whose hands it passed through') : t('مين شايلها', 'Who holds it')}><Custody j={x} /></Section>
      {x.legs.length > 1 ? <Section title={t('الرحلة على مراحل', 'The relay')}><Rows>{x.legs.map((g) => <Row key={g.position} title={t(`${g.from?.ar ?? ''} لـ ${g.to?.ar ?? ''}`, `${g.from?.en ?? ''} to ${g.to?.en ?? ''}`)} note={`${g.name ?? t('لسه بندوّر', 'Still looking')}${g.plannedDropoffAt ? ` · ${when(g.plannedDropoffAt, l)}` : ''}`} end={<Tag tone={g.status === 'done' ? 'ok' : g.status === 'failed' ? 'bad' : 'plain'}>{statusLabel(g.status, l)}</Tag>} />)}</Rows></Section> : null}
      <Section title={t('التفاصيل', 'Details')}><Facts items={[[t('الكود', 'Code'), <Code key="c" size={16}>{p.code}</Code>], p.reference ? [t('رقم الأوردر', 'Order number'), <Code key="r" size={16}>{p.reference}</Code>] : null, [t('المستلم', 'Buyer'), p.recipientFirstName], [t('من', 'From'), x.from?.[l] ?? ''], [t('إلى', 'To'), x.to?.[l] ?? ''], [t('النوع', 'Kind'), `${categoryLabel(p.category, l)}${t('، ', ', ')}${sizeShort(p.size, l)}`], [t('قبل', 'Due'), when(p.deadline, l)], [t('القيمة', 'Value'), money(p.declaredValue, l)], [t('كاش عند التسليم', 'Cash on delivery'), p.cod ? money(p.cod, l) : t('مدفوعة', 'Already paid')], p.price !== undefined ? [t('الشحن', 'Shipping'), p.networkPrice ? t(`${money(p.price, l)}، أو ${money(p.networkPrice, l)} لو حد من شبكتك وصّلها لوحده`, `${money(p.price, l)}, or ${money(p.networkPrice, l)} if someone in your own network carries it the whole way`) : money(p.price, l)] : null]} /></Section>
      {x.incidents.length ? <Section title={t('البلاغات', 'Reports')}><Rows>{x.incidents.map((i) => <Row key={i.id} icon="alert" title={incidentLabel(i.kind, l)} note={when(i.createdAt, l)} end={<Tag tone={i.status === 'resolved' ? 'ok' : 'warn'}>{statusLabel(i.status, l)}</Tag>} />)}</Rows></Section> : null}
      {photo ? <Image source={photo} contentFit="cover" cachePolicy="none" style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 10 }} accessibilityLabel={photo.uri.endsWith('/seal') ? t('محتوى الطرد قبل الختم', 'The contents before sealing') : t('صورة اللي هيشيل الطرد', 'The carrier’s photo')} /> : null}
      <Section title={t('السجل', 'History')}><Events items={x.events} /></Section>
      <Rows>{[
        p.state !== 'draft' ? <Row key="l" icon="share" title={t('ابعت لينك التتبع للمستلم', 'Send the tracking link')} onPress={() => void shareLink(link, t('اللينك اتنسخ', 'Link copied'))} /> : null, face && !photo?.uri.endsWith(`/carrier-${face.position}`) ? <Row key="f" icon="user" title={t(`صورة ${face.name}`, `Photo of ${face.name}`)} note={t('عشان تعرفه وهو جاي', 'So you know who to look for')} onPress={() => void see(`carrier-${face.position}`)} /> : null, x.seal?.photo && !photo?.uri.endsWith('/seal') ? <Row key="p" icon="camera" title={t('صورة قبل الختم', 'Photo before sealing')} onPress={() => void see('seal')} /> : null, leg?.name ? <Row key="m" icon="message" title={t('كلّم اللي شايلها', 'Message the carrier')} onPress={() => setOpen('message')} /> : null,
        ended && x.legs.some((g) => g.name) ? <Row key="s" icon="star" title={t('قيّم التوصيلة', 'Rate the delivery')} onPress={() => setOpen('rate')} /> : null, ended || p.state === 'incident' ? <Row key="c" icon="refund" title={t('اطلب تعويض', 'Make a claim')} onPress={() => setOpen('claim')} /> : null, p.state !== 'draft' && p.state !== 'cancelled' ? <Row key="r" icon="alert" tone="bad" title={t('بلّغ عن مشكلة', 'Report a problem')} onPress={() => setOpen('report')} /> : null,
      ]}</Rows>
      <Sheet open={open === 'cancel'} onClose={() => setOpen(null)} title={t('تلغيها؟', 'Cancel it?')}><Tx>{t('لسه محدش شالها، فمفيش أي رسوم.', 'Nobody has it yet, so nothing is charged.')}</Tx><Button tone="bad" busy={busy} onPress={() => run.mutate('cancel')}>{t('أيوه، الغِها', 'Yes, cancel it')}</Button><Button tone="line" onPress={() => setOpen(null)}>{t('سيبها', 'Keep it')}</Button></Sheet>
      <Sheet open={open === 'rate'} onClose={() => setOpen(null)} title={t('كانت عاملة إزاي؟', 'How was it?')}><Stations hideLabel label={t('التقييم', 'Rating')} value={stars} onChange={setStars} options={[[1, t('وحشة', 'Bad')], [2, t('مش أوي', 'Poor')], [3, t('عادي', 'Fine')], [4, t('حلوة', 'Good')], [5, t('ممتازة', 'Great')]]} /><Button busy={rate.isPending} onPress={() => rate.mutate()}>{t('ابعت', 'Send')}</Button></Sheet>
      <TextSheet open={open === 'report'} close={() => setOpen(null)} title={t('إيه المشكلة؟', 'What is wrong?')} send={(details) => api('POST', `/shipments/${id}/incidents`, { kind: 'other', details })} done={t('البلاغ وصل. الفلوس متوقفة لحد ما يتحل.', 'Reported. The money is held until it is resolved.')} />
      <TextSheet open={open === 'message'} close={() => setOpen(null)} title={t('رسالة للي شايل الطرد', 'A message to the carrier')} label={t('رسالتك', 'Your message')} min={1} send={(b) => startChat(id, b)} done={t('اتبعتت', 'Sent')} />
      <TextSheet open={open === 'claim'} close={() => setOpen(null)} title={t('طلب تعويض', 'Claim')} max={p.declaredValue} maxText={t(`لحد ${money(p.declaredValue, l)}، القيمة اللي كتبتها.`, `Up to ${money(p.declaredValue, l)}, the value you declared.`)} min={5} send={(reason, amount) => api('POST', `/shipments/${id}/claims`, { amount, reason })} done={t('طلبك وصل', 'Claim received')} />
    </Screen>
  );
}
