import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import type { Member, Network } from '@/api/types';
import { useCompany } from '@/features/company';
import { api } from '@/lib/api';
import { money, num, percent } from '@/lib/format';
import { statusLabel } from '@/lib/labels';
import { useAction, useApi } from '@/lib/query';
import { toMinor } from '@/lib/rtl';
import { copyText, shareText } from '@/lib/share';
import { useT } from '@/lib/t';
import { Button, Empty, Failed, Field, Loading, Note, Panel, Plate, Row, Section, Stepper, Switch } from '@/ui/kit';
import { Rail, Stop } from '@/ui/rail';
import { Screen } from '@/ui/screen';
import { Sheet } from '@/ui/sheet';
import { Code, Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

export default function MyNetwork() {
  const { l, t } = useT(), { c: k } = useTheme(), router = useRouter(), c = useCompany(), q = useApi<Network>(c ? `/companies/${c.id}/network` : null), [invite, setInvite] = useState(false), [one, setOne] = useState<Member | null>(null);
  const change = useAction((r: { id: string; v: object }) => api('PATCH', `/companies/${c?.id}/network/${r.id}`, r.v), t('اتحفظ', 'Saved'), () => setOne(null)), n = q.data?.networks[0], waiting = q.data?.members.filter((m) => m.status === 'requested') ?? [], mine = (q.data?.members.filter((m) => m.status !== 'requested') ?? []).sort((a, b) => Number(a.status === 'removed') - Number(b.status === 'removed') || a.priority - b.priority), can = c?.role !== 'staff', allowed = c?.data?.plan.can.network ?? true;
  return (
    <Screen root who="walkG" line={c?.line ?? 'sky'} title={t('شبكتي', 'My network')} lead={t('ناس بتثق فيهم، وإنت بتحدد دورهم.', 'People you trust, asked in the order you set.')} action={can && allowed ? <Button icon="add" onPress={() => setInvite(true)}>{t('ادعي ناس', 'Invite people')}</Button> : undefined}>
      {!q.data || !c ? (q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : <Loading />) : <>
        {allowed ? null : <Note>{t('شبكتك محفوظة، بس الأولوية والمجموعات والأجر الثابت واقفين لحد ما يبقى معاك باقة فيها شبكة خاصة. تقدر تجددها من الموقع.', 'Your network is saved, but priority, groups and fixed pay stop until you have a plan with a private network. You can renew on the website.')}</Note>}
        {waiting.length ? <Section title={t('طلبوا ينضموا', 'Asking to join')}>{waiting.map((m) => <Panel key={m.id}><View><Hx w="bold" size={21}>{m.firstName}</Hx><Tx color={k.inkMuted}>{t('الالتزام ', 'Reliability ')}{percent(m.reliabilityBp, l)}</Tx></View><View style={{ flexDirection: 'row', gap: 10 }}><Button small style={{ flex: 1 }} busy={change.isPending && change.variables?.id === m.id} onPress={() => change.mutate({ id: m.id, v: { status: 'approved' } })}>{t('ضمّه', 'Approve')}</Button><Button small tone="line" style={{ flex: 1 }} disabled={change.isPending} onPress={() => change.mutate({ id: m.id, v: { status: 'removed' } })}>{t('لأ', 'Decline')}</Button></View></Panel>)}</Section> : null}
        {mine.length === 0 ? <Empty who="standA" title={t('شبكتك لسه فاضية', 'Your network is empty')}>{t('ادعي حد بتتعامل معاه، وبعدها حدّد دوره في «مين يشيلها الأول؟».', 'Invite someone you already work with, then set their turn in “Who carries first?”.')}</Empty>
          : <Section title={n?.name ?? t('ناسك بالترتيب', 'Your people, in order')}><Rail>{mine.map((m, i) => { const off = m.status !== 'approved'; return <Stop key={m.id} first={i === 0} last={i === mine.length - 1} state={off ? 'next' : 'past'} color={k[c.line]}><View style={{ marginTop: -14 }}><Row title={`${m.firstName}${m.isOwnCourier ? t(' · مندوبك', ' · your courier') : ''}`} note={off ? statusLabel(m.status, l) : t(`شال لك ${num(m.carried, l)} · التزام ${percent(m.reliabilityBp, l)}${m.group ? ` · ${m.group}` : ''}`, `Carried ${num(m.carried, l)} for you · ${percent(m.reliabilityBp, l)} reliable${m.group ? ` · ${m.group}` : ''}`)} {...(can ? { onPress: () => setOne(m) } : {})} /></View></Stop>; })}</Rail></Section>}
        {n?.payoutOverride ? <Tx color={k.inkMuted}>{t(`أجر ناس شبكتك ثابت: ${money(n.payoutOverride, l)} للشحنة اللي حد منهم يوصّلها لوحده من أولها لآخرها.`, `People in your network earn a fixed ${money(n.payoutOverride, l)} for a parcel one of them carries the whole way.`)}</Tx> : null}
        {can ? <Button tone="line" icon="team" onPress={() => router.push('/overflow')}>{t('مين يشيلها الأول؟', 'Who carries first?')}</Button> : null}
        <Tx size={14} color={k.inkMuted}>{t('بتشوف الاسم الأول والالتزام بس. مشاويرهم وأرقامهم بتفضل ليهم.', 'You see a first name and reliability only. Their trips and numbers stay theirs.')}</Tx>
        <Invite open={invite} close={() => setInvite(false)} id={c.id} name={n?.name ?? c.data?.name ?? ''} pay={n?.payoutOverride ?? null} />
        <Sheet open={one !== null} onClose={() => setOne(null)} title={one?.firstName ?? ''}>{one ? <Edit key={one.id} m={one} busy={change.isPending} save={(v) => change.mutate({ id: one.id, v })} /> : null}</Sheet></>}
    </Screen>
  );
}
function Edit({ m, busy, save }: { m: Member; busy: boolean; save: (v: object) => void }) {
  const { l, t } = useT(), [priority, setPriority] = useState(m.priority), [own, setOwn] = useState(m.isOwnCourier), [group, setGroup] = useState(m.group ?? '');
  return <><Stepper label={t('الأولوية (الأقل بيتسأل الأول)', 'Priority (lower is asked first)')} min={0} max={100} value={priority} onChange={setPriority} text={num(priority, l)} /><Switch label={t('ده مندوب عندي', 'This is my own courier')} value={own} onChange={setOwn} /><Field label={t('المجموعة', 'Group')} hint={t('اختياري. لما تختارها في شحنة من الموقع، ناسها بيتسألوا قبل الباقي.', 'Optional. Pick it on a shipment on the website and its people are asked before the rest.')} value={group} onChangeText={setGroup} maxLength={40} /><Button busy={busy} onPress={() => save({ priority, isOwnCourier: own, group: group.trim() || null })}>{t('احفظ', 'Save')}</Button><Button tone={m.status === 'removed' ? 'line' : 'quiet'} disabled={busy} onPress={() => save({ status: m.status === 'removed' ? 'approved' : 'removed' })}>{m.status === 'removed' ? t('رجّعه الشبكة', 'Bring back') : t('شيله من الشبكة', 'Remove from the network')}</Button></>;
}
function Invite({ open, close, id, name, pay }: { open: boolean; close: () => void; id: string; name: string; pay: number | null }) {
  const { t } = useT(), [n, setN] = useState(name), [sum, setSum] = useState(pay ? String(pay / 100) : ''), [code, setCode] = useState(''), amount = sum.trim() ? toMinor(sum) : 0;
  const make = useAction(() => api<{ code: string }>('POST', `/companies/${id}/network/invite`, { name: n.trim(), ...(amount ? { payoutOverride: amount } : {}) }), undefined, (r) => setCode(r.code));
  return <Sheet open={open} onClose={() => { close(); setCode(''); }} title={t('كود دعوة', 'Invitation code')}>{code ? <><Plate color="#ffa91f" ink="#2b0f25"><View style={{ alignItems: 'center' }}><Code size={38} color="#2b0f25">{code}</Code></View></Plate><Tx>{t('ابعته للناس اللي عايزهم. بيكتبوه في «حسابي»، وإنت بتوافق على كل واحد. الكود مابيظهرش تاني، والكود القديم وقف.', 'Send it to the people you want. They enter it under “My account” and you approve each one. It is not shown again, and the old code has stopped working.')}</Tx><Button icon="share" onPress={() => void shareText(code, t('الكود اتنسخ', 'Code copied'))}>{t('ابعته', 'Send it')}</Button><Button tone="line" icon="copy" onPress={() => void copyText(code, t('الكود اتنسخ', 'Code copied'))}>{t('انسخ الكود', 'Copy the code')}</Button></>
    : <><Field label={t('اسم الشبكة', 'Network name')} value={n} onChangeText={setN} maxLength={60} /><Field label={t('أجر ثابت للشحنة بالجنيه', 'Fixed pay for each parcel, EGP')} hint={t('سيبه فاضي عشان نمشي بسعر المنصة.', 'Leave empty to use the platform price.')} keyboardType="decimal-pad" value={sum} onChangeText={setSum} error={amount === null || amount > 100_000 ? t('راجع المبلغ.', 'Check the amount.') : undefined} /><Tx>{t('الكود الجديد بيوقّف القديم.', 'A new code stops the old one.')}</Tx><Button busy={make.isPending} disabled={!n.trim() || amount === null || amount > 100_000} onPress={() => make.mutate()}>{t('اعمل كود جديد', 'Create a new code')}</Button></>}</Sheet>;
}
