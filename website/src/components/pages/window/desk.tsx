'use client';
import { useState, useSyncExternalStore } from 'react';
import { LeadForm, type LeadKind } from '../lead-form';
import { useT } from '@/lib/t';

const none = () => () => undefined, asked = (): string => new URLSearchParams(location.search).get('topic') ?? '';
/** Say what it is about first; the form then asks the right question. */
export function Desk() {
  const { t } = useT(), url = useSyncExternalStore(none, asked, () => ''), [own, set] = useState('');
  const topics: { id: string; name: string; kind: LeadKind; ask: string }[] = [{ id: 'question', name: t('سؤال', 'A question'), kind: 'contact', ask: t('عايز تعرف إيه؟', 'What would you like to know?') }, { id: 'problem', name: t('مشكلة', 'A problem'), kind: 'contact', ask: t('إيه اللي حصل؟ اكتب كود الطرد لو معاك.', 'What happened? Add the parcel code if you have it.') }, { id: 'enterprise', name: t('شركة كبيرة', 'A large company'), kind: 'enterprise', ask: t('بتبعتوا كام في اليوم، ومنين لفين؟', 'How many do you send a day, and between which areas?') }, { id: 'carrier', name: t('شركة شحن', 'A shipping company'), kind: 'carrier', ask: t('الزيادة بتحصل إمتى وفي أنهي مناطق؟', 'When and where do you overflow?') }, { id: 'point', name: t('محل عايز يبقى نقطة', 'A shop to be a point'), kind: 'point', ask: t('المحل فين، وبيفتح من كام لكام؟', 'Where is the shop, and when is it open?') }];
  const now = topics.find((x) => x.id === (own || url)) ?? topics[0]!;
  return (
    <div className="grid gap-6"><fieldset><legend className="mb-3 font-display text-2xl font-extrabold">{t('بخصوص إيه؟', 'What is it about?')}</legend><div className="flex flex-wrap gap-2">{topics.map((x) => <label key={x.id} className="inline-flex min-h-12 cursor-pointer items-center border-[3px] border-ink px-4 font-semibold has-checked:bg-mango has-checked:text-on-line has-focus-visible:outline-3 has-focus-visible:outline-offset-2"><input type="radio" name="topic" checked={x.id === now.id} onChange={() => set(x.id)} className="sr-only" />{x.name}</label>)}</div></fieldset>
      <LeadForm key={now.id} kind={now.kind} ask={now.ask} button={t('ابعت من الشباك', 'Pass it through')} preset={`[${now.id}]`} /></div>
  );
}
