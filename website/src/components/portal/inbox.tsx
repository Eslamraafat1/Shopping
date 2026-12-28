'use client';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Icon } from '@/components/ui/icon';
import { Button, Empty, Failed, Loading, Panel } from '@/components/ui/kit';
import { Link, usePathname } from '@/i18n/navigation';
import { api } from '@/lib/api';
import { when } from '@/lib/format';
import { noticeWords } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, useApi } from '@/lib/use-api';
import { PageHead } from './shell';

export type Notice = { id: string; kind: string; data: Record<string, string | number>; readAt: string | null; createdAt: string };
type Talk = { id: string; kind: 'support' | 'shipment'; subject: string | null; about: string | null; last: string | null; createdAt: string };
type Chat = { items: { id: string; body: string; mine: boolean; at: string }[] };
/** Each notice opens the screen where something can be done about it. */
function pathOf(n: Notice, base: string): string {
  const firm = base === '/carrier' ? base : '/company';
  if (n.kind === 'message') return `${base}/inbox?c=${n.data.conversationId}`;
  if (n.kind === 'matched' || n.kind === 'handover_failed') return `${firm}/shipments/${n.data.shipmentId}`;
  if (n.kind.startsWith('seals') || n.kind === 'company_verified') return `${firm}/settings`;
  if (n.kind === 'plan_ended') return `${firm}/plan`;
  if (n.kind.startsWith('verification')) return '/me/account';
  if (n.kind.startsWith('appeal') || n.kind === 'trust_lowered') return '/me/trust';
  return '/me';
}
export function Inbox() {
  const { l, t } = useT(), base = usePathname().replace(/\/inbox.*$/, ''), open = useSearchParams().get('c');
  const q = useApi<{ items: Notice[] }>('/me/notifications'), talks = useApi<{ items: Talk[] }>('/conversations'), [text, setText] = useState('');
  const read = useAction(() => api('POST', '/me/notifications/read')), ask = useAction(() => api('POST', '/conversations', { kind: 'support', body: text }), t('رسالتك وصلت الدعم', 'Support has your message'), () => setText(''));
  if (q.error ?? talks.error) return <Failed error={q.error ?? talks.error} />;
  if (!q.data || !talks.data) return <Loading />;
  const name = (c: Talk): string => (c.kind === 'support' ? c.subject ?? t('الدعم', 'Support') : c.about ?? t('عن طرد', 'About a parcel'));
  const now = talks.data.items.find((c) => c.id === open);
  return (
    <>
      <PageHead title={t('الرسايل والإشعارات', 'Messages and notices')}>{q.data.items.some((n) => !n.readAt) ? <Button tone="line" icon="check" busy={read.isPending} onClick={() => read.mutate()}>{t('شفتها كلها', 'I have seen them all')}</Button> : null}</PageHead>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Panel title={t('الإشعارات', 'Notices')} line="mango">
          {q.data.items.length === 0 ? <Empty title={t('كله هادي', 'All quiet')}>{t('أي حاجة تهمك هتلاقيها هنا.', 'Anything that matters will be here.')}</Empty> : <ul className="divide-y divide-grout">{q.data.items.map((n) => { const [title, body] = noticeWords[n.kind]?.[l] ?? [t('تحديث جديد', 'An update'), '']; return (
            <li key={n.id}><Link href={pathOf(n, base)} className="flex min-h-11 gap-3 py-3 hover:bg-grout/30"><span aria-hidden className={`mt-1.5 size-4 shrink-0 rounded-full border-[3px] ${n.readAt ? 'border-grout' : 'border-ink bg-mango'}`} /><span className="min-w-0 flex-1"><b className={n.readAt ? 'font-medium' : ''}>{n.readAt ? null : <span className="sr-only">{t('جديد: ', 'New: ')}</span>}{title}</b><span className="block text-sm text-ink-muted">{body}</span></span><time dateTime={n.createdAt} className="shrink-0 text-sm text-ink-muted">{when(n.createdAt, l)}</time></Link></li>); })}</ul>}
        </Panel>
        <div className="grid gap-6">
          {open ? <Thread key={open} id={open} title={now ? name(now) : t('المحادثة', 'Conversation')} back={`${base}/inbox`} /> : null}
          <Panel title={t('المحادثات', 'Conversations')}>
            {talks.data.items.length === 0 ? <p className="text-ink-muted">{t('لسه مفيش. الرسايل عن الطرود وردود الدعم بتيجي هنا.', 'None yet. Messages about parcels and answers from support appear here.')}</p> : <ul className="divide-y divide-grout">{talks.data.items.map((c) => <li key={c.id}><Link href={`${base}/inbox?c=${c.id}`} aria-current={c.id === open ? 'true' : undefined} className={`flex min-h-11 items-center gap-3 px-2 py-3 hover:bg-grout/30 ${c.id === open ? 'bg-grout/50' : ''}`}><Icon name={c.kind === 'support' ? 'message' : 'parcel'} className="size-5 shrink-0" /><span className="min-w-0"><b className="block truncate">{name(c)}</b><span className="block truncate text-sm text-ink-muted">{c.last}</span></span></Link></li>)}</ul>}
          </Panel>
          <Panel title={t('اكتب للدعم', 'Write to support')}><form onSubmit={(e) => { e.preventDefault(); ask.mutate(); }} className="grid gap-3"><textarea aria-label={t('رسالتك للدعم', 'Your message to support')} value={text} onChange={(e) => setText(e.target.value)} required rows={3} maxLength={2000} className="w-full rounded-md border-2 border-grout bg-surface p-3" /><Button type="submit" className="justify-self-start" busy={ask.isPending}>{t('ابعت', 'Send')}</Button></form></Panel>
        </div>
      </div>
    </>
  );
}
function Thread({ id, title, back }: { id: string; title: string; back: string }) {
  const { l, t } = useT(), c = useApi<Chat>(`/conversations/${id}`, 15_000), [text, setText] = useState('');
  const send = useAction(() => api('POST', `/conversations/${id}`, { body: text }), undefined, () => setText(''));
  return (
    <Panel title={title} line="sky">
      {c.error ? <Failed error={c.error} /> : !c.data ? <Loading rows={2} /> : <>
        <ol aria-live="polite" className="mb-5 grid max-h-[60vh] gap-3 overflow-y-auto">{c.data.items.map((m) => <li key={m.id} className={`max-w-[85%] whitespace-pre-wrap rounded-md p-3 ${m.mine ? 'ms-auto bg-aubergine text-on-aubergine' : 'bg-bg'}`}><span className="sr-only">{m.mine ? t('إنت: ', 'You: ') : t('هما: ', 'Them: ')}</span>{m.body}<span className="block text-xs opacity-80">{when(m.at, l)}</span></li>)}</ol>
        <form onSubmit={(e) => { e.preventDefault(); send.mutate(); }} className="flex gap-2"><label className="flex-1"><span className="sr-only">{t('ردّك', 'Your reply')}</span><input value={text} onChange={(e) => setText(e.target.value)} required maxLength={2000} placeholder={t('اكتب ردّك', 'Write a reply')} className="min-h-11 w-full rounded-md border-2 border-grout bg-surface px-3" /></label><Button type="submit" busy={send.isPending}>{t('ابعت', 'Send')}</Button></form></>}
      <Link href={back} className="mt-4 inline-block underline">{t('اقفل المحادثة', 'Close the conversation')}</Link>
    </Panel>
  );
}
