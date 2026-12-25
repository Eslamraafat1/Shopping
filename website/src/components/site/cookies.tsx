'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/kit';
import { useT } from '@/lib/t';
import { closeCookies, consent, saveConsent } from './consent';
import { To } from './go';

/** A paper ticket stub in the corner: read it, tear it, done. */
export default function Cookies() {
  const { l, t } = useT(), [measure, setMeasure] = useState(consent()?.measure ?? false), known = consent() !== null;
  return (
    <section aria-label={t('الكوكيز', 'Cookies')} className="ticket-edge fixed inset-x-3 bottom-[4.75rem] z-50 bg-mango p-5 text-on-line sm:inset-x-auto sm:start-6 sm:w-[25rem] lg:bottom-6">
      <h2 className="font-display text-xl font-extrabold">{t('كوكيز على قد اللازم', 'Only the cookies we need')}</h2>
      <p className="mt-1">{t('بنفتكر لغتك وشكل الموقع ودخولك. مفيش إعلانات ولا متابعة.', 'We remember your language, your theme and your sign-in. No adverts, no tracking.')} <To href="/privacy" l={l} className="font-semibold underline underline-offset-4">{t('التفاصيل', 'Details')}</To></p>
      <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 font-semibold"><input type="checkbox" checked={measure} onChange={(e) => setMeasure(e.target.checked)} className="size-6 accent-[#2b0f25]" />{t('اسمحوا بقياس الزيارات لو ضفتوه بعدين', 'Allow visit counting if you add it later')}</label>
      <div className="mt-3 flex flex-wrap gap-2"><Button onClick={() => saveConsent({ measure })} className="bg-[#2b0f25] text-white">{t('احفظ', 'Save')}</Button>{known ? <Button tone="quiet" onClick={closeCookies} className="text-on-line">{t('اقفل', 'Close')}</Button> : <Button tone="quiet" onClick={() => saveConsent({ measure: false })} className="text-on-line">{t('الضروري بس', 'Essential only')}</Button>}</div>
    </section>
  );
}
