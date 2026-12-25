'use client';
import { useState } from 'react';
import { Button, Dialog, Failed, Field, Loading, Panel, Tag } from '@/components/ui/kit';
import type { TrustLevel } from '@/engines/trust';
import { api } from '@/lib/api';
import { day, money, num } from '@/lib/format';
import { statusLabel, trustReason } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, useApi } from '@/lib/use-api';
import { PageHead } from '../shell';
import type { Home } from './types';

export function Trust() {
  const { l, t } = useT(), h = useApi<Home>('/me/commuter'), levels = useApi<{ items: TrustLevel[] }>('/trust-levels'), [id, setId] = useState<string | null>(null), [text, setText] = useState('');
  const appeal = useAction(() => api('POST', `/me/commuter/trust/${id}/appeal`, { text }), t('اعتراضك وصل، وحد مننا هيرد.', 'Appeal received. A person will answer.'), () => { setId(null); setText(''); });
  if (h.error) return <Failed error={h.error} />;
  if (!h.data || !levels.data) return <Loading />;
  const { trust } = h.data;
  return (
    <>
      <PageHead title={t(`إنت في المستوى ${num(trust.level.level, l)}`, `You are on level ${num(trust.level.level, l)}`)} lead={t('المستوى بييجي من التوثيق وتاريخ تسليمك بس. مش من شكلك ولا سكنك ولا إنت ولد ولا بنت.', 'Your level comes only from verification and delivery history. Never from your photo, your area or your gender.')} />
      <ol className="mb-8 grid gap-2">{[...levels.data.items].reverse().map((x) => { const on = x.level === trust.level.level; return <li key={x.level} className={`grid gap-x-6 gap-y-1 rounded-md p-4 sm:grid-cols-4 sm:items-center ${on ? 'bg-mango text-on-line' : x.level < trust.level.level ? 'bg-surface' : 'border-2 border-dashed border-grout'}`} style={{ marginInlineStart: `${(x.level - 1) * 3}%` }}><b className="font-display text-xl">{t(`المستوى ${num(x.level, l)}`, `Level ${num(x.level, l)}`)}</b><span>{t('قيمة الطرد لحد ', 'Parcel value to ')}<b>{money(x.maxParcelValue, l)}</b></span><span><b>{num(x.maxParcels, l)}</b>{t(' طرد مع بعض', ' parcels at once')}</span><span>{t('كاش لحد ', 'Cash to ')}<b>{money(x.maxCashHeld, l)}</b></span></li>; })}</ol>
      {trust.next ? <p className="mb-8 text-lg">{t(`فاضلك ${num(trust.next.pointsNeeded, l)} نقطة للمستوى الجاي.`, `${num(trust.next.pointsNeeded, l)} points to the next level.`)}</p> : null}
      <Panel title={t('كل تغيير وسببه', 'Every change and why')}><ul className="divide-y divide-grout">{trust.history.map((e) => <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5"><span className={e.reversed ? 'line-through' : ''}>{trustReason(e.reason, l)}<span className="block text-sm text-ink-muted">{day(e.at, l)}</span></span>{e.appealStatus ? <Tag>{statusLabel(e.appealStatus, l)}</Tag> : e.reason !== 'delivered_on_time' ? <Button tone="quiet" onClick={() => setId(e.id)}>{t('مش موافق؟', 'Disagree?')}</Button> : null}</li>)}</ul></Panel>
      <Dialog open={id !== null} onClose={() => setId(null)} title={t('اعترض على ده', 'Appeal this')}><form onSubmit={(e) => { e.preventDefault(); appeal.mutate(); }} className="grid gap-4"><Field label={t('إيه اللي حصل؟', 'What happened?')}>{(p) => <textarea {...p} rows={4} minLength={5} maxLength={1000} required value={text} onChange={(e) => setText(e.target.value)} />}</Field><Button type="submit" busy={appeal.isPending}>{t('ابعت', 'Send')}</Button></form></Dialog>
    </>
  );
}
