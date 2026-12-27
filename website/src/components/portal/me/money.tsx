'use client';
import { useState } from 'react';
import { Button, Empty, Failed, Field, Loading, Panel } from '@/components/ui/kit';
import { api } from '@/lib/api';
import { money, when } from '@/lib/format';
import { ledgerLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, useApi } from '@/lib/use-api';
import { PageHead } from '../shell';
import type { Home } from './types';

export function Money() {
  const { l, t } = useT(), h = useApi<Home>('/me/commuter'), [sum, setSum] = useState(''), [key, setKey] = useState(() => crypto.randomUUID());
  const ask = useAction(() => api('POST', '/me/commuter/payouts', { amount: Math.round(Number(sum) * 100) }, key), t('طلبك وصل. الحسابات هتحوّله.', 'Request received. Finance will send it.'), () => { setSum(''); setKey(crypto.randomUUID()); });
  if (h.error) return <Failed error={h.error} />;
  if (!h.data) return <Loading />;
  const d = h.data;
  return (
    <>
      <PageHead title={t('فلوسي', 'My money')} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel line="mango"><p className="text-ink-muted">{t('كسبته وجاهز', 'Earned and ready')}</p><p className="font-display text-6xl font-extrabold">{money(d.earned, l)}</p>
          <form onSubmit={(e) => { e.preventDefault(); ask.mutate(); }} className="mt-5 flex flex-wrap items-end gap-3"><Field label={t('حوّلّي', 'Send me')} className="min-w-40 flex-1">{(p) => <input {...p} type="number" min={Math.min(d.earned, 1000) / 100} max={d.earned / 100} step="0.01" value={sum} onChange={(e) => setSum(e.target.value)} required placeholder={t('بالجنيه', 'EGP')} />}</Field><Button type="submit" busy={ask.isPending} disabled={d.earned <= 0}>{t('اطلب التحويل', 'Request it')}</Button></form><p className="mt-2 text-sm text-ink-muted">{d.earned > 0 && d.earned < 1000 ? t('رصيدك أقل من ١٠ جنيه، فبيتحوّل كله مرة واحدة.', 'You have less than EGP 10, so it is sent in one go.') : t('أقل تحويل ١٠ جنيه، أو رصيدك كله لو أقل.', 'The smallest payout is EGP 10, or your whole balance if it is less.')}</p></Panel>
        <Panel line="bad"><p className="text-ink-muted">{t('كاش معاك مش بتاعك', 'Cash you hold for others')}</p><p className="font-display text-6xl font-extrabold">{money(d.cashHeld, l)}</p><p className="mt-3">{t(`تقدر تشيل لحد ${money(d.trust.level.maxCashHeld, l)} في مستواك. سلّمه لفريق الحسابات عندنا، وهيتشال من هنا أول ما يأكدوا إنه وصل.`, `Your level allows up to ${money(d.trust.level.maxCashHeld, l)}. Hand it to our finance team; it leaves this balance when they confirm they have it.`)}</p></Panel>
        <Panel className="lg:col-span-2" title={t('كشف الحساب', 'Statement')}>{d.statement.length === 0 ? <Empty title={t('أول طرد هيظهر هنا', 'Your first parcel will show here')} /> : <ul className="divide-y divide-grout">{d.statement.map((e) => <li key={e.id} className="flex justify-between gap-4 py-2.5"><span>{ledgerLabel(e.kind, l)}<span className="block text-sm text-ink-muted">{when(e.createdAt, l)}</span></span><b className={`tabular-nums ${e.amount > 0 ? 'text-ok' : ''}`} dir="ltr">{e.amount > 0 ? '+' : ''}{money(e.amount, l)}</b></li>)}</ul>}</Panel>
      </div>
    </>
  );
}
