import { View } from 'react-native';
import { when } from '@/lib/format';
import { useState } from 'react';
import { canCorrectSeal } from '@/features/sheets';
import { explainError } from '@/lib/labels';
import { useMe } from '@/lib/query';
import { useT } from '@/lib/t';
import type { Step } from '@/offline/queue';
import { steps, useOnline, useSteps } from '@/offline/runtime';
import { Button, Empty, Field } from '@/ui/kit';
import { Rail, Stop } from '@/ui/rail';
import { Screen } from '@/ui/screen';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

/** The step left the phone underground, so the wrong number shows only now. */
function FixSeal({ s }: { s: Step }) {
  const { t } = useT(), [n, setN] = useState(String(s.body.sealNumber ?? ''));
  return <View style={{ gap: 10 }}><Field label={t('رقم الختم', 'Seal number')} code autoCapitalize="characters" autoCorrect={false} autoComplete="off" value={n} onChangeText={setN} maxLength={24} /><Button small disabled={n.trim().length < 4} onPress={() => void steps.retry(s.id, { sealNumber: n.trim().toUpperCase() })}>{t('ابعت الرقم ده', 'Send this number')}</Button><Button small tone="bad" onPress={() => void steps.retry(s.id, { sealDiffers: true })}>{t('الرقم على الختم فعلًا مختلف', 'The seal really shows another number')}</Button></View>;
}
/** What this phone still has to tell the server, in the order it happened. */
export default function StepsPage() {
  const { l, t } = useT(), { c } = useTheme(), me = useMe(), online = useOnline(), mine = useSteps().filter((s) => s.userId === me.data?.userId);
  const what = (s: Step): string => (s.kind === 'report' ? t('بلاغ', 'A report') : s.kind === 'fail' ? t('ماحدش استلم', 'Nobody received it') : s.kind === 'seal' ? t('ختم', 'Sealing') : s.body.sealIntact === false ? t('ختم مكسور', 'A broken seal') : s.body.to === 'recipient' ? t('تسليم للمستلم', 'Handover to the buyer') : s.body.to === 'commuter' ? t('استلام', 'Pickup') : t('استلام على الرف', 'Taken onto the shelf'));
  return (
    <Screen title={t('خطوات على الموبايل', 'Steps on this phone')} lead={mine.length ? t('كل خطوة متسجّلة بوقتها الحقيقي، وبتتبعت بالترتيب. السيرفر هو اللي بيقرر في الآخر.', 'Each step keeps the time it really happened and is sent in order. The server has the last word.') : undefined}
      action={mine.some((s) => s.status === 'waiting') ? <Button icon="upload" disabled={!online} onPress={() => void steps.wake()}>{online ? t('ابعت دلوقتي', 'Send now') : t('مستنيين النت', 'Waiting for the network')}</Button> : undefined}>
      {mine.length === 0 ? <Empty who="walkB" title={t('كله اتبعت', 'Everything has been sent')}>{t('لو سجّلت حاجة من غير نت، هتستنى هنا.', 'Anything recorded without a network waits here.')}</Empty>
        : <Rail>{mine.map((s, i) => { const bad = s.status === 'refused'; return <Stop key={s.id} first={i === 0} last={i === mine.length - 1} state={bad ? 'bad' : s.status === 'sending' ? 'now' : 'next'}><Hx w="bold" size={20}>{what(s)}</Hx><Tx>{s.title}</Tx><Tx size={14} color={c.inkMuted}>{when(s.at, l)} · {bad ? t('السيرفر ماقبلهاش', 'Not accepted') : s.status === 'sending' ? t('بتتبعت', 'Sending') : t('مستنية', 'Waiting')}</Tx>{bad ? <><Tx w="semi" color={c.bad}>{explainError(s.error ?? 'internal', s.details, l)}</Tx>{canCorrectSeal(s.error, s.details) ? <FixSeal s={s} /> : null}<View style={{ flexDirection: 'row', gap: 10 }}>{canCorrectSeal(s.error, s.details) ? null : <Button small tone="line" onPress={() => void steps.retry(s.id)}>{t('جرّب تاني', 'Try again')}</Button>}<Button small tone="quiet" onPress={() => void steps.drop(s.id)}>{t('شيلها', 'Remove it')}</Button></View></> : null}</Stop>; })}</Rail>}
    </Screen>
  );
}
