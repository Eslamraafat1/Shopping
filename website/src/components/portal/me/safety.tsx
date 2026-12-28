'use client';
import { useState } from 'react';
import { Button, Choice, Failed, Field, Loading, Panel } from '@/components/ui/kit';
import { api } from '@/lib/api';
import { useT } from '@/lib/t';
import { useAction, useApi } from '@/lib/use-api';
import { PageHead } from '../shell';
import type { Home } from './types';

export function Safety() {
  const { t } = useT(), h = useApi<Home>('/me/commuter'), [text, setText] = useState('');
  const pause = useAction((paused: boolean) => api('POST', '/me/pause', { paused }), t('تمام', 'Done'));
  const where = useAction((publicPointsOnly: boolean) => api('PUT', '/me/commuter/pickups', { publicPointsOnly }), t('اتحفظ', 'Saved'));
  const report = useAction(() => api('POST', '/me/safety', { details: text }), t('وصلنا بلاغك. إحنا ماكلمناش الطوارئ.', 'We have your report. We have not called emergency services.'), () => setText(''));
  const blocks = useApi<{ items: { kind: 'user' | 'company'; id: string; name: string | null; at: string }[] }>('/me/blocks'), free = useAction((x: { kind: string; id: string }) => api('DELETE', '/me/blocks', { kind: x.kind, id: x.id }), t('اتفك الحظر', 'Unblocked'));
  if (h.error) return <Failed error={h.error} />;
  if (!h.data) return <Loading />;
  const off = h.data.preferences?.paused ?? false;
  return (
    <>
      <PageHead title={t('إنت أهم من الطرد', 'You matter more than the parcel')} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel line="bad" title={t('في خطر دلوقتي؟', 'In danger right now?')}><p>{t('كلّم الطوارئ بنفسك. التطبيق مش بيكلمهم بدالك.', 'Call emergency services yourself. The platform does not call them for you.')}</p><div className="mt-4 flex flex-wrap gap-3"><a href="tel:122" className="inline-flex min-h-14 items-center rounded-md bg-bad px-6 font-display text-xl font-bold text-surface">{t('الشرطة ١٢٢', 'Police 122')}</a><a href="tel:123" className="inline-flex min-h-14 items-center rounded-md border-2 border-bad px-6 font-display text-xl font-bold text-bad">{t('الإسعاف ١٢٣', 'Ambulance 123')}</a></div></Panel>
        <Panel title={off ? t('كل حاجة واقفة', 'Everything is paused') : t('وقّف كل حاجة', 'Stop everything')}><p>{t('بضغطة واحدة كل مشاويرك بتقف ومابيوصلكش أي عروض. من غير ما تمسح حاجة.', 'One press pauses every trip and every offer. Nothing is deleted.')}</p><Button className="mt-4" tone={off ? 'primary' : 'line'} icon={off ? 'play' : 'pause'} busy={pause.isPending} onClick={() => pause.mutate(!off)}>{off ? t('ارجع اشتغل', 'Resume') : t('وقّف', 'Pause')}</Button></Panel>
        <Panel className="lg:col-span-2" title={t('تستلم الطرود منين؟', 'Where will you collect parcels?')}><p className="mb-4">{t('النقط العامة هي الأساس. لو وافقت على العناوين، هتشوف كمان طرود بتتاخد من محل أو ورشة الشركة، وهتعرف ده قبل ما توافق.', 'Public points are the rule. If you agree to addresses, you will also see parcels collected from a company’s shop or workshop, and you will know that before you accept.')}</p><Choice label={t('اختيارك', 'Your choice')} value={h.data.publicPointsOnly ? 'points' : 'both'} onChange={(v) => where.mutate(v === 'points')} options={[['points', t('نقط عامة بس', 'Public points only')], ['both', t('نقط وعناوين شركات', 'Points and company addresses')]]} /></Panel>
        {blocks.data?.items.length ? <Panel className="lg:col-span-2" title={t('اللي حظرتهم', 'Who you blocked')}><p className="mb-2 text-ink-muted">{t('مش هيوصلك عروض منهم.', 'You get no offers from them.')}</p><ul className="divide-y divide-grout">{blocks.data.items.map((b) => <li key={`${b.kind}${b.id}`} className="flex items-center justify-between gap-3 py-2.5"><b>{b.name ?? t('حساب اتمسح', 'A deleted account')}</b><Button tone="line" busy={free.isPending && free.variables?.id === b.id} onClick={() => free.mutate(b)}>{t('فك الحظر', 'Unblock')}</Button></li>)}</ul></Panel> : null}
        <Panel className="lg:col-span-2" title={t('قولنا على حاجة ضايقتك', 'Tell us about something that worried you')}><form onSubmit={(e) => { e.preventDefault(); report.mutate(); }} className="grid gap-4"><Field label={t('إيه اللي حصل؟', 'What happened?')} hint={t('حد من الفريق هيقراه. ده مش بديل للطوارئ.', 'A person on the team reads this. It does not replace emergency services.')}>{(p) => <textarea {...p} rows={4} minLength={3} maxLength={1000} required value={text} onChange={(e) => setText(e.target.value)} />}</Field><Button type="submit" className="justify-self-start" busy={report.isPending}>{t('ابعت', 'Send')}</Button></form></Panel>
      </div>
    </>
  );
}
