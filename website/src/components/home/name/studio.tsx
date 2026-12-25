'use client';
import { useDeferredValue, useId, useState } from 'react';
import { errorText } from '@/components/ui/kit';
import { api } from '@/lib/api';
import { inkOn } from '@/lib/color';
import { leave } from '@/lib/leave';
import { useT } from '@/lib/t';
import { note, useVisit } from '../visit';
import { BrandScene, paints, swatchName } from './scene';

/** The headline is the input: what is typed there is on the tape, the page, the seal and the van in the same instant. */
export default function Studio() {
  const { l, t } = useT(), id = useId(), v = useVisit(), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const typed = v.brand ?? '', colour = v.colour ?? paints[0], name = typed.trim() || t('اسم برانداك', 'Your brand'), shown = useDeferredValue(name), on = inkOn(colour);
  const start = async () => {
    if (typed.trim().length < 2) { setError(t('اكتب اسم من حرفين على الأقل، وبعدها نكمّل بيه.', 'Type a name of at least two letters, then we carry it on.')); document.getElementById(id)?.focus(); return; }
    setBusy(true); setError('');
    try { const r = await api<{ token: string }>('POST', '/drafts', { kind: 'brand', data: { name: typed.trim(), color: colour } }); leave(`/${l}/sign-in?join=company&draft=${r.token}`); } catch (e) { setError(errorText(e, l)); setBusy(false); }
  };
  return (
    <div className="overflow-hidden transition-colors duration-300" style={{ background: colour, color: on }}>
      <div className="px-4 pt-14 md:px-10 md:pt-20">
        <label htmlFor={id} className="block font-display text-2xl font-bold md:text-4xl">{t('شبكة شحن باسم', 'A shipping network called')}</label>
        <input id={id} value={typed} maxLength={24} autoComplete="organization" placeholder={t('اسم برانداك', 'Your brand')} onChange={(e) => { note({ brand: e.target.value, colour }); setError(''); }} aria-describedby={error ? `${id}-e` : undefined} aria-invalid={!!error} className="mt-1 block w-full border-b-8 border-current bg-transparent font-display text-[clamp(3rem,10.5vw,10rem)] font-extrabold leading-[1.35] caret-[var(--mango)] outline-none placeholder:text-current placeholder:opacity-100 focus-visible:border-mango" />
        <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-4">
          <fieldset className="flex flex-wrap items-center gap-2"><legend className="sr-only">{t('لون البراند', 'Brand colour')}</legend>
            {paints.map((c) => <button key={c} type="button" aria-pressed={c === colour} aria-label={swatchName(c, l)} onClick={() => note({ colour: c })} className="size-11 rounded-full border-4 transition-transform hover:scale-110 aria-pressed:scale-110 aria-pressed:border-8" style={{ background: c, borderColor: on, outlineColor: on }} />)}
            <label className="relative grid h-11 cursor-pointer place-items-center rounded-full border-4 px-4 font-semibold focus-within:outline-3 focus-within:outline-offset-2" style={{ borderColor: on }}>{t('لونك إنت', 'Your own')}<input type="color" value={colour} onChange={(e) => note({ colour: e.target.value.toUpperCase() })} className="absolute inset-0 size-full cursor-pointer opacity-0" /></label>
          </fieldset>
          <button type="button" disabled={busy} onClick={() => void start()} className="go relative inline-flex min-h-13 items-center rounded-full ps-12 pe-7 font-display text-lg font-bold" style={{ background: on, color: colour }}><span aria-hidden className="go-dot" /><span style={{ color: on === '#FFFFFF' ? '#2B0F25' : '#FFFFFF' }}>{busy ? t('بنحفظه…', 'Saving…') : t('ابدأ باسمك', 'Start with your name')}</span></button>
          {error ? <p id={`${id}-e`} role="alert" className="font-semibold">{error}</p> : null}
        </div>
      </div>
      <BrandScene l={l} name={shown} colour={colour} />
    </div>
  );
}
