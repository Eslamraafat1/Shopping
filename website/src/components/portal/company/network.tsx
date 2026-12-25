'use client';
import { useState } from 'react';
import { Form } from '@/components/ui/form';
import { Button, CopyButton, Dialog, Empty, Failed, Loading, Panel, Tag } from '@/components/ui/kit';
import { Table } from '@/components/ui/table';
import { api } from '@/lib/api';
import { money, num, percent } from '@/lib/format';
import { statusLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, useApi } from '@/lib/use-api';
import { useCompany } from '../context';
import { PageHead } from '../shell';
import type { Network as Data, Profile } from './types';

export function Network() {
  const { l, t } = useT(), c = useCompany(), q = useApi<Data>(`/companies/${c.id}/network`), [invite, setInvite] = useState(false), [code, setCode] = useState(''), [one, setOne] = useState<Data['members'][number] | null>(null);
  const make = useAction((v: Record<string, unknown>) => api<{ code: string }>('POST', `/companies/${c.id}/network/invite`, { name: v.name, ...(v.payoutOverride ? { payoutOverride: v.payoutOverride } : {}) }), undefined, (r) => setCode(r.code));
  const change = useAction((r: { id: string; v: object }) => api('PATCH', `/companies/${c.id}/network/${r.id}`, r.v), t('اتحفظ', 'Saved'), () => setOne(null));
  if (q.error) return <Failed error={q.error} />;
  if (!q.data) return <Loading />;
  const n = q.data.networks[0], waiting = q.data.members.filter((m) => m.status === 'requested'), mine = q.data.members.filter((m) => m.status !== 'requested');
  return (
    <>
      <PageHead title={n?.name ?? t('شبكتك الخاصة', 'Your private network')} lead={t('ناس إنت اخترتهم وبتثق فيهم. بنعرض شحناتك عليهم الأول. بتشوف الاسم الأول والالتزام بس، ومشاويرهم وأرقامهم بتفضل ليهم.', 'People you chose and trust; your parcels are offered to them first. You see a first name and reliability only. Their trips and numbers stay theirs.')}><Button icon="add" onClick={() => { setCode(''); setInvite(true); }}>{t('ادعي ناس', 'Invite people')}</Button></PageHead>
      {waiting.length ? <Panel title={t('طلبوا ينضموا', 'Asking to join')} line="mango" className="mb-6"><ul className="divide-y divide-grout">{waiting.map((m) => <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span><b>{m.firstName}</b><span className="block text-sm text-ink-muted">{t('الالتزام ', 'Reliability ')}{percent(m.reliabilityBp, l)}</span></span><span className="flex gap-2"><Button busy={change.isPending} onClick={() => change.mutate({ id: m.id, v: { status: 'approved' } })}>{t('ضمّه', 'Approve')}</Button><Button tone="line" busy={change.isPending} onClick={() => change.mutate({ id: m.id, v: { status: 'removed' } })}>{t('لأ', 'Decline')}</Button></span></li>)}</ul></Panel> : null}
      <Table label={t('ناس الشبكة', 'Network members')} rows={mine} id={(m) => m.id} search={(m) => `${m.firstName} ${m.group ?? ''}`} empty={<Empty title={t('شبكتك لسه فاضية', 'Your network is empty')}>{t('ادعي حد بتتعامل معاه، وأول شحنة هتروحله الأول.', 'Invite someone you already work with; your next parcel goes to them first.')}</Empty>} columns={[{ key: 'n', head: t('الاسم', 'Name'), cell: (m) => <>{m.firstName} {m.isOwnCourier ? <Tag>{t('مندوبك', 'Your courier')}</Tag> : null}</>, sort: (m) => m.firstName }, { key: 'g', head: t('المجموعة', 'Group'), cell: (m) => m.group ?? '—', sort: (m) => m.group ?? '' }, { key: 'p', head: t('الأولوية', 'Priority'), end: true, cell: (m) => num(m.priority, l), sort: (m) => m.priority }, { key: 'c', head: t('وصّلك', 'Carried for you'), end: true, cell: (m) => num(m.carried, l), sort: (m) => m.carried }, { key: 'r', head: t('الالتزام', 'Reliability'), end: true, cell: (m) => percent(m.reliabilityBp, l), sort: (m) => m.reliabilityBp }, { key: 's', head: t('الحالة', 'Status'), cell: (m) => <Tag tone={m.status === 'approved' ? 'ok' : 'plain'}>{statusLabel(m.status, l)}</Tag> }, { key: 'x', head: '', end: true, cell: (m) => <Button tone="line" onClick={() => setOne(m)}>{t('عدّل', 'Edit')}</Button> }]} />
      {n?.payoutOverride ? <p className="mt-4 text-ink-muted">{t(`أجر ناس شبكتك ثابت: ${money(n.payoutOverride, l)} للشحنة.`, `People in your network earn a fixed ${money(n.payoutOverride, l)} a parcel.`)}</p> : null}
      <Dialog open={invite} onClose={() => setInvite(false)} title={t('كود دعوة', 'Invitation code')}>{code ? <div className="grid justify-items-center gap-4 text-center"><output dir="ltr" className="rounded-md bg-mango px-6 py-4 font-mono text-4xl font-bold tracking-widest text-on-line">{code}</output><p>{t('ابعته للناس اللي عايزهم. بيكتبوه في «حسابي»، وإنت بتوافق على كل واحد. الكود مابيظهرش تاني، والكود القديم وقف.', 'Send it to the people you want. They enter it under “My account” and you approve each one. It is not shown again, and the old code has stopped working.')}</p><CopyButton value={code} label={t('انسخ الكود', 'Copy the code')} /></div> : <Form columns={1} busy={make.isPending} submit={t('اعمل كود جديد', 'Create a new code')} value={{ name: n?.name ?? c.name, payoutOverride: n?.payoutOverride ?? null }} fields={[{ name: 'name', ar: 'اسم الشبكة', en: 'Network name', max: 60 }, { name: 'payoutOverride', ar: 'أجر ثابت للشحنة', en: 'Fixed pay for each parcel', type: 'money', optional: true, max: 1000, hint: t('سيبه فاضي عشان نمشي بسعر المنصة.', 'Leave empty to use the platform price.') }]} onSubmit={(v) => make.mutate(v)} />}</Dialog>
      <Dialog open={one !== null} onClose={() => setOne(null)} title={one?.firstName ?? ''}>{one ? <div className="grid gap-5"><Form columns={1} busy={change.isPending} submit={t('احفظ', 'Save')} value={one} fields={[{ name: 'group', ar: 'المجموعة', en: 'Group', max: 40, optional: true }, { name: 'priority', ar: 'الأولوية (الأقل بيتسأل الأول)', en: 'Priority (lower is asked first)', type: 'number', min: 0, max: 100 }, { name: 'isOwnCourier', ar: 'ده مندوب عندي', en: 'This is my own courier', type: 'bool' }]} onSubmit={(v) => change.mutate({ id: one.id, v })} /><Button tone="bad" className="justify-self-start" busy={change.isPending} onClick={() => change.mutate({ id: one.id, v: { status: one.status === 'removed' ? 'approved' : 'removed' } })}>{one.status === 'removed' ? t('رجّعه الشبكة', 'Bring back') : t('شيله من الشبكة', 'Remove from the network')}</Button></div> : null}</Dialog>
    </>
  );
}
type Rules = Profile['settings'];
export function Overflow() { const c = useCompany(), q = useApi<Profile>(`/companies/${c.id}`); return q.error ? <Failed error={q.error} /> : !q.data ? <Loading /> : <RulesForm key={q.dataUpdatedAt} start={q.data.settings} />; }
function RulesForm({ start }: { start: Rules }) {
  const { l, t } = useT(), c = useCompany(), [r, set] = useState(start), save = useAction(() => api('PUT', `/companies/${c.id}/settings`, r), t('القواعد اشتغلت على الشحنات الجاية', 'The rules apply to your next parcels'));
  const modes = [['open', t('الشبكة المفتوحة', 'Open network'), t('أي حد موثّق ومشواره مناسب.', 'Anyone verified whose trip fits.')], ['private_then_open', t('شبكتي الأول', 'My network first'), t('ناسك الأول، ولو محدش قدر نفتحها للكل.', 'Your people first, then everyone if nobody can.')], ['private', t('شبكتي بس', 'My network only'), t('محدش برّه شبكتك هيشوفها، حتى لو اتأخرت.', 'Nobody outside sees it, even if it waits longer.')]] as const;
  const steps = [...(r.ownCouriersFirst ? [t('مناديبك', 'Your couriers')] : []), ...(r.networkMode !== 'open' ? [t('شبكتك', 'Your network')] : []), ...(r.networkMode !== 'private' ? [t('شبكة بالمرّة', 'The Belmarra network')] : [])];
  return (
    <>
      <PageHead title={t('مين يشيلها الأول؟', 'Who carries first?')} lead={t('إنت اللي بتقرر الترتيب، وإحنا بنغطّي الباقي باسمك.', 'You set the order; we cover the rest under your name.')} />
      <div className="mb-8 overflow-x-auto rounded-md bg-pistachio p-6 text-on-line"><ol className="flex min-w-max items-center">{steps.map((s, i) => <li key={s} className="flex items-center">{i > 0 ? <span className="mx-2 grid w-32 justify-items-center text-sm font-semibold"><span>{t(`بعد ${num(r.overflowAfterMin, l)} دقيقة`, `after ${num(r.overflowAfterMin, l)} min`)}</span><span className="h-2.5 w-full rounded-full bg-on-line" /></span> : null}<span className="grid justify-items-center gap-2"><span className="grid size-14 place-items-center rounded-full border-[6px] border-on-line bg-surface"><span className="size-5 rounded-full bg-mango" /></span><b>{s}</b></span></li>)}</ol></div>
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="grid max-w-3xl gap-6">
        <fieldset className="grid gap-3"><legend className="mb-2 text-xl font-bold">{t('تتعرض على مين؟', 'Who is asked?')}</legend>{modes.map(([v, name, note]) => <label key={v} className={`flex cursor-pointer items-start gap-3 rounded-md border-2 bg-surface p-4 ${r.networkMode === v ? 'border-ink' : 'border-grout'}`}><input type="radio" name="mode" checked={r.networkMode === v} onChange={() => set({ ...r, networkMode: v })} className="mt-1.5 size-5 accent-(--aubergine)" /><span><b>{name}</b><span className="block text-ink-muted">{note}</span></span></label>)}</fieldset>
        <label className="flex items-center gap-3 font-semibold"><input type="checkbox" checked={r.ownCouriersFirst} onChange={(e) => set({ ...r, ownCouriersFirst: e.target.checked })} className="size-5 accent-(--aubergine)" />{t('مناديبي أنا قبل أي حد', 'My own couriers before anyone else')}</label>
        <label className="grid gap-2"><span className="flex justify-between"><b>{t('نستنى قد إيه قبل ما نوسّع؟', 'How long before asking more people?')}</b><output className="font-display text-xl font-bold">{t(`${num(r.overflowAfterMin, l)} دقيقة`, `${num(r.overflowAfterMin, l)} min`)}</output></span><input type="range" min={0} max={240} step={5} value={r.overflowAfterMin} onChange={(e) => set({ ...r, overflowAfterMin: Number(e.target.value) })} className="accent-(--aubergine)" /></label>
        <Button type="submit" className="justify-self-start" busy={save.isPending}>{t('احفظ القواعد', 'Save the rules')}</Button>
      </form>
    </>
  );
}
