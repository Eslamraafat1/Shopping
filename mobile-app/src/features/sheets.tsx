import { useState } from 'react';
import { api } from '@/lib/api';
import { explainError, failLabel } from '@/lib/labels';
import { toMinor } from '@/lib/rtl';
import { useT } from '@/lib/t';
import { useAction, useMe } from '@/lib/query';
import { newId, steps } from '@/offline/runtime';
import { Button, Field, Pick } from '@/ui/kit';
import { Sheet } from '@/ui/sheet';
import { Tx } from '@/ui/text';
import { toast } from '@/ui/toast';

/** The number did not match, and nothing was recorded yet: the person may have misread it. */
export const canCorrectSeal = (error: string | undefined, details: unknown): boolean => error === 'seal_mismatch' && (details as { retry?: boolean } | undefined)?.retry === true;
/** Written on the phone first, so a report made underground is not lost. */
export function useStep(): (s: { shipmentId: string; kind: 'handover' | 'fail' | 'report' | 'seal'; title: string; body: Record<string, unknown>; photo?: string }, sent: string) => Promise<'sent' | 'saved' | string> {
  const who = useMe().data?.userId, { l, t } = useT();
  return async (s, sent) => {
    if (!who) { toast(t('لسه بنفتح حسابك. جرّب تاني.', 'Still opening your account. Try again.'), true); return 'busy'; }
    const id = newId(), body = s.kind === 'handover' ? { ...s.body, clientKey: id, occurredAt: new Date().toISOString() } : s.body, r = await steps.add({ ...s, id, userId: who, body });
    // Refused while the person is still here: say why and let them try again, rather than leave it in the list.
    if (r.kind === 'refused') { await steps.drop(id); toast(explainError(r.error, r.details, l), true); return canCorrectSeal(r.error, r.details) ? 'seal_differs' : r.error; }
    // A step kept on the phone is said by the strip on top of every page.
    if (r.kind === 'sent') toast(sent);
    return r.kind;
  };
}
export function ReportSheet({ id, title, open, close, atShop = false }: { id: string; title: string; open: boolean; close: () => void; atShop?: boolean }) {
  const { t } = useT(), step = useStep(), [kind, setKind] = useState<'unsafe_contents' | 'damaged' | 'lost' | 'other'>('unsafe_contents'), [text, setText] = useState(''), [busy, setBusy] = useState(false);
  const send = async (): Promise<void> => { setBusy(true); const r = await step({ shipmentId: id, kind: 'report', title, body: { kind, details: text.trim() } }, t('وصلنا بلاغك. ماتفتحوش وماتشيلوش.', 'We have your report. Do not open it and do not carry it.')); setBusy(false); if (r === 'sent' || r === 'saved') { setText(''); close(); } };
  return (
    <Sheet open={open} onClose={close} title={t('بلّغ عن الطرد', 'Report this parcel')}>
      <Tx>{t('شاكك في حاجة؟ ماتفتحوش، وماتشيلوش، وقولنا. البلاغ عمره ما بيتحسب عليك.', 'Unsure about something? Do not open it, do not carry it, tell us. Reporting never counts against you.')}</Tx>
      <Pick label={t('إيه المشكلة؟', 'What is wrong?')} value={kind} onChange={setKind} options={[['unsafe_contents', t('شكله مش آمن', 'It looks unsafe')], ['damaged', t('متبهدل', 'It is damaged')], ...(atShop ? [] : [['lost', t('ضاع', 'It is lost')] as const]), ['other', t('حاجة تانية', 'Something else')]]} />
      <Field label={t('احكيلنا', 'Tell us')} multiline value={text} onChangeText={setText} maxLength={1000} />
      <Button busy={busy} disabled={text.trim().length < 3} onPress={() => void send()}>{t('ابعت البلاغ', 'Send the report')}</Button>
    </Sheet>
  );
}
export function FailSheet({ id, title, open, close }: { id: string; title: string; open: boolean; close: () => void }) {
  const { l, t } = useT(), step = useStep(), [reason, setReason] = useState<'no_answer' | 'refused' | 'wrong_place' | 'cash_not_ready'>('no_answer'), [busy, setBusy] = useState(false);
  const send = async (): Promise<void> => { setBusy(true); const r = await step({ shipmentId: id, kind: 'fail', title, body: { reason } }, t('سجّلناها. مش عليك حاجة.', 'Recorded. This does not count against you.')); setBusy(false); if (r === 'sent' || r === 'saved') close(); };
  return <Sheet open={open} onClose={close} title={t('إيه اللي حصل؟', 'What happened?')}><Pick label={t('السبب', 'Reason')} hideLabel value={reason} onChange={setReason} options={(['no_answer', 'refused', 'wrong_place', 'cash_not_ready'] as const).map((r) => [r, failLabel(r, l)] as const)} /><Button busy={busy} onPress={() => void send()}>{t('سجّل', 'Record it')}</Button></Sheet>;
}
/** A few words, and an amount when money is involved, sent straight to the API. */
export function TextSheet({ open, close, title, lead, label, send, done, button, max, maxText, min = 3 }: { open: boolean; close: () => void; title: string; lead?: string; label?: string; send: (text: string, amount: number) => Promise<unknown>; done: string; button?: string; max?: number; maxText?: string; min?: number }) {
  const { t } = useT(), [text, setText] = useState(''), [sum, setSum] = useState(''), amount = toMinor(sum);
  const run = useAction(() => send(text.trim(), amount ?? 0), done, () => { setText(''); setSum(''); close(); }), badSum = max !== undefined && (amount === null || amount < 100 || amount > max);
  return (
    <Sheet open={open} onClose={close} title={title}>
      {lead ? <Tx>{lead}</Tx> : null}
      {max !== undefined ? <Field label={t('المبلغ بالجنيه', 'Amount in EGP')} hint={maxText} keyboardType="decimal-pad" value={sum} onChangeText={setSum} error={sum && badSum ? t('راجع المبلغ.', 'Check the amount.') : undefined} /> : null}
      <Field label={label ?? t('احكيلنا', 'Tell us')} multiline maxLength={1000} value={text} onChangeText={setText} />
      <Button busy={run.isPending} disabled={text.trim().length < min || badSum} onPress={() => run.mutate()}>{button ?? t('ابعت', 'Send')}</Button>
    </Sheet>
  );
}
export const startChat = (shipmentId: string | null, body: string, subject?: string): Promise<{ id: string }> => api('POST', '/conversations', { kind: shipmentId ? 'shipment' : 'support', ...(shipmentId ? { shipmentId } : {}), ...(subject ? { subject } : {}), body });
