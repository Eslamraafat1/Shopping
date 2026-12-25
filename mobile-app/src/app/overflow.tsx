import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import type { Company } from '@/api/types';
import { useCompany, type CompanyContext } from '@/features/company';
import { api } from '@/lib/api';
import { num } from '@/lib/format';
import { useAction } from '@/lib/query';
import { useT } from '@/lib/t';
import { Button, Failed, Loading, Pick, Stepper, Switch } from '@/ui/kit';
import { Rail, Stop } from '@/ui/rail';
import { Screen } from '@/ui/screen';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

/** The company decides the order; we cover the rest under its name. */
export default function Overflow() { const c = useCompany(), { t } = useT(); return c?.data ? <Rules key={JSON.stringify(c.data.settings)} c={c} start={c.data.settings} /> : <Screen title={t('مين يشيلها الأول؟', 'Who carries first?')} line={c?.line ?? 'sky'}>{c?.error ? <Failed error={c.error} /> : <Loading />}</Screen>; }
function Rules({ c, start }: { c: CompanyContext; start: Company['settings'] }) {
  const { l, t } = useT(), { c: k } = useTheme(), router = useRouter(), [r, set] = useState(start), save = useAction(() => api('PUT', `/companies/${c.id}/settings`, r), t('القواعد اشتغلت على الشحنات الجاية', 'The rules apply to your next parcels'), () => router.back());
  const stops = [...(r.ownCouriersFirst ? [t('مناديبك', 'Your couriers')] : []), ...(r.networkMode !== 'open' ? [t('شبكتك', 'Your network')] : []), ...(r.networkMode !== 'private' ? [t('شبكة بالمرّة', 'The Belmarra network')] : [])];
  return (
    <Screen title={t('مين يشيلها الأول؟', 'Who carries first?')} line={c.line} reload={false} action={c.role === 'staff' ? undefined : <Button busy={save.isPending} onPress={() => save.mutate()}>{t('احفظ القواعد', 'Save the rules')}</Button>}>
      <Rail>{stops.map((s, i) => <Stop key={s} first={i === 0} last={i === stops.length - 1} state="now" color={k[c.line]}><Hx w="bold" size={21}>{s}</Hx>{i > 0 ? <Tx color={k.inkMuted}>{t(`بعد ${num(r.overflowAfterMin * i, l)} دقيقة`, `After ${num(r.overflowAfterMin * i, l)} min`)}</Tx> : <Tx color={k.inkMuted}>{t('على طول', 'At once')}</Tx>}</Stop>)}</Rail>
      <Pick label={t('تتعرض على مين؟', 'Who is asked?')} value={r.networkMode} onChange={(networkMode) => set({ ...r, networkMode })} options={[['open', t('الشبكة المفتوحة', 'Open network'), t('أي حد موثّق ومشواره مناسب.', 'Anyone verified whose trip fits.')], ['private_then_open', t('شبكتي الأول', 'My network first'), t('ناسك الأول، ولو محدش قدر نفتحها للكل.', 'Your people first, then everyone if nobody can.')], ['private', t('شبكتي بس', 'My network only'), t('محدش برّه شبكتك هيشوفها، حتى لو اتأخرت.', 'Nobody outside sees it, even if it waits longer.')]]} />
      <Switch label={t('مناديبي أنا قبل أي حد', 'My own couriers before anyone else')} value={r.ownCouriersFirst} onChange={(ownCouriersFirst) => set({ ...r, ownCouriersFirst })} />
      <View><Stepper label={t('نستنى قد إيه قبل ما نوسّع؟', 'How long before asking more people?')} min={0} max={240} step={5} value={r.overflowAfterMin} onChange={(overflowAfterMin) => set({ ...r, overflowAfterMin })} text={t(`${num(r.overflowAfterMin, l)} دقيقة`, `${num(r.overflowAfterMin, l)} min`)} /></View>
    </Screen>
  );
}
