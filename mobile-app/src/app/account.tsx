import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useCommuter } from '@/features/commuter';
import { api } from '@/lib/api';
import { statusLabel } from '@/lib/labels';
import { useAction, useMe } from '@/lib/query';
import { leave } from '@/lib/session';
import { useT } from '@/lib/t';
import { useSteps } from '@/offline/runtime';
import { Button, Failed, Field, Loading, Row, Rows, Section, Tag } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { Sheet } from '@/ui/sheet';
import { Hx, Tx } from '@/ui/text';

export default function Account() {
  const { l, t } = useT(), router = useRouter(), me = useMe(), h = useCommuter(), waiting = useSteps().filter((s) => s.userId === me.data?.userId).length, [code, setCode] = useState(''), [out, setOut] = useState(false), [busy, setBusy] = useState(false);
  const join = useAction(() => api<{ company: string }>('POST', '/network/join', { code: code.trim().toUpperCase() }), (r) => t(`طلبك وصل ${r.company}`, `Your request reached ${r.company}`), () => setCode(''));
  const go = async (drop: boolean): Promise<void> => { setBusy(true); await leave(me.data?.userId, drop); setBusy(false); };
  if (!me.data) return <Screen title={t('حسابي', 'My account')} line="aubergine">{me.error ? <Failed error={me.error} retry={() => void me.refetch()} /> : <Loading />}</Screen>;
  return (
    <Screen title={t('حسابي', 'My account')} line="aubergine">
      {me.data.commuter && h.data ? <View style={{ gap: 6 }}><Hx size={34}>{h.data.firstName}</Hx><Tag tone={h.data.status === 'verified' ? 'ok' : 'warn'}>{statusLabel(h.data.status, l)}</Tag><Tx size={15}>{t('ده الاسم الوحيد اللي بيظهر للشركات والمستلمين.', 'This is the only name companies and buyers see.')}</Tx></View> : null}
      {me.data.commuter ? <Section title={t('شبكة شركة خاصة', 'A company’s private network')}><Tx>{t('حد من شركة بتتعامل معاها اداك كود؟ اكتبه وهتوصلك طرودهم الأول.', 'Did a company you work with give you a code? Type it and their parcels reach you first.')}</Tx><Field label={t('كود الدعوة', 'Invitation code')} code autoCapitalize="characters" autoCorrect={false} value={code} onChangeText={setCode} maxLength={20} /><Button tone="line" busy={join.isPending} disabled={code.trim().length < 6} onPress={() => join.mutate()}>{t('انضم', 'Join')}</Button></Section> : null}
      <Rows>{[me.data.commuter ? <Row key="v" icon="camera" title={t('التوثيق', 'Verification')} onPress={() => router.push('/verify')} /> : null, <Row key="l" icon="switch" title={t('الخطوط بتاعتي', 'My lines')} onPress={() => router.push('/lines')} />, <Row key="o" icon="out" title={t('اخرج من الحساب', 'Sign out')} onPress={() => setOut(true)} />, <Row key="d" icon="bin" tone="bad" title={t('امسح حسابي', 'Delete my account')} note={t('نهائي، ومن هنا على طول', 'For good, and right here')} onPress={() => router.push('/delete-account')} />]}</Rows>
      <Sheet open={out} onClose={() => setOut(false)} title={t('تخرج؟', 'Sign out?')}><Tx>{waiting ? t('فيه خطوات على الموبايل لسه ماتبعتتش. لو سبتها هتتبعت أول ما تدخل تاني.', 'Some steps on this phone have not been sent. If you keep them, they go out when you sign in again.') : t('هنمسح اللي متحفظ على الموبايل ده من بياناتك.', 'Your data kept on this phone is removed.')}</Tx><Button busy={busy} onPress={() => void go(false)}>{waiting ? t('اخرج وسيب الخطوات', 'Sign out and keep the steps') : t('اخرج', 'Sign out')}</Button>{waiting ? <Button tone="bad" disabled={busy} onPress={() => void go(true)}>{t('اخرج وامسح الخطوات', 'Sign out and delete the steps')}</Button> : null}</Sheet>
    </Screen>
  );
}
