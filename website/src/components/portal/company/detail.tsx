'use client';
import { useState } from 'react';
import { Icon } from '@/components/ui/icon';
import { Button, Code, CopyButton, Dialog, Failed, Field, FilePick, Loading, Panel, Tag } from '@/components/ui/kit';
import { StateLine } from '@/components/ui/state-line';
import { Link } from '@/i18n/navigation';
import { api, fileToBase64 } from '@/lib/api';
import { money, when } from '@/lib/format';
import { categoryLabel, incidentLabel, sizeShort, statusLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, useApi } from '@/lib/use-api';
import { useCompany } from '../context';
import { Custody, Events, PrivatePhoto } from '../journey';
import type { JourneyData, ShipmentRow } from './types';

export function Detail({ id }: { id: string }) {
  const { l, t } = useT(), c = useCompany(), [open, setOpen] = useState<'seal' | 'claim' | 'report' | 'message' | 'rate' | null>(null);
  const s = useApi<ShipmentRow>(`/shipments/${id}`), j = useApi<JourneyData>(`/shipments/${id}/journey`), code = useApi<{ step: { code: string; for: string } | null }>(`/shipments/${id}/code`);
  const run = useAction((path: string) => api('POST', `/shipments/${id}/${path}`, path === 'reschedule' ? { deadline: new Date(Date.now() + 26 * 3_600_000).toISOString() } : undefined), t('تمام', 'Done'));
  if (s.error || j.error) return <Failed error={s.error ?? j.error} />;
  if (!s.data || !j.data) return <Loading />;
  const p = s.data, x = j.data, busy = run.isPending;
  const link = `${location.origin}/${l}/track/${p.code}`;
  return (
    <>
      <header className="mb-6 grid gap-4 md:mb-8">
        <Link href={`/${c.base}/shipments`} className="inline-flex items-center gap-2 text-ink-muted hover:text-ink"><Icon name="arrow" className="size-4 rotate-180" />{t('كل الشحنات', 'All shipments')}</Link>
        <h1 className="text-3xl font-extrabold md:text-4xl">{p.description}</h1>
        <StateLine state={p.state} big />
      </header>
      <div className="grid items-start gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="grid gap-6">
          <Next p={p} j={x} code={code.data?.step ?? null} busy={busy} act={(a) => run.mutate(a)} open={setOpen} />
          <Panel title={t('مين شايلها ومين سلّم مين', 'Who holds it, and every handover')}><Custody j={x} /></Panel>
          {x.legs.length > 0 ? <Panel title={x.legs.length > 1 ? t('الرحلة على مراحل', 'The relay') : t('المشوار', 'The trip')}><ul className="divide-y-2 divide-grout">{x.legs.map((g) => <li key={g.position} className="flex flex-wrap items-center justify-between gap-2 py-3">{g.photo ? <span className="w-16 shrink-0"><PrivatePhoto src={`/api/photo/${id}/carrier-${g.position}`} alt={t(`صورة ${g.name}`, `Photo of ${g.name}`)} /></span> : null}<span className="flex-1"><b>{g.from?.[l]}</b> {t('إلى', 'to')} <b>{g.to?.[l]}</b><span className="block text-sm text-ink-muted">{g.name ?? t('لسه بندوّر', 'Still looking')}{g.plannedDropoffAt ? ` · ${t('يوصل', 'arrives')} ${when(g.plannedDropoffAt, l)}` : ''}</span></span><Tag tone={g.status === 'done' ? 'ok' : g.status === 'failed' ? 'bad' : 'plain'}>{statusLabel(g.status, l)}</Tag></li>)}</ul></Panel> : null}
        </div>
        <div className="grid gap-6">
          <Panel title={t('التفاصيل', 'Details')}>
            <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2">
              {([[t('الكود', 'Code'), <Code key="c">{p.code}</Code>], [t('المستلم', 'Buyer'), p.recipientFirstName], [t('من', 'From'), x.from?.[l]], [t('إلى', 'To'), x.to?.[l]], [t('النوع', 'Kind'), `${categoryLabel(p.category, l)}، ${sizeShort(p.size, l)}`], [t('قبل', 'Due'), when(p.deadline, l)], [t('القيمة', 'Value'), money(p.declaredValue, l)], [t('كاش عند التسليم', 'Cash on delivery'), p.cod ? money(p.cod, l) : t('مدفوعة', 'Already paid')], [t('الشحن', 'Shipping'), p.networkPrice === null ? money(p.price, l) : t(`${money(p.price, l)}، أو ${money(p.networkPrice, l)} لو حد من شبكتك وصّلها لوحده`, `${money(p.price, l)}, or ${money(p.networkPrice, l)} if someone in your own network carries it the whole way`)]] as const).map(([k, v]) => <div key={k} className="contents"><dt className="text-ink-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
            </dl>
            <div className="mt-5 flex flex-wrap gap-2"><CopyButton value={link} label={t('لينك التتبع', 'Tracking link')} /><Link href={`/${c.base}/shipments/${id}/label`} className="inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-ink px-5 font-display font-semibold hover:bg-ink hover:text-bg"><Icon name="print" />{t('البوليصة', 'Label')}</Link></div>
          </Panel>
          {x.seal?.photo ? <Panel title={t('صورة قبل الختم', 'Photo before sealing')}><PrivatePhoto src={`/api/photo/${id}/seal`} alt={t('محتوى الطرد قبل الختم', 'The contents before sealing')} /></Panel> : null}
          {x.incidents.length > 0 ? <Panel title={t('البلاغات', 'Reports')} line="bad"><ul className="grid gap-2">{x.incidents.map((i) => <li key={i.id} className="flex justify-between gap-3"><span>{incidentLabel(i.kind, l)}</span><Tag tone={i.status === 'resolved' ? 'ok' : 'warn'}>{statusLabel(i.status, l)}</Tag></li>)}</ul></Panel> : null}
          <Panel title={t('السجل', 'History')}><Events j={x} /></Panel>
          <div className="flex flex-wrap gap-2"><Button tone="quiet" icon="message" onClick={() => setOpen('message')}>{t('كلّم اللي شايلها', 'Message the carrier')}</Button>{['delivered', 'settled', 'returned'].includes(p.state) && x.legs.some((g) => g.name) ? <Button tone="quiet" icon="star" onClick={() => setOpen('rate')}>{t('قيّم التوصيلة', 'Rate the delivery')}</Button> : null}<Button tone="quiet" icon="alert" onClick={() => setOpen('report')}>{t('بلّغ عن مشكلة', 'Report a problem')}</Button>{['delivered', 'settled', 'returned', 'incident'].includes(p.state) ? <Button tone="quiet" icon="refund" onClick={() => setOpen('claim')}>{t('اطلب تعويض', 'Make a claim')}</Button> : null}</div>
        </div>
      </div>
      <RateDialog id={id} open={open === 'rate'} close={() => setOpen(null)} />
      <SealDialog id={id} open={open === 'seal'} close={() => setOpen(null)} />
      <TextDialog open={open === 'report'} close={() => setOpen(null)} title={t('إيه المشكلة؟', 'What is wrong?')} send={(text) => api('POST', `/shipments/${id}/incidents`, { kind: 'other', details: text })} done={t('البلاغ وصل. الفلوس متوقفة لحد ما يتحل.', 'Reported. The money is held until it is resolved.')} />
      <TextDialog open={open === 'message'} close={() => setOpen(null)} title={t('رسالة للي شايل الطرد', 'A message to the carrier')} send={(text) => api('POST', '/conversations', { kind: 'shipment', shipmentId: id, body: text })} done={t('اتبعتت', 'Sent')} />
      <TextDialog open={open === 'claim'} close={() => setOpen(null)} title={t('طلب تعويض', 'Claim')} amount={p.declaredValue} send={(text, amount) => api('POST', `/shipments/${id}/claims`, { amount: Math.round(amount * 100), reason: text })} done={t('طلبك وصل', 'Claim received')} />
    </>
  );
}

function Next({ p, j, code, busy, act, open }: { p: ShipmentRow; j: JourneyData; code: { code: string; for: string } | null; busy: boolean; act: (a: string) => void; open: (d: 'seal') => void }) {
  const { l, t } = useT(), c = useCompany();
  const leg = j.legs[0];
  const box = (title: string, text: string, actions?: React.ReactNode) => <section className="grid gap-4 rounded-md bg-mango p-6 text-on-line" aria-live="polite"><div><h2 className="text-2xl font-bold">{title}</h2><p className="mt-1 max-w-xl">{text}</p></div>{actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}</section>;
  const dark = 'bg-on-line! text-white! border-0!', plain = 'border-on-line! text-on-line! hover:bg-on-line! hover:text-white!';
  switch (p.state) {
    case 'draft': return box(t('لسه مسودة', 'Still a draft'), c.status === 'verified' ? t('أكّدها عشان نبدأ ندوّر على حد رايح هناك.', 'Confirm it and we start looking for someone going there.') : t('هتقدر تأكدها أول ما نوثّق الشركة.', 'You can confirm it once your company is verified.'), <><Button className={dark} busy={busy} disabled={c.status !== 'verified'} onClick={() => act('confirm')}>{t('أكّد ودوّر على مشوار', 'Confirm and find a trip')}</Button><Button tone="line" className={plain} disabled={busy} onClick={() => act('cancel')}>{t('الغِها', 'Cancel it')}</Button></>);
    case 'matching': return box(t('بندوّر على حد رايح هناك', 'Looking for someone going there'), j.overflowedAt ? t('سألنا شبكتك الأول، ودلوقتي بنسأل الشبكة كلها.', 'We asked your own network first; now we are asking everyone.') : t('هنقولك أول ما حد يوافق. مش محتاج تعمل حاجة.', 'We will tell you when someone agrees. You do not need to do anything.'), <Button tone="line" className={plain} disabled={busy} onClick={() => act('cancel')}>{t('الغِها', 'Cancel it')}</Button>);
    case 'matched': return box(t(`${leg?.name ?? ''} رايح هناك`, `${leg?.name ?? 'Someone'} is going there`), t(`صوّر الطرد، اختمه، وسلّمه في ${j.from?.ar ?? ''}${leg?.plannedPickupAt ? ` ${when(leg.plannedPickupAt, l)}` : ''}.`, `Photograph it, seal it, and hand it over at ${j.from?.en ?? ''}${leg?.plannedPickupAt ? `, ${when(leg.plannedPickupAt, l)}` : ''}.`), <Button className={dark} icon="seal" onClick={() => open('seal')}>{t('صوّر واختم', 'Photograph and seal')}</Button>);
    case 'sealed': return box(t('وقت التسليم', 'Time to hand it over'), t('لما تتأكد إنه هو، قوله الكود ده. هو اللي هيكتبه.', 'When you are sure it is them, tell them this code. They type it in.'), code ? <output className="font-mono text-5xl font-bold tracking-[0.2em]" dir="ltr">{code.code}</output> : undefined);
    case 'returning': return box(t('راجعالك', 'Coming back to you'), t('لما ترجعلك، اتأكد من الختم واكتب الكود اللي مع اللي شايلها.', 'When it reaches you, check the seal and type the code the carrier shows.'), <ReceiveBack id={p.id} seal={j.seal?.number ?? ''} />);
    case 'handover_failed': return box(t('ماحدش استلم', 'Nobody received it'), t('نحاول تاني بكرة، ولا ترجعلك؟', 'Try again tomorrow, or have it back?'), <><Button className={dark} busy={busy} onClick={() => act('reschedule')}>{t('جرّبوا بكرة', 'Try tomorrow')}</Button><Button tone="line" className={plain} disabled={busy} onClick={() => act('return')}>{t('رجّعوها', 'Bring it back')}</Button></>);
    default: return null;
  }
}
function ReceiveBack({ id, seal }: { id: string; seal: string }) {
  const { t } = useT(), [code, setCode] = useState(''), [key] = useState(() => crypto.randomUUID());
  const run = useAction((ok: boolean) => api('POST', `/shipments/${id}/handover`, { to: 'company', sealNumber: seal, sealIntact: ok, code, occurredAt: new Date().toISOString(), clientKey: key }), t('استلمتها', 'Received'));
  return <><label className="grid gap-1"><span className="font-semibold">{t('الكود', 'Code')}</span><input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" dir="ltr" className="min-h-11 w-40 rounded-md border-2 border-on-line bg-white px-3 text-center font-mono text-2xl text-[#2b0f25]" /></label><Button className="self-end border-0! bg-on-line! text-white!" busy={run.isPending} disabled={code.length !== 6} onClick={() => run.mutate(true)}>{t('الختم سليم، استلمت', 'Seal intact, received')}</Button><Button tone="line" className="self-end border-on-line! text-on-line!" disabled={code.length !== 6 || run.isPending} onClick={() => run.mutate(false)}>{t('الختم مكسور', 'Seal is broken')}</Button></>;
}
function RateDialog({ id, open, close }: { id: string; open: boolean; close: () => void }) {
  const { t } = useT(), [stars, setStars] = useState(5), run = useAction(() => api('POST', `/shipments/${id}/rating`, { stars }), t('شكرًا، وصل تقييمك', 'Thank you, we have your rating'), close);
  const words = [t('وحشة', 'Bad'), t('مش أوي', 'Poor'), t('عادي', 'Fine'), t('حلوة', 'Good'), t('ممتازة', 'Great')];
  return <Dialog open={open} onClose={close} title={t('كانت عاملة إزاي؟', 'How was it?')}><form onSubmit={(e) => { e.preventDefault(); run.mutate(); }} className="grid gap-5"><fieldset className="flex flex-wrap gap-2"><legend className="sr-only">{t('التقييم', 'Rating')}</legend>{words.map((w, i) => <label key={w} className="flex min-h-11 cursor-pointer items-center rounded-md border-2 border-grout px-4 font-semibold has-checked:border-ink has-checked:bg-ink has-checked:text-bg has-focus-visible:outline-3 has-focus-visible:outline-aubergine"><input type="radio" name="stars" checked={stars === i + 1} onChange={() => setStars(i + 1)} className="sr-only" />{w}</label>)}</fieldset><Button type="submit" className="justify-self-start" busy={run.isPending}>{t('ابعت', 'Send')}</Button></form></Dialog>;
}
function SealDialog({ id, open, close }: { id: string; open: boolean; close: () => void }) {
  const { t } = useT(), c = useCompany(), stock = useApi<{ next: string[]; remaining: number }>(open ? `/companies/${c.id}/seals` : null);
  const [file, setFile] = useState<File | null>(null), [match, setMatch] = useState(false), [number, setNumber] = useState('');
  const seal = number || stock.data?.next[0] || '';
  const run = useAction(async () => { const { key } = await api<{ key: string }>('POST', '/photos', { image: await fileToBase64(file!) }); return api('POST', `/shipments/${id}/seal`, { sealNumber: seal, photoKey: key, contentsMatch: true }); }, t('اتختمت', 'Sealed'), close);
  return (
    <Dialog open={open} onClose={close} title={t('صوّر، واقفل، واختم', 'Photograph, close, seal')}>
      <form onSubmit={(e) => { e.preventDefault(); run.mutate(); }} className="grid gap-5">
        <Field label={t('صورة للمحتوى قبل ما تقفل', 'A photo of the contents before closing')} hint={t('بتحميك وبتحمي اللي هيشيلها.', 'It protects you and the carrier.')}>{(p) => <FilePick {...p} accept="image/*" capture="environment" required onFile={setFile} />}</Field>
        <Field label={t('رقم الختم', 'Seal number')} hint={stock.data ? t(`فاضلك ${stock.data.remaining} ختم. ده الرقم الجاي.`, `${stock.data.remaining} seals left. This is the next one.`) : undefined}>{(p) => <input {...p} dir="ltr" value={seal} onChange={(e) => setNumber(e.target.value)} required minLength={4} maxLength={24} />}</Field>
        <label className="flex items-start gap-3"><input type="checkbox" checked={match} onChange={(e) => setMatch(e.target.checked)} required className="mt-1.5 size-5 accent-(--aubergine)" /><span>{t('اللي جوه هو اللي كتبته في الوصف، ومفيهوش حاجة ممنوعة.', 'The contents are what I described, and nothing is on the prohibited list.')}</span></label>
        <Button type="submit" icon="seal" busy={run.isPending} disabled={!file || !match || !seal}>{t('ختمتها', 'It is sealed')}</Button>
      </form>
    </Dialog>
  );
}
function TextDialog({ open, close, title, send, done, amount }: { open: boolean; close: () => void; title: string; send: (text: string, amount: number) => Promise<unknown>; done: string; amount?: number }) {
  const { l, t } = useT(), [text, setText] = useState(''), [sum, setSum] = useState('');
  const run = useAction(() => send(text, Number(sum)), done, () => { setText(''); close(); });
  return <Dialog open={open} onClose={close} title={title}><form onSubmit={(e) => { e.preventDefault(); run.mutate(); }} className="grid gap-4">{amount !== undefined ? <Field label={t('المبلغ بالجنيه', 'Amount in EGP')} hint={t(`لحد ${money(amount, l)}، القيمة اللي كتبتها.`, `Up to ${money(amount, l)}, the value you declared.`)}>{(p) => <input {...p} type="number" min={1} max={amount / 100} step="0.01" value={sum} onChange={(e) => setSum(e.target.value)} required />}</Field> : null}<Field label={t('احكيلنا', 'Tell us')}>{(p) => <textarea {...p} rows={4} required minLength={5} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />}</Field><Button type="submit" busy={run.isPending}>{t('ابعت', 'Send')}</Button></form></Dialog>;
}
