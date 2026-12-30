'use client';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Logo } from '@/components/brand/logo';
import { Pass } from './pass';
import { brand } from '@/config/brand';
import { Icon, type IconName } from '@/components/ui/icon';
import { Button, errorText, Field } from '@/components/ui/kit';
import { LanguageLink, ThemeButton } from '@/components/ui/switches';
import { api, ApiError } from '@/lib/api';
import { categoryLabel } from '@/lib/labels';
import { authCall, leave } from '@/lib/leave';
import { useT } from '@/lib/t';
import { categories } from '@/contract/shipments';

type Me = { staff: string | null; commuter: boolean; companies: { id: string; kind: 'brand' | 'carrier' }[]; pointIds: string[] };
type Join = 'commuter' | 'company' | 'carrier';
type Draft = { kind: 'trip' | 'brand'; data: Record<string, unknown> };
const home = (m: Me): string | null => (m.staff ? 'admin' : m.companies.some((c) => c.kind === 'brand') ? 'company' : m.companies.length > 0 ? 'carrier' : m.pointIds.length > 0 ? 'point' : m.commuter ? 'me' : null);
/** Only a path on this site: a link in an email must not send someone elsewhere. */
const safeNext = (n: string | null): string | null => (n && /^\/(ar|en)\/[\w/-]*(\?[\w=&%-]*)?$/.test(n) ? n : null);

export function SignIn() {
  const { l, t } = useT(), q = useSearchParams();
  const token = q.get('draft'), [reset] = useState(q.get('reset')), wanted = q.get('join') as Join | null;
  const [mode, setMode] = useState<'in' | 'up' | 'phone' | 'code' | 'role' | 'forgot' | 'sent' | 'reset'>(reset ? 'reset' : wanted ? 'up' : 'in');
  const [join, setJoin] = useState<Join>(wanted ?? 'commuter');
  const [holder, setHolder] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [phone, setPhone] = useState(''), [changed, setChanged] = useState(false);
  useEffect(() => { if (token) api<Draft>('GET', `/drafts/${token}`).then((d) => { setDraft(d); setMode('up'); setJoin(d.kind === 'trip' ? 'commuter' : 'company'); }).catch(() => undefined); }, [token]);
  useEffect(() => { // Already signed in: go where they belong, or finish choosing a role.
    if (reset) { window.history.replaceState(null, '', window.location.pathname); return; } // The link works once; keep it out of the history.
    // Asking for the session answers "nobody" quietly; asking who I am would be an error in the console.
    fetch('/api/auth/get-session').then((r) => r.json() as Promise<object | null>).then(async (s) => { if (!s) return; const m = await api<Me>('GET', '/me'), to = home(m); if (!wanted && !token && to) leave(safeNext(q.get('next')) ?? `/${l}/${to}`); else setMode('role'); }).catch(() => undefined);
  }, [l, q, reset, token, wanted]);

  const arrive = async (): Promise<void> => {
    const m = await api<Me>('GET', '/me'), to = home(m);
    if (to && !token && !wanted) leave(safeNext(q.get('next')) ?? `/${l}/${to}`); else setMode('role');
  };
  const attempt = (run: (f: Record<string, string>) => Promise<string | void>) => async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault(); setError(''); setBusy(true);
    const f = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v)]));
    try { const problem = await run(f); if (problem) setError(problem); } catch (x) { setError(errorText(x, l)); } finally { setBusy(false); }
  };
  const signIn = attempt(async (f) => {
    const r = await authCall('sign-in/email', { email: f.email, password: f.password });
    if (!r.ok) return r.status === 429 ? errorText(new ApiError('too_many_requests', 429), l) : r.status === 0 ? errorText(new ApiError('offline', 0), l) : t('الإيميل أو كلمة السر مش مظبوطين.', 'That email and password do not match.');
    await arrive();
  });
  const askReset = attempt(async (f) => {
    const r = await authCall('request-password-reset', { email: f.email });
    if (!r.ok) return errorText(new ApiError(r.status === 429 ? 'too_many_requests' : r.status === 0 ? 'offline' : 'internal', r.status), l);
    setMode('sent');
  });
  const setPassword = attempt(async (f) => {
    const r = await authCall('reset-password', { newPassword: f.password, token: reset });
    if (!r.ok) return r.code.includes('TOKEN') ? t('اللينك ده خلص أو اتستعمل قبل كده. اطلب واحد جديد من «نسيت كلمة السر».', 'This link has expired or was already used. Ask for a new one under “Forgot your password?”.') : r.code.includes('PASSWORD') ? t('كلمة السر لازم ١٠ حروف على الأقل.', 'Use at least 10 characters for the password.') : errorText(new ApiError(r.status === 0 ? 'offline' : 'internal', r.status), l);
    setChanged(true); setMode('in');
  });
  const signUp = attempt(async (f) => {
    const r = await authCall('sign-up/email', { name: f.name, email: f.email, password: f.password, locale: l });
    if (!r.ok) return r.code.includes('EXIST') ? t('فيه حساب بالإيميل ده. سجّل دخولك.', 'That email already has an account. Sign in.') : r.code.includes('PASSWORD') ? t('كلمة السر لازم ١٠ حروف على الأقل.', 'Use at least 10 characters for the password.') : errorText(null, l);
    setMode('role');
  });
  const sendCode = attempt(async (f) => {
    const digits = (f.phone ?? '').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^\d+]/g, '');
    const full = digits.startsWith('+') ? digits : `+20${digits.replace(/^0/, '')}`;
    const r = await authCall('phone-number/send-otp', { phoneNumber: full });
    if (!r.ok) return r.status === 429 ? errorText(new ApiError('too_many_requests', 429), l) : t('الرقم ده مش مظبوط.', 'That number does not look right.');
    setPhone(full); setMode('code');
  });
  const checkCode = attempt(async (f) => {
    const r = await authCall('phone-number/verify', { phoneNumber: phone, code: f.code });
    if (!r.ok) return errorText(new ApiError('wrong_code', 400), l);
    await arrive();
  });
  const finish = attempt(async (f) => {
    if (join === 'commuter') {
      const m = await api<Me>('GET', '/me');
      if (!m.commuter) await api('POST', '/me/commuter', { firstName: f.firstName, birthDate: f.birthDate });
      if (draft?.kind === 'trip' && token) { await api('POST', '/trips', draft.data, `draft-${token.slice(0, 40)}`); await api('POST', `/drafts/${token}/claim`); }
      leave(`/${l}/me`);
      return;
    }
    await api('POST', '/companies', { kind: join === 'carrier' ? 'carrier' : 'brand', name: f.company, ...(f.industry ? { industry: f.industry } : {}), ...(draft?.kind === 'brand' ? { color: draft.data.color } : {}) });
    if (draft?.kind === 'brand' && token) await api('POST', `/drafts/${token}/claim`);
    leave(`/${l}/${join === 'carrier' ? 'carrier' : 'company'}`);
  }) ;
  const titles = { in: t('أهلًا بيك تاني', 'Welcome back'), up: t('اركب معانا', 'Get on board'), phone: t('ادخل برقمك', 'Sign in by phone'), code: t('الكود وصلك؟', 'Got the code?'), role: t('هتركب من أنهي خط؟', 'Which line is yours?'), forgot: t('نسيت كلمة السر؟', 'Forgot your password?'), sent: t('بص في إيميلك', 'Check your email'), reset: t('كلمة سر جديدة', 'A new password') };
  const email = <Field label={t('الإيميل', 'Email')}>{(p) => <input {...p} name="email" type="email" required autoComplete="email" dir="ltr" />}</Field>;
  return (
    <main className="grid min-h-dvh max-lg:grid-rows-[auto_1fr] lg:grid-cols-[1.1fr_1fr]">
      <Pass name={holder} role={join} known={mode === 'code' || mode === 'sent'} wrong={!!error} />
      <section className="flex flex-col bg-surface px-5 py-5 md:px-12">
        <header className="flex items-center justify-between"><a href={`/${l}`} aria-label={`${brand.name[l]}${t('، الرئيسية', ', home')}`}><Logo locale={l} /></a><span className="flex"><ThemeButton /><LanguageLink /></span></header>
        <div className="my-auto grid w-full max-w-md gap-6 py-10" onInput={(e) => { const x = e.target as HTMLInputElement; if (x.name === 'email') setHolder((v) => (mode === 'in' ? x.value.split('@')[0]! : v)); else if (['name', 'firstName', 'company'].includes(x.name)) setHolder(x.value); }}>
          <h1 className="text-5xl font-extrabold">{titles[mode]}</h1>
          {draft ? <p className="border-s-8 border-mango bg-bg p-4">{draft.kind === 'trip' ? t('مشوارك محفوظ. كمّل التسجيل وهيتضاف لوحده.', 'Your trip is saved. Finish signing up and it is added for you.') : t(`شبكة «${String(draft.data.name)}» محفوظة. كمّل التسجيل وهتلاقيها جاهزة.`, `The “${String(draft.data.name)}” network is saved. Finish signing up and it is ready.`)}</p> : null}
          {error ? <p role="alert" className="border-s-8 border-bad bg-bg p-4 font-semibold text-bad">{error}</p> : null}
          {changed && mode === 'in' ? <p role="status" className="border-s-8 border-pistachio bg-bg p-4">{t('اتغيّرت كلمة السر، وخرجنا أي جهاز كان داخل بحسابك. ادخل بالجديدة.', 'Your password is changed and every device was signed out. Sign in with the new one.')}</p> : null}
          {mode === 'forgot' ? <form onSubmit={(e) => void askReset(e)} className="grid gap-4"><p>{t('اكتب إيميلك وهنبعتلك لينك تختار بيه كلمة سر جديدة.', 'Type your email and we will send a link to choose a new one.')}</p>{email}<Button type="submit" busy={busy}>{t('ابعت اللينك', 'Send the link')}</Button></form> : null}
          {mode === 'sent' ? <p role="status" className="text-lg">{t('لو الإيميل ده ليه حساب، هيوصلك لينك شغال نص ساعة. لو مالقيتوش، بص في الرسايل غير المرغوبة. ولو سجّلت برقم موبايلك، ادخل بالكود.', 'If that address has an account, a link is on its way and works for half an hour. Not there? Look in spam. If you signed up with your phone number, sign in with a code instead.')}</p> : null}
          {mode === 'reset' ? <form onSubmit={(e) => void setPassword(e)} className="grid gap-4"><Field label={t('كلمة سر جديدة', 'New password')} hint={t('١٠ حروف على الأقل.', 'At least 10 characters.')}>{(p) => <input {...p} name="password" type="password" required minLength={10} maxLength={128} autoComplete="new-password" dir="ltr" />}</Field><Button type="submit" busy={busy}>{t('غيّر كلمة السر', 'Change the password')}</Button></form> : null}
          {mode === 'in' ? <form onSubmit={(e) => void signIn(e)} className="grid gap-4">{email}<Field label={t('كلمة السر', 'Password')}>{(p) => <input {...p} name="password" type="password" required autoComplete="current-password" dir="ltr" />}</Field><Button type="submit" busy={busy}>{t('ادخل', 'Sign in')}</Button></form> : null}
          {mode === 'up' ? <form onSubmit={(e) => void signUp(e)} className="grid gap-4"><Field label={t('اسمك', 'Your name')}>{(p) => <input {...p} name="name" required autoComplete="name" maxLength={80} />}</Field>{email}<Field label={t('كلمة سر جديدة', 'New password')} hint={t('١٠ حروف على الأقل.', 'At least 10 characters.')}>{(p) => <input {...p} name="password" type="password" required minLength={10} autoComplete="new-password" dir="ltr" />}</Field><Button type="submit" busy={busy}>{t('اعمل حساب', 'Create account')}</Button><p className="text-sm text-ink-muted">{t('بالتسجيل إنت موافق على ', 'By signing up you agree to the ')}<a className="underline" href={`/${l}/terms`}>{t('الشروط', 'terms')}</a>{t(' و', ' and ')}<a className="underline" href={`/${l}/privacy`}>{t('الخصوصية', 'privacy policy')}</a>.</p></form> : null}
          {mode === 'phone' ? <form onSubmit={(e) => void sendCode(e)} className="grid gap-4"><Field label={t('رقم الموبايل', 'Mobile number')} hint={t('هنبعتلك كود في رسالة.', 'We will text you a code.')}>{(p) => <input {...p} name="phone" type="tel" required autoComplete="tel" dir="ltr" placeholder="01012345678" />}</Field><Button type="submit" busy={busy}>{t('ابعت الكود', 'Send the code')}</Button></form> : null}
          {mode === 'code' ? <form onSubmit={(e) => void checkCode(e)} className="grid gap-4"><Field label={t('الكود (٦ أرقام)', 'Code (6 digits)')} hint={phone}>{(p) => <input {...p} name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} required autoComplete="one-time-code" dir="ltr" className={`${p.className} text-center text-3xl tracking-[0.4em]`} />}</Field><Button type="submit" busy={busy}>{t('كمّل', 'Continue')}</Button><Button tone="quiet" onClick={() => setMode('phone')}>{t('غيّر الرقم', 'Change the number')}</Button></form> : null}
          {mode === 'role' ? (
            <form onSubmit={(e) => void finish(e)} className="grid gap-5">
              <fieldset className="grid gap-2"><legend className="sr-only">{titles.role}</legend>
                {([['commuter', 'mango', 'user', t('ماشي بالمرّة', 'I travel'), t('مشواري اليومي ممكن يكسّبني', 'My daily trip can earn')], ['company', 'sky', 'shop', t('عندي بيزنس', 'I sell'), t('عايز أبعت أوردراتي', 'I want to send my orders')], ['carrier', 'pistachio', 'network', t('شركة شحن', 'Shipping company'), t('محتاج ناس زيادة في منطقة', 'I need more people in an area')]] as const).map(([v, c, icon, a, b]) => (
                  <label key={v} className="cursor-pointer"><input type="radio" name="join" value={v} checked={join === v} onChange={() => setJoin(v)} className="peer sr-only" /><span className="flex items-center gap-4 rounded-md border-2 border-grout p-3 peer-checked:border-ink peer-checked:text-on-line peer-checked:bg-(--c) peer-focus-visible:outline-3 peer-focus-visible:outline-aubergine" style={{ '--c': `var(--${c})` } as never}><Icon name={icon as IconName} className="size-7" /><span><b className="block font-display text-lg">{a}</b><span className="text-sm">{b}</span></span></span></label>))}
              </fieldset>
              {join === 'commuter' ? <><Field label={t('اسمك الأول', 'First name')} hint={t('ده بس اللي بيظهر للناس.', 'This is all other people see.')}>{(p) => <input {...p} name="firstName" required minLength={2} maxLength={30} />}</Field><Field label={t('تاريخ ميلادك', 'Date of birth')} hint={t('لازم تكون ١٨ سنة أو أكتر.', 'You must be 18 or over.')}>{(p) => <input {...p} name="birthDate" type="date" required max={new Date().toISOString().slice(0, 10)} />}</Field></>
                : <><Field label={t('اسم الشركة', 'Company name')}>{(p) => <input {...p} name="company" required maxLength={80} defaultValue={draft?.kind === 'brand' ? String(draft.data.name ?? '') : ''} />}</Field>{join === 'company' ? <Field label={t('بتبيع إيه؟', 'What do you sell?')}>{(p) => <select {...p} name="industry">{categories.map((c) => <option key={c} value={c}>{categoryLabel(c, l)}</option>)}</select>}</Field> : null}</>}
              <Button type="submit" busy={busy}>{t('يلا بينا', "Let's go")}</Button>
            </form>) : null}
          {mode !== 'code' && mode !== 'role' ? <nav className="grid gap-2 border-t-2 border-grout pt-4" aria-label={t('طرق تانية', 'Other ways')}>
            {mode !== 'in' ? <Button tone="quiet" className="justify-self-start px-0" onClick={() => setMode('in')}>{t('عندي حساب بإيميل', 'I have an account')}</Button> : null}
            {mode === 'in' || mode === 'reset' ? <Button tone="quiet" className="justify-self-start px-0" onClick={() => { setError(''); setMode('forgot'); }}>{t('نسيت كلمة السر؟', 'Forgot your password?')}</Button> : null}
            {mode !== 'phone' ? <Button tone="quiet" icon="phone" className="justify-self-start px-0" onClick={() => setMode('phone')}>{t('ادخل برقم الموبايل', 'Use my phone number')}</Button> : null}
            {mode !== 'up' ? <Button tone="quiet" icon="add" className="justify-self-start px-0" onClick={() => setMode('up')}>{t('أول مرة؟ اعمل حساب', 'New here? Create an account')}</Button> : null}
          </nav> : null}
        </div>
      </section>
    </main>
  );
}
