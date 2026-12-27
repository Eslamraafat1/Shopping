import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import type { Notice, Quiet } from '@/api/types';
import { api } from '@/lib/api';
import { num, when } from '@/lib/format';
import { enablePush, noticePath, pushIsOn } from '@/lib/push';
import { useAction, useApi } from '@/lib/query';
import { fromClock, toClock } from '@/lib/rtl';
import { useT } from '@/lib/t';
import { spoken, TimeField } from '@/ui/clock';
import { Button, Empty, Failed, Loading, Panel, Press, Section, Stepper } from '@/ui/kit';
import { Icon } from '@/ui/icon';
import { Screen } from '@/ui/screen';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';
import { toast } from '@/ui/toast';

const words: Record<string, [string, string, string, string]> = {
  offer: ['فيه طرد على سكتك', 'شوفه براحتك. لو مش مناسب، سيبه.', 'A parcel fits your trip', 'Look when you like. Skip it if it does not suit you.'], message: ['رسالة جديدة', 'افتحها وردّ لما تفضى.', 'New message', 'Open it and answer when you can.'],
  verification_verified: ['حسابك اتوثّق', 'تقدر تبدأ من مشوارك الجاي.', 'You are verified', 'You can start with your next trip.'], verification_rejected: ['محتاجين صورة أوضح', 'شوف المطلوب وصوّرها تاني.', 'We need a clearer photo', 'See what is missing and take it again.'],
  appeal_accepted: ['اعتراضك اتقبل', 'مستواك رجع زي ما كان.', 'Your appeal was accepted', 'Your level is back.'], appeal_declined: ['ردّينا على اعتراضك', 'افتح وشوف السبب.', 'We answered your appeal', 'Open it to see why.'],
  trust_lowered: ['نقط الثقة بتاعتك قلّت', 'افتح شوف السبب، واعترض لو مش موافق.', 'Your trust points went down', 'See why, and appeal if you disagree.'], plan_ended: ['باقتك خلصت', 'ميزاتها وقفت. تقدر تجددها من الموقع.', 'Your plan has ended', 'Its features have stopped. You can renew on the website.'],
  seals_issued: ['أختامك اتصرفت', 'هتلاقي أرقامها جاهزة وإنت بتختم.', 'Your seals are issued', 'Their numbers are ready when you seal.'], seals_declined: ['طلب الأختام ماتوافقش عليه', 'كلّم الدعم لو محتاج توضيح.', 'Your seal request was declined', 'Ask support if you need the reason.'],
};
export default function Notifications() {
  const { l, t } = useT(), { c } = useTheme(), router = useRouter(), q = useApi<{ items: Notice[] }>('/me/notifications', 60_000), quiet = useApi<Quiet>('/me/notification-preferences'), [on, setOn] = useState<boolean | null>(null), [busy, setBusy] = useState(false), unread = q.data?.items.some((x) => !x.readAt) ?? false;
  useEffect(() => { void pushIsOn().then(setOn); }, []);
  const read = useAction(() => api('POST', '/me/notifications/read'));
  const ask = async (): Promise<void> => { setBusy(true); const r = await enablePush(); setBusy(false); setOn(r === 'on'); if (r === 'refused') { toast(t('مقفولة من إعدادات الموبايل.', 'They are off in the phone settings.'), true); void Linking.openSettings(); } else toast(r === 'on' ? t('تمام. هنبعت اللي يهمك بس.', 'Done. We only send what matters.') : t('مش متاحة على الجهاز ده. كل حاجة هتلاقيها هنا.', 'Not available on this device. Everything is listed here.'), r !== 'on'); };
  return (
    <Screen title={t('الإشعارات', 'Notifications')} action={unread ? <Button tone="line" busy={read.isPending} onPress={() => read.mutate()}>{t('شفتها كلها', 'I have seen them all')}</Button> : undefined}>
      {Platform.OS !== 'web' && on === false ? <Panel><Hx w="bold" size={21}>{t('نقولك لما يظهر طرد على سكتك؟', 'Shall we tell you when a parcel fits your trip?')}</Hx><Tx>{t('عروض، ورسايل، ونتيجة التوثيق بس. من غير دعاية، ومن غير صوت، والأسامي والمبالغ مابتظهرش على الشاشة المقفولة.', 'Offers, messages and your verification result only. No advertising, no sound, and no names or amounts on the lock screen.')}</Tx><Button icon="bell" busy={busy} onPress={() => void ask()}>{t('أيوه، قولولي', 'Yes, tell me')}</Button></Panel> : null}
      {!q.data ? (q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : <Loading />) : q.data.items.length === 0 ? <Empty who="sitB" title={t('كله هادي', 'All quiet')}>{t('أي حاجة تهمك هتلاقيها هنا.', 'Anything that matters will be here.')}</Empty>
        : <View>{q.data.items.map((x, i) => { const w = words[x.kind] ?? ['تحديث جديد', '', 'An update', '']; return <Press key={x.id} onPress={() => router.push(noticePath(x.kind, x.data))} accessibilityLabel={`${x.readAt ? '' : t('جديد. ', 'New. ')}${l === 'ar' ? w[0] : w[2]}`} style={{ flexDirection: 'row', gap: 14, paddingVertical: 14, borderTopWidth: i ? 2 : 0, borderColor: c.grout }}><View style={{ width: 18, height: 18, borderRadius: 9, marginTop: 6, borderWidth: 4, borderColor: x.readAt ? c.grout : c.ink, backgroundColor: x.readAt ? 'transparent' : c.mango }} /><View style={{ flex: 1 }}><Tx w={x.readAt ? 'medium' : 'bold'} size={17}>{l === 'ar' ? w[0] : w[2]}</Tx><Tx size={15} color={c.inkMuted}>{l === 'ar' ? w[1] : w[3]}</Tx><Tx size={13} color={c.inkMuted}>{when(x.createdAt, l)}</Tx></View><View style={{ alignSelf: 'center' }}><Icon name="arrow" size={18} color={c.inkMuted} /></View></Press>; })}</View>}
      {quiet.data ? <QuietHours key={JSON.stringify(quiet.data)} start={quiet.data} /> : quiet.error ? <Failed error={quiet.error} retry={() => void quiet.refetch()} /> : null}
    </Screen>
  );
}
function QuietHours({ start }: { start: Quiet }) {
  const { l, t } = useT(), { c } = useTheme(), [q, set] = useState({ a: start.quietStartMin, b: start.quietEndMin, n: start.dailyNotificationLimit }), dirty = q.a !== start.quietStartMin || q.b !== start.quietEndMin || q.n !== start.dailyNotificationLimit;
  const save = useAction(() => api('PUT', '/me/notification-preferences', { quietStartMin: q.a, quietEndMin: q.b, dailyNotificationLimit: q.n } satisfies Quiet), t('اتحفظ', 'Saved'));
  return <Section title={t('ساعات الهدوء', 'Quiet hours')}><Tx color={c.inkMuted}>{q.a === q.b ? t('الوقتين زي بعض، يعني مفيش هدوء.', 'Both times are the same, so there are no quiet hours.') : t(`من ${spoken(toClock(q.a), l)} لحد ${spoken(toClock(q.b), l)} موبايلك مش هيرنّ. كل حاجة هتلاقيها هنا.`, `Your phone stays silent from ${spoken(toClock(q.a), l)} until ${spoken(toClock(q.b), l)}. Everything still waits here.`)}</Tx><View style={{ flexDirection: 'row', gap: 12 }}><TimeField step={15} label={t('من', 'From')} value={toClock(q.a)} onChange={(v) => { if (v) set({ ...q, a: fromClock(v) }); }} /><TimeField step={15} label={t('لحد', 'Until')} value={toClock(q.b)} onChange={(v) => { if (v) set({ ...q, b: fromClock(v) }); }} /></View><Stepper label={t('أقصى عدد في اليوم', 'Most in one day')} min={0} max={20} value={q.n} onChange={(n) => set({ ...q, n })} text={num(q.n, l)} />{dirty ? <Button tone="line" busy={save.isPending} onPress={() => save.mutate()}>{t('احفظ الهدوء', 'Save quiet hours')}</Button> : null}</Section>;
}
