import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { useCarrying, useCommuter } from '@/features/commuter';
import { TextSheet } from '@/features/sheets';
import { api } from '@/lib/api';
import { SITE_URL } from '@/lib/env';
import { useAction, useMe } from '@/lib/query';
import { shareLink } from '@/lib/share';
import { useT } from '@/lib/t';
import { Icon } from '@/ui/icon';
import { Button, Panel, Press, Row, Rows } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';
import { toast } from '@/ui/toast';

/** Works without a network: the emergency numbers come first and dial from the phone itself. */
export default function Safety() {
  const { l, t } = useT(), { c } = useTheme(), router = useRouter(), me = useMe(), h = useCommuter(), carrying = useCarrying(h.data).filter((x) => x.status === 'carrying' && !x.finished), off = h.data?.preferences?.paused ?? false, [open, setOpen] = useState(false);
  const pause = useAction((paused: boolean) => api('POST', '/me/pause', { paused }), t('تمام', 'Done')), share = useAction((id: string) => api<{ token: string }>('POST', `/shipments/${id}/share`), undefined, (r) => void shareLink(`${SITE_URL}/${l}/shared/${r.token}`, t('اللينك اتنسخ', 'Link copied')));
  const where = useAction((publicPointsOnly: boolean) => api('PUT', '/me/commuter/pickups', { publicPointsOnly }), t('اتحفظ', 'Saved')), only = h.data?.publicPointsOnly ?? true;
  const dial = (n: string): void => { Linking.openURL(`tel:${n}`).catch(() => toast(t(`الجهاز ده مابيتصلش. اتصل بـ ${n}.`, `This device cannot call. Dial ${n}.`), true)); };
  const call = (n: string, name: string, solid: boolean) => <Press key={n} onPress={() => dial(n)} accessibilityLabel={t(`اتصل بـ ${name}`, `Call ${name}`)} style={{ flex: 1, minHeight: 112, borderRadius: 10, borderWidth: 4, borderColor: c.bad, backgroundColor: solid ? c.bad : c.surface, alignItems: 'center', justifyContent: 'center' }}><Hx size={42} color={solid ? c.surface : c.bad} accessibilityRole="text">{n.replace(/\d/g, (d) => (l === 'ar' ? '٠١٢٣٤٥٦٧٨٩'[Number(d)]! : d))}</Hx><Tx w="bold" color={solid ? c.surface : c.bad}>{name}</Tx></Press>;
  return (
    <Screen title={t('إنت أهم من الطرد', 'You matter more than the parcel')} line="aubergine">
      <View style={{ gap: 14 }}><Tx size={17}>{t('في خطر دلوقتي؟ كلّم الطوارئ بنفسك. التطبيق مش بيكلمهم بدالك.', 'In danger now? Call emergency services yourself. The app does not call them for you.')}</Tx><View style={{ flexDirection: 'row', gap: 12 }}>{call('122', t('الشرطة', 'Police'), true)}{call('123', t('الإسعاف', 'Ambulance'), false)}</View><Tx>{t('سيب الطرد وامشي لو لازم. مش هيتحسب عليك.', 'Leave the parcel and go if you have to. It will not count against you.')}</Tx></View>
      {me.data?.commuter ? <Panel><View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}><Icon name={off ? 'play' : 'pause'} size={30} dot={c.mango} /><Hx w="bold" size={22} style={{ flex: 1 }}>{off ? t('كل حاجة واقفة', 'Everything is paused') : t('وقّف كل حاجة', 'Stop everything')}</Hx></View><Tx>{t('بضغطة واحدة كل مشاويرك بتقف ومابيوصلكش أي عروض. من غير ما تمسح حاجة.', 'One press pauses every trip and every offer. Nothing is deleted.')}</Tx><Button tone={off ? 'primary' : 'line'} busy={pause.isPending} onPress={() => pause.mutate(!off)}>{off ? t('ارجع اشتغل', 'Resume') : t('وقّف', 'Pause')}</Button></Panel> : null}
      <Rows>{[
        ...carrying.map((x) => <Row key={x.shipmentId} icon="share" title={t('خلّي حد يتابعك', 'Let someone follow this handover')} note={x.description} onPress={() => share.mutate(x.shipmentId)} />),
        me.data ? <Row key="tell" icon="message" title={t('قولنا على حاجة ضايقتك', 'Tell us about something that worried you')} note={t('حد من الفريق هيقراه. ده مش بديل للطوارئ.', 'A person on the team reads this. It does not replace emergency services.')} onPress={() => setOpen(true)} /> : null,
        h.data ? <Row key="where" icon="pin" title={only ? t('بتستلم من النقط العامة بس', 'You collect at public points only') : t('بتستلم من النقط وعناوين الشركات', 'You collect at points and company addresses')} note={only ? t('اضغط لو موافق تاخد طرود من محل أو ورشة الشركة كمان. هتعرف قبل ما توافق على أي طرد.', 'Press to also take parcels from a company’s shop or workshop. You are told before you accept any parcel.') : t('اضغط عشان ترجع للنقط العامة بس.', 'Press to go back to public points only.')} onPress={() => where.mutate(!only)} /> : null,
        <Row key="rules" icon="pin" title={t('سلّم واستلم في النقط العامة بس', 'Hand over only at public points')} note={t('محدش محتاج يعرف بيتك ولا رقمك.', 'Nobody needs your home or your number.')} />,
      ]}</Rows>
      {me.data ? null : <Button tone="line" onPress={() => router.push('/sign-in')}>{t('سجّل دخولك عشان تبعت بلاغ', 'Sign in to send a report')}</Button>}
      <TextSheet open={open} close={() => setOpen(false)} title={t('إيه اللي حصل؟', 'What happened?')} send={(details) => api('POST', '/me/safety', { details })} done={t('وصلنا بلاغك. إحنا ماكلمناش الطوارئ.', 'We have your report. We have not called emergency services.')} />
    </Screen>
  );
}
