import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import type { Quote, Shipment, Size } from '@/api/types';
import { brand } from '@/config/brand';
import { categories } from '@/contract/shipments';
import { toE164 } from '@/engines/phone';
import { useCompany } from '@/features/company';
import { api, ApiError, errorText } from '@/lib/api';
import { money, when } from '@/lib/format';
import { buzz } from '@/lib/haptics';
import { categoryLabel, modeLabel, sizeLabel, sizeShort } from '@/lib/labels';
import { openLegal } from '@/lib/legal';
import { digits, toMinor } from '@/lib/rtl';
import { useT } from '@/lib/t';
import { queries } from '@/lib/query';
import { useNow } from '@/lib/now';
import { newId } from '@/offline/runtime';
import { Button, Field, Pick, Press, Riding, Section, Stations } from '@/ui/kit';
import { PointField } from '@/ui/points';
import { Screen } from '@/ui/screen';
import { Sheet } from '@/ui/sheet';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';
import { Icon } from '@/ui/icon';
import { toast } from '@/ui/toast';

/** "By tonight", "by tomorrow night" and "within three days", in Cairo time. */
const deadlineFor = (days: number): string => { const d = new Date(Date.now() + 2 * 3_600_000); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + days, 19, 30)).toISOString(); };
/** The promise and the price stay at the bottom and change while you type. */
export default function NewShipment() {
  const { l, t } = useT(), { c: k } = useTheme(), c = useCompany(), router = useRouter(), [key] = useState(newId), [busy, setBusy] = useState<'go' | 'draft' | null>(null), [bad, setBad] = useState<string[]>([]), [kinds, setKinds] = useState(false), [price, setPrice] = useState(false);
  const [f, set] = useState(() => ({ from: '', to: '', size: 'M' as Size, mode: 'route' as 'route' | 'on_demand', category: 'fashion' as (typeof categories)[number], description: '', weight: '500', value: '', cod: '', first: '', phone: '', language: 'ar' as 'ar' | 'en', reference: '', days: new Date(deadlineFor(0)).getTime() - Date.now() < 3 * 3_600_000 ? 1 : 0 })), put = (p: Partial<typeof f>): void => { set((x) => ({ ...x, ...p })); setBad((b) => b.filter((x) => !Object.keys(p).includes(x))); };
  const now = useNow(), value = toMinor(f.value), cod = f.cod.trim() ? toMinor(f.cod) : 0, weight = Number(digits(f.weight, 5)), deadline = deadlineFor(f.days), late = Date.parse(deadline) <= now, both = Boolean(f.from && f.to && f.from !== f.to), phone = toE164(f.phone, brand.defaultCountry);
  const ask = { originPointId: f.from, destinationPointId: f.to, size: f.size, mode: f.mode, cod: cod ?? 0, declaredValue: value ?? 0, weightG: weight || 500, deadline };
  const q = useQuery<Quote>({ queryKey: ['quote', c?.id, ask], enabled: both && !late && c !== null, queryFn: () => api<Quote>('POST', `/companies/${c?.id}/quote`, ask), placeholderData: (p) => p });
  const save = async (go: boolean): Promise<void> => {
    const wrong = [...(f.from ? [] : ['from']), ...(f.to && f.to !== f.from ? [] : ['to']), ...(f.description.trim().length >= 3 ? [] : ['description']), ...(weight >= 1 && weight <= 8000 ? [] : ['weight']), ...(value !== null ? [] : ['value']), ...(cod !== null ? [] : ['cod']), ...(f.first.trim() ? [] : ['first']), ...(phone ? [] : ['phone'])];
    setBad(wrong); if (wrong.length) { buzz('bad'); toast(t('فيه خانات ناقصة أو محتاجة مراجعة.', 'Some fields are missing or need a look.'), true); return; }
    setBusy(go ? 'go' : 'draft');
    try {
      const s = await api<Shipment>('POST', `/companies/${c?.id}/shipments`, { ...ask, category: f.category, description: f.description.trim(), recipientFirstName: f.first.trim(), recipientPhone: phone!, recipientLocale: f.language, ...(f.reference.trim() ? { reference: f.reference.trim() } : {}) }, key);
      // The parcel is saved either way. If it could not be confirmed, its page is the place to try again.
      const refused = go && c?.verified ? await api('POST', `/shipments/${s.id}/confirm`).then(() => null, (e: unknown) => e ?? true) : null;
      if (refused) { buzz('bad'); toast(`${t('اتحفظت مسودة.', 'Saved as a draft.')} ${errorText(refused, l)}`, true); }
      else { buzz('ok'); toast(go && c?.verified ? t('اتأكدت، وبندوّر على مشوار', 'Confirmed. Looking for a trip') : t('اتحفظت مسودة', 'Saved as a draft')); } void queries.invalidateQueries(); router.replace(`/shipment/${s.id}`);
    } catch (e) {
      const d = e instanceof ApiError ? (e.details as { path?: string }[] | { field?: string } | undefined) : undefined, names: Record<string, string> = { originPointId: 'from', destinationPointId: 'to', description: 'description', weightG: 'weight', declaredValue: 'value', cod: 'cod', recipientFirstName: 'first', recipientPhone: 'phone' };
      setBad((Array.isArray(d) ? d.map((x) => x.path ?? '') : d?.field ? [d.field] : []).map((x) => names[x] ?? x)); buzz('bad'); toast(errorText(e, l), true);
    } finally { setBusy(null); }
  };
  const wrong = (x: string): string | undefined => (bad.includes(x) ? t('راجع ده.', 'Check this.') : undefined), d = q.data, verified = c?.verified ?? false;
  const promise = late ? t('ميعاد النهارده خلص', 'Today is over') : !both ? t('اختار النقطتين عشان نحسبلك', 'Choose both points for a price') : !d ? (q.error ? errorText(q.error, l) : '') : d.promise.kind === 'none' ? t('من غير وعد بميعاد', 'No promised time') : t(`توصل قبل ${when(d.promise.arrivesBy, l)}`, `Arrives before ${when(d.promise.arrivesBy, l)}`);
  return (
    <Screen title={t('شحنة جديدة', 'New shipment')} line={c?.line ?? 'sky'} reload={false} action={<>
      <Press down={false} disabled={!d || late || !both} onPress={() => setPrice(true)} accessibilityLabel={`${promise}. ${d ? money(d.price.companyPrice, l) : ''}`} style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1 }}>{both && !late && !d && !q.error ? <Riding width={110} /> : <Hx w="bold" size={18} color={late || d?.promise.kind === 'none' ? k.warn : both && d ? k.ok : k.inkMuted} accessibilityRole="text" numberOfLines={2}>{promise}</Hx>}</View>{both && d && !late ? <><Hx size={26} accessibilityRole="text">{money(d.price.companyPrice, l)}</Hx><Icon name="arrow" size={16} color={k.inkMuted} /></> : null}</Press>
      <Button busy={busy === 'go'} disabled={late || busy !== null || !c} onPress={() => void save(true)}>{verified ? t('أكّد ودوّر على مشوار', 'Confirm and find a trip') : t('احفظها', 'Save it')}</Button></>}>
      <Section title={t('منين لفين', 'From and to')}><PointField label={t('هتسلّمها فين', 'You hand it over at')} value={f.from} onChange={(from) => put({ from })} exclude={f.to} error={wrong('from')} /><PointField label={t('المستلم ياخدها منين', 'The buyer collects it at')} value={f.to} onChange={(to) => put({ to })} exclude={f.from} error={wrong('to')} />
        <Stations label={t('توصل لحد إمتى؟', 'By when?')} value={f.days} onChange={(days) => put({ days })} options={[[0, t('النهارده', 'Today')], [1, t('بكرة', 'Tomorrow')], [3, t('٣ أيام', '3 days')]]} /><Stations label={t('بأي طريقة؟', 'How?')} value={f.mode} onChange={(mode) => put({ mode })} options={[['route', t('مع حد رايح', 'With someone going')], ['on_demand', modeLabel('on_demand', l)]]} /></Section>
      <Section title={t('إيه اللي جوه؟', 'What is inside?')}>
        <View style={{ gap: 6 }}><Tx w="semi">{t('النوع', 'Kind')}</Tx><Press onPress={() => setKinds(true)} accessibilityLabel={`${t('النوع', 'Kind')}: ${categoryLabel(f.category, l)}`} style={{ minHeight: 58, borderRadius: 8, borderWidth: 2.5, borderColor: k.ink, backgroundColor: k.surface, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Tx w="bold">{categoryLabel(f.category, l)}</Tx><Icon name="arrow" size={18} /></Press></View>
        <Field label={t('الوصف', 'Description')} hint={t('اللي هيشيلها بيقرا ده قبل ما يوافق.', 'The carrier reads this before agreeing.')} placeholder={t('بلوزة قطن ومحفظة', 'Cotton blouse and a wallet')} value={f.description} onChangeText={(description) => put({ description })} maxLength={200} error={wrong('description')} />
        <View style={{ gap: 6 }}><Stations label={t('الحجم', 'Size')} value={f.size} onChange={(size) => put({ size })} options={(['S', 'M', 'L'] as const).map((s) => [s, sizeShort(s, l)] as const)} /><Tx size={14} color={k.inkMuted}>{sizeLabel(f.size, l)}</Tx></View>
        <Field label={t('الوزن بالجرام', 'Weight in grams')} hint={t('لحد ٨ كيلو.', 'Up to 8 kg.')} keyboardType="number-pad" value={f.weight} onChangeText={(v) => put({ weight: v })} error={wrong('weight')} />
        <View style={{ flexDirection: 'row', gap: 12 }}><View style={{ flex: 1 }}><Field label={t('قيمتها بالجنيه', 'Value in EGP')} hint={t('أقصى تعويض لو حصل حاجة.', 'The most a claim can cover.')} keyboardType="decimal-pad" value={f.value} onChangeText={(v) => put({ value: v })} error={wrong('value')} /></View><View style={{ flex: 1 }}><Field label={t('كاش تحصّله', 'Cash to collect')} hint={t('سيبها فاضية لو مدفوعة.', 'Leave empty if paid.')} keyboardType="decimal-pad" value={f.cod} onChangeText={(v) => put({ cod: v })} error={wrong('cod')} /></View></View>
        <Tx w="bold" accessibilityRole="link" onPress={() => openLegal('prohibited', l)} style={{ textDecorationLine: 'underline', paddingVertical: 6 }}>{t('إيه الممنوع؟', 'What is not allowed?')}</Tx></Section>
      <Section title={t('المستلم', 'The buyer')}><Field label={t('الاسم الأول', 'First name')} value={f.first} onChangeText={(first) => put({ first })} maxLength={40} autoComplete="off" error={wrong('first')} /><Field label={t('الموبايل', 'Mobile')} hint={t('مابيظهرش للي شايل الطرد.', 'The carrier never sees it.')} code keyboardType="phone-pad" autoComplete="off" placeholder="01012345678" value={f.phone} onChangeText={(v) => put({ phone: v })} error={wrong('phone')} /><Stations label={t('لغة رسالة المستلم', 'Language of the buyer’s message')} value={f.language} onChange={(language) => put({ language })} options={[['ar', 'العربية'], ['en', 'English']]} /><Field label={t('رقم الأوردر عندك (اختياري)', 'Your order number (optional)')} code value={f.reference} onChangeText={(reference) => put({ reference })} maxLength={60} /></Section>
      {verified ? <Button tone="quiet" busy={busy === 'draft'} disabled={busy !== null || late} onPress={() => void save(false)}>{t('احفظها مسودة', 'Save as a draft')}</Button> : null}
      <Sheet open={kinds} onClose={() => setKinds(false)} title={t('نوعها إيه؟', 'What kind is it?')}><Pick hideLabel label={t('النوع', 'Kind')} value={f.category} onChange={(category) => { put({ category }); setKinds(false); }} options={categories.map((x) => [x, categoryLabel(x, l)] as const)} /></Sheet>
      <Sheet open={price} onClose={() => setPrice(false)} title={t('السعر رايح فين؟', 'Where the price goes')}>{d ? <View style={{ gap: 12 }}>{([[t('للي هيشيلها', 'To the commuter'), d.price.commuterPayout], [t('لمحل الاستلام', 'To the partner shop'), d.price.pointFee], [t('رسوم المنصة', 'Platform fee'), d.price.platformFee]] as const).filter(([, n]) => n > 0).map(([a, n]) => <View key={a} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Tx size={17}>{a}</Tx><Tx w="bold" size={17}>{money(n, l)}</Tx></View>)}<View style={{ height: 8, borderRadius: 4, backgroundColor: k.ink }} /><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Hx w="bold" size={23}>{t('الإجمالي', 'Total')}</Hx><Hx size={26}>{money(d.price.companyPrice, l)}</Hx></View>{d.networkPrice !== null ? <Tx>{t(`لو حد من شبكتك وصّلها لوحده: ${money(d.networkPrice, l)}.`, `If someone in your own network carries it the whole way: ${money(d.networkPrice, l)}.`)}</Tx> : null}<Tx color={k.inkMuted}>{t('الشحن بيتخصم من الكاش اللي هيتحصّل. لو مش مكفّي أو مفيش كاش، بنحجزه من رصيدك وقت التأكيد.', 'Shipping comes out of the cash collected. If that does not cover it, we hold it from your balance when you confirm.')}</Tx>{d.promise.kind === 'none' ? <Tx>{t('مفيش مشاوير كفاية بين المكانين في الوقت ده. تقدر تأكدها وهندوّر، بس من غير وعد.', 'There are not enough trips between these points in time. You can confirm and we will keep looking, without a promise.')}</Tx> : <Tx>{t('الميعاد محسوب من مشاوير موجودة على الشبكة فعلًا.', 'The time is worked out from trips that really are on the network.')}</Tx>}</View> : null}</Sheet>
    </Screen>
  );
}
