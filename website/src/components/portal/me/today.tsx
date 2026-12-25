'use client';
import { useState } from 'react';
import { Icon } from '@/components/ui/icon';
import { Button, Choice, Dialog, Empty, Failed, Field, Loading, Panel } from '@/components/ui/kit';
import { StateLine } from '@/components/ui/state-line';
import { describeReason, type Reason } from '@/engines/matching';
import { Link } from '@/i18n/navigation';
import { api } from '@/lib/api';
import { money, num, time, when } from '@/lib/format';
import { categoryLabel, failLabel, sizeShort } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, useApi, usePoints } from '@/lib/use-api';
import { PageHead } from '../shell';
import type { Carry, Home, Offer } from './types';

export function Today() {
  const { l, t } = useT(), h = useApi<Home>('/me/commuter'), o = useApi<{ items: Offer[] }>('/offers', 60_000);
  if (h.error) return <Failed error={h.error} retry={() => void h.refetch()} />;
  if (!h.data || !o.data) return <Loading />;
  return (
    <>
      <PageHead title={t(`يا ${h.data.firstName}، رايح فين النهارده؟`, `${h.data.firstName}, where to today?`)} />
      {h.data.status !== 'verified' ? <p className="mb-6 border-s-8 border-warn bg-surface p-4">{h.data.documents.length === 0 ? <>{t('فاضل خطوة: ', 'One step left: ')}<Link href="/me/account" className="font-bold underline">{t('ارفع صورة بطاقتك', 'upload your ID')}</Link>{t(' عشان تبدأ تستقبل طرود.', ' to start receiving parcels.')}</> : t('بنراجع بياناتك. هنبعتلك أول ما نخلص.', 'We are checking your documents and will tell you when it is done.')}</p> : null}
      <div className="grid gap-8">
        {h.data.carrying.length > 0 ? <section className="grid gap-4"><h2 className="text-2xl font-bold">{t('معاك دلوقتي', 'With you now')}</h2>{h.data.carrying.map((c) => <CarryCard key={c.legId} c={c} />)}</section> : null}
        <section className="grid gap-4"><h2 className="text-2xl font-bold">{t('على سكتك', 'On your way')}</h2>
          {o.data.items.length === 0 ? <Panel><Empty title={t('مفيش طرود على مشوارك دلوقتي', 'Nothing on your trip right now')}>{t('هنبعتلك لما يظهر حاجة. ', 'We will tell you when something appears. ')}<Link href="/me/trips" className="font-semibold underline">{t('شوف مشاويرك', 'See your trips')}</Link></Empty></Panel>
            : <ul className="grid gap-5 xl:grid-cols-2">{o.data.items.map((x) => <OfferTicket key={x.id} o={x} />)}</ul>}
        </section>
      </div>
      <span className="sr-only" aria-live="polite">{t(`${num(o.data.items.length, l)} عرض`, `${num(o.data.items.length, l)} offers`)}</span>
    </>
  );
}
/** A paper ticket: everything you must know before agreeing is printed on it. */
function OfferTicket({ o }: { o: Offer }) {
  const { l, t } = useT(), accept = useAction(() => api('POST', `/offers/${o.id}/accept`), t('الطرد بقى على سكتك', 'It is on your way now')), refuse = useAction(() => api('POST', `/offers/${o.id}/refuse`), t('ولا يهمك', 'No problem'));
  return (
    <li className="relative grid gap-4 rounded-md bg-mango p-5 text-on-line [mask:radial-gradient(circle_.8rem_at_0_66%,#0000_98%,#000)_0_0/51%_100%_no-repeat,radial-gradient(circle_.8rem_at_100%_66%,#0000_98%,#000)_100%_0/51%_100%_no-repeat]">
      <div className="flex items-start justify-between gap-4"><div><p className="font-display text-xl font-bold">{categoryLabel(o.category, l)}</p><p>{o.description}</p></div><p className="font-display text-4xl font-extrabold leading-none">{money(o.payout, l)}</p></div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">{([[t('الحجم', 'Size'), sizeShort(o.size, l)], [t('الوزن', 'Weight'), t(`${num(o.weightG / 1000, l, 1)} كيلو`, `${num(o.weightG / 1000, l, 1)} kg`)], [t('قيمته', 'Value'), money(o.declaredValue, l)], [t('كاش تحصّله', 'Cash to collect'), o.cod ? money(o.cod, l) : t('مفيش', 'None')]] as const).map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="font-bold">{v}</dd></div>)}</dl>
      <hr className="border-t-2 border-dashed border-on-line" />
      <ul className="grid gap-1 text-sm">{(o.reasons as Reason[]).map((r) => <li key={r.code} className="flex items-center gap-2"><Icon name="check" className="size-4" />{describeReason(r, l)}</li>)}</ul>
      <p className="font-semibold">{t(`هيزوّدك ${num(o.addedMinutes, l)} دقيقة. تستلم ${time(o.pickupAt, l)} وتسلّم ${time(o.dropoffAt, l)}.`, `Adds ${num(o.addedMinutes, l)} min. Pick up ${time(o.pickupAt, l)}, drop off ${time(o.dropoffAt, l)}.`)}</p>
      <div className="flex flex-wrap gap-3"><Button className="flex-1 bg-on-line! text-white!" icon="ticket" busy={accept.isPending} disabled={refuse.isPending} onClick={() => accept.mutate()}>{t('آخده بالمرّة', 'Take it along')}</Button><Button tone="line" className="border-on-line! text-on-line! hover:bg-on-line! hover:text-white!" busy={refuse.isPending} disabled={accept.isPending} onClick={() => refuse.mutate()}>{t('مش دلوقتي', 'Not this one')}</Button></div>
      <p className="text-sm">{t('الرفض مابيأثرش عليك في أي حاجة.', 'Saying no never counts against you.')}</p>
    </li>
  );
}
const digits = (v: string): string => v.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g, '').slice(0, 6);
function CarryCard({ c }: { c: Carry }) {
  const { l, t } = useT(), { name } = usePoints(), [ask, setAsk] = useState<'fail' | 'report' | null>(null);
  const code = useApi<{ step: { code: string; for: string } | null }>(`/shipments/${c.shipmentId}/code`);
  const share = useAction(() => api<{ token: string }>('POST', `/shipments/${c.shipmentId}/share`), undefined, (r) => { const url = `${location.origin}/${l}/shared/${r.token}`; if (navigator.share) void navigator.share({ url }).catch(() => undefined); else void navigator.clipboard.writeText(url); });
  const picked = c.status === 'carrying', toBuyer = ['in_transit', 'ready_for_handover'].includes(c.state);
  const pickUp = !picked && !c.early && c.state === (c.relay ? 'ready_for_handover' : 'sealed');
  return (
    <Panel line="mango" title={c.description} action={<b className="font-display text-xl">{money(c.payout, l)}</b>}>
      <div className="grid gap-5">
        <StateLine state={c.state} big />
        <p className="text-lg">{picked ? <>{t('سلّمه في ', 'Hand it over at ')}<b>{name(c.toPointId)}</b>{c.last ? t(` لـ ${c.recipientFirstName}`, ` to ${c.recipientFirstName}`) : t(' لمحل الاستلام', ' to the partner shop')}{c.dropoffAt ? ` · ${when(c.dropoffAt, l)}` : ''}</> : <>{t('استلمه من ', 'Pick it up at ')}<b>{name(c.fromPointId)}</b>{c.pickupAt ? ` · ${when(c.pickupAt, l)}` : ''}</>}</p>
        {pickUp ? <StepForm id={c.shipmentId} to="commuter" text={c.relay ? t('بص على الختم: سليم؟ اكتب رقمه والكود اللي هيقولهولك المحل.', 'Look at the seal. Intact? Type its number and the code the shop tells you.') : t('بص على الختم: سليم؟ اكتب رقمه والكود اللي هيقولهولك الراسل.', 'Look at the seal. Intact? Type its number and the code the sender tells you.')} button={t('الختم سليم، استلمت', 'Seal intact, I have it')} /> : null}
        {!picked && c.early ? <p className="text-ink-muted">{t('لسه في الطريق للمحل مع حد تاني. هنقولك أول ما يوصل.', 'Someone else is still bringing it to the shop. We will tell you when it gets there.')}</p> : null}
        {!picked && !c.early && c.state === 'matched' ? <p className="text-ink-muted">{t('الراسل بيجهّزه ويختمه. هنقولك أول ما يخلص.', 'The sender is preparing and sealing it. We will tell you when it is ready.')}</p> : null}
        {picked && ['handover_failed', 'rescheduled'].includes(c.state) ? <p className="border-s-8 border-warn bg-bg p-4">{c.state === 'handover_failed' ? t('خليه معاك زي ما هو. الشركة بتقرر: ميعاد تاني ولا يرجع. هنبعتلك قرارها.', 'Keep it as it is. The company is deciding between a new time and a return. We will send you its decision.') : t('اتحدد ميعاد تاني. هنفتحلك التسليم أول ما ييجي.', 'A new time is set. Handover opens when it comes.')}</p> : null}
        {picked && c.state === 'incident' ? <p className="border-s-8 border-bad bg-bg p-4">{t('فيه بلاغ على الطرد ده. ماتسلّموش ومتفتحوش لحد ما الدعم يكلّمك.', 'There is a report on this parcel. Do not hand it over or open it until support contacts you.')}</p> : null}
        {picked && c.last && toBuyer ? <StepForm id={c.shipmentId} to="recipient" cash={c.cod} text={t('خد الكود من المستلم. هو معاه في رسالته.', 'Ask the buyer for their code. It is in their message.')} button={t('سلّمته', 'Delivered')} /> : null}
        {picked && !c.last && code.data?.step ? <div className="rounded-md bg-mango p-5 text-on-line"><p>{t('قول الكود ده للمحل:', 'Tell the shop this code:')}</p><output dir="ltr" className="font-mono text-5xl font-bold tracking-[0.2em]">{code.data.step.code}</output></div> : null}
        {c.state === 'returning' && code.data?.step ? <div className="rounded-md bg-mango p-5 text-on-line"><p>{t('راجع للراسل. قوله الكود ده:', 'Going back to the sender. Tell them this code:')}</p><output dir="ltr" className="font-mono text-5xl font-bold tracking-[0.2em]">{code.data.step.code}</output></div> : null}
        <div className="flex flex-wrap gap-2">{picked && c.last && toBuyer ? <Button tone="line" onClick={() => setAsk('fail')}>{t('ماحدش استلم', 'Nobody received it')}</Button> : null}<Button tone="quiet" icon="shield" busy={share.isPending} onClick={() => share.mutate()}>{t('شارك التسليم مع حد تثق فيه', 'Share with someone you trust')}</Button><Button tone="quiet" icon="phone" onClick={() => void api('POST', `/shipments/${c.shipmentId}/call`).catch(() => undefined)}>{t('كلّم المستلم', 'Call the buyer')}</Button><Button tone="quiet" icon="alert" onClick={() => setAsk('report')}>{t('بلّغ', 'Report')}</Button></div>
      </div>
      <Fail id={c.shipmentId} open={ask === 'fail'} close={() => setAsk(null)} /><Report id={c.shipmentId} open={ask === 'report'} close={() => setAsk(null)} />
    </Panel>
  );
}
export function StepForm({ id, to, cash = 0, text, button }: { id: string; to: 'commuter' | 'recipient' | 'point'; cash?: number; text: string; button: string }) {
  const { l, t } = useT(), [seal, setSeal] = useState(''), [code, setCode] = useState(''), [paid, setPaid] = useState(false), [key] = useState(() => crypto.randomUUID());
  const run = useAction((ok: boolean) => api('POST', `/shipments/${id}/handover`, { to, sealNumber: seal.trim().toUpperCase(), sealIntact: ok, code, occurredAt: new Date().toISOString(), clientKey: key, ...(cash ? { cashReceived: cash } : {}) }), t('تمام، اتسجّلت', 'Recorded'));
  return (
    <form onSubmit={(e) => { e.preventDefault(); run.mutate(true); }} className="grid gap-4 rounded-md bg-bg p-4">
      <p>{text}</p>
      <div className="grid gap-4 sm:grid-cols-2"><Field label={t('رقم الختم', 'Seal number')}>{(p) => <input {...p} dir="ltr" value={seal} onChange={(e) => setSeal(e.target.value)} required minLength={4} placeholder="BM-100001" autoComplete="off" />}</Field><Field label={t('الكود (٦ أرقام)', 'Code (6 digits)')}>{(p) => <input {...p} dir="ltr" inputMode="numeric" value={code} onChange={(e) => setCode(digits(e.target.value))} required pattern="\d{6}" autoComplete="off" className={`${p.className} text-center font-mono text-2xl`} />}</Field></div>
      {cash ? <label className="flex items-center gap-3 font-semibold"><input type="checkbox" required checked={paid} onChange={(e) => setPaid(e.target.checked)} className="size-5 accent-(--aubergine)" />{t(`استلمت ${money(cash, l)} كاش`, `I received ${money(cash, l)} in cash`)}</label> : null}
      <div className="flex flex-wrap gap-3"><Button type="submit" busy={run.isPending}>{button}</Button><Button tone="bad" disabled={run.isPending || code.length !== 6 || seal.length < 4} onClick={() => run.mutate(false)}>{t('الختم مكسور', 'The seal is broken')}</Button></div>
    </form>
  );
}
function Fail({ id, open, close }: { id: string; open: boolean; close: () => void }) {
  const { l, t } = useT(), [reason, setReason] = useState<'no_answer' | 'refused' | 'wrong_place' | 'cash_not_ready'>('no_answer');
  const run = useAction(() => api('POST', `/shipments/${id}/failed-handover`, { reason }), t('سجّلناها. مش عليك حاجة.', 'Recorded. This does not count against you.'), close);
  return <Dialog open={open} onClose={close} title={t('إيه اللي حصل؟', 'What happened?')}><div className="grid gap-5"><Choice label={t('السبب', 'Reason')} value={reason} onChange={setReason} options={(['no_answer', 'refused', 'wrong_place', 'cash_not_ready'] as const).map((r) => [r, failLabel(r, l)] as const)} /><Button busy={run.isPending} onClick={() => run.mutate()}>{t('سجّل', 'Record it')}</Button></div></Dialog>;
}
export function Report({ id, open, close }: { id: string; open: boolean; close: () => void }) {
  const { t } = useT(), [kind, setKind] = useState<'unsafe_contents' | 'damaged' | 'lost' | 'other'>('unsafe_contents'), [text, setText] = useState('');
  const run = useAction(() => api('POST', `/shipments/${id}/incidents`, { kind, details: text }), t('وصلنا بلاغك. ماتفتحوش وماتشيلوش.', 'We have your report. Do not open it and do not carry it.'), close);
  return <Dialog open={open} onClose={close} title={t('بلّغ عن الطرد', 'Report this parcel')}><form onSubmit={(e) => { e.preventDefault(); run.mutate(); }} className="grid gap-5"><p>{t('شاكك في حاجة؟ ماتفتحوش، وماتشيلوش، وقولنا. البلاغ عمره ما بيتحسب عليك.', 'Unsure about something? Do not open it, do not carry it, tell us. Reporting never counts against you.')}</p><Choice label={t('إيه المشكلة؟', 'What is wrong?')} value={kind} onChange={setKind} options={[['unsafe_contents', t('شكله مش آمن', 'It looks unsafe')], ['damaged', t('متبهدل', 'It is damaged')], ['lost', t('ضاع', 'It is lost')], ['other', t('حاجة تانية', 'Something else')]]} /><Field label={t('احكيلنا', 'Tell us')}>{(p) => <textarea {...p} rows={3} required minLength={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />}</Field><Button type="submit" busy={run.isPending}>{t('ابعت البلاغ', 'Send the report')}</Button></form></Dialog>;
}
