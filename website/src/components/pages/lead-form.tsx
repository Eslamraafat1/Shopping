'use client';
import { useId, useState, type FormEvent } from 'react';
import { Button, inputClass } from '@/components/ui/kit';
import { api, ApiError } from '@/lib/api';
import { useT } from '@/lib/t';

export type LeadKind = 'contact' | 'enterprise' | 'carrier' | 'point';
/** One enquiry form for the whole site. It is saved in the database and answered from the admin portal. */
export function LeadForm({ kind, button, ask, onSent, preset }: { kind: LeadKind; button: string; ask: string; onSent?: () => void; preset?: string }) {
  const { l, t } = useT(), id = useId(), [state, set] = useState<'idle' | 'busy' | 'done'>('idle'), [error, fail] = useState('');
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? '').trim(), way = v('reach'), mail = way.includes('@');
    if (!way) { fail(t('اكتب إيميلك أو موبايلك عشان نعرف نرد.', 'Add an email or a phone number so we can answer.')); return; }
    set('busy'); fail('');
    try { await api('POST', '/leads', { kind, locale: l, website: v('website'), ...(v('name') ? { name: v('name') } : {}), ...(mail ? { email: way } : { phone: way }), ...(v('message') || preset ? { message: [preset, v('message')].filter(Boolean).join('\n') } : {}) }); set('done'); onSent?.(); }
    catch (x) { set('idle'); fail(x instanceof ApiError && x.code === 'too_many_requests' ? t('بعت كتير في وقت قصير. جرّب بعد عشر دقايق.', 'Too many messages in a short time. Try again in ten minutes.') : x instanceof ApiError && x.code === 'invalid' ? t('الإيميل أو الرقم مش مظبوط. راجعه كده.', 'That email or number does not look right. Please check it.') : t('ما اتبعتش. النت أو السيرفر، جرّب تاني.', 'It did not go through. Please try again.')); }
  };
  if (state === 'done') return <p role="status" className="border-t-[10px] border-current py-6 font-display text-3xl font-extrabold leading-snug">{t('وصلنا كلامك. هنرد عليك في أقرب وقت شغل.', 'We have it. You will hear from us in working hours.')}</p>;
  return (
    <form onSubmit={(e) => void send(e)} noValidate className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2"><div className="grid gap-1.5"><label htmlFor={`${id}-n`} className="font-semibold">{t('اسمك', 'Your name')}</label><input id={`${id}-n`} name="name" autoComplete="name" maxLength={80} className={inputClass} /></div><div className="grid gap-1.5"><label htmlFor={`${id}-r`} className="font-semibold">{t('إيميل أو موبايل', 'Email or phone')}</label><input id={`${id}-r`} name="reach" required maxLength={160} dir="ltr" autoComplete="email" aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} className={`${inputClass} rtl:text-end`} /></div></div>
      <div className="grid gap-1.5"><label htmlFor={`${id}-m`} className="font-semibold">{ask}</label><textarea id={`${id}-m`} name="message" rows={4} maxLength={2800} className={inputClass} /></div>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -z-10 size-0 opacity-0" />
      {error ? <p id={`${id}-e`} role="alert" className="border-s-8 border-bad bg-surface px-3 py-2 font-semibold text-ink">{error}</p> : null}
      <div><Button type="submit" busy={state === 'busy'} className="min-h-14 px-8 text-xl">{button}</Button></div>
    </form>
  );
}
