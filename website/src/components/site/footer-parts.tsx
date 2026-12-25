'use client';
import { useState, useSyncExternalStore, type FormEvent } from 'react';
import { Icon } from '@/components/ui/icon';
import { api } from '@/lib/api';
import { setMotion, useCalm } from '@/lib/motion';
import { useT } from '@/lib/t';
import { openCookies } from './consent';
import { setSound, useSound } from './sound-state';

const phrases = [
  ['إنت رايح رايح.. خد دي بالمرّة', "You're going anyway. Take this along"],
  ['ما تزقّش.. كلنا واصلين', "Don't push. We're all getting there"],
  ['لو قريتها يبقى طردك قريب', 'If you can read this, your parcel is close'],
  ['العربية زحمة والقلب فاضي', 'Full bus, open heart'],
  ['على مهلك يا أسطى.. الطرد فيه فناجين', 'Easy, driver. There are cups in the back'],
  ['اللي وراه مشوار ما يناموش', 'No rest for those with a stop to make'],
  ['رزقك على سكتك', 'Good things lie along your way'],
] as const;
const none = () => () => undefined;
const saved = (): number => { try { return Number(localStorage.getItem('phrase') ?? 0) % phrases.length || 0; } catch { return 0; } };
export function Phrase() {
  const { t } = useT(), first = useSyncExternalStore(none, saved, () => 0), [own, setOwn] = useState<number | null>(null), i = own ?? first, p = phrases[i]!;
  return (
    <div className="grid justify-items-center gap-6">
      <p key={i} aria-live="polite" className="paint-in max-w-4xl font-paint text-[clamp(2.1rem,6.5vw,5.5rem)] leading-[1.35] text-[#ffb945]">{t(p[0], p[1])}</p>
      <button type="button" onClick={() => { const n = (i + 1) % phrases.length; setOwn(n); try { localStorage.setItem('phrase', String(n)); } catch { /* private mode */ } }} className="inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#fbf1f7] px-4 font-display font-semibold text-[#fbf1f7] hover:bg-[#fbf1f7] hover:text-[#2b0f25]"><Icon name="brush" dot="#ffb945" />{t('ادهن جملة تانية', 'Paint another phrase')}</button>
    </div>
  );
}
export function Newsletter() {
  const { l, t } = useT(), [state, setState] = useState<'idle' | 'busy' | 'done' | 'failed'>('idle');
  const send = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); setState('busy'); const f = new FormData(e.currentTarget); try { await api('POST', '/leads', { kind: 'newsletter', email: String(f.get('email')), locale: l }); setState('done'); } catch { setState('failed'); } };
  if (state === 'done') return <p role="status" className="self-center font-display text-lg font-bold">{t('وصلنا إيميلك. هنكتب لك لما يفتح خط جديد.', "Got it. We'll write when a new line opens.")}</p>;
  return (
    <form onSubmit={(e) => void send(e)} className="grid content-start gap-2">
      <label htmlFor="news-email" className="font-display text-lg font-extrabold">{t('قولّي لما يفتح خط جديد', 'Tell me when a new line opens')}</label>
      <div className="flex rounded-md border-[3px] border-[#3a3440] bg-white focus-within:border-[#6a1b52]">
        <input id="news-email" name="email" type="email" required autoComplete="email" dir="ltr" placeholder="you@example.com" className="min-h-12 w-full min-w-0 bg-transparent px-3 text-[#2b0f25] outline-none placeholder:text-[#6b5165] rtl:text-end" />
        <button type="submit" disabled={state === 'busy'} className="shrink-0 bg-[#6a1b52] px-5 font-display font-bold text-white disabled:opacity-60">{t('ابعت', 'Send')}</button>
      </div>
      <p className={`text-sm ${state === 'failed' ? 'font-semibold text-[#ad1f2d]' : 'text-[#5a4254]'}`} role={state === 'failed' ? 'alert' : undefined}>{state === 'failed' ? t('ما اتبعتش. راجع الإيميل وجرّب تاني.', 'It did not go through. Check the address and try again.') : t('رسالة قليلة ومفيدة، وتقدر تلغي في أي وقت.', 'Rare and useful. Leave whenever you like.')}</p>
    </form>
  );
}
export function FooterControls() {
  const { t } = useT(), still = useCalm(), sound = useSound(), cls = 'inline-flex min-h-11 items-center gap-2 hover:underline';
  return (
    <>
      <button type="button" aria-pressed={!still} onClick={() => setMotion(still)} className={cls}><Icon name={still ? 'play' : 'pause'} dot="#ffb945" />{still ? t('شغّل الحركة', 'Turn motion on') : t('وقّف الحركة', 'Turn motion off')}</button>
      <button type="button" aria-pressed={sound} onClick={() => setSound(!sound)} className={cls}><Icon name="sound" dot="#ffb945" />{sound ? t('اقفل صوت المحطة', 'Station sound off') : t('شغّل صوت المحطة', 'Station sound on')}</button>
      <button type="button" onClick={openCookies} className={cls}><Icon name="settings" dot="#ffb945" />{t('الكوكيز', 'Cookies')}</button>
    </>
  );
}
