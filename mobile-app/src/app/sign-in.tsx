import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import type { Me } from '@/api/types';
import { brand } from '@/config/brand';
import { categories } from '@/contract/shipments';
import { toE164 } from '@/engines/phone';
import { api, errorText } from '@/lib/api';
import { auth } from '@/lib/auth';
import { categoryLabel, errorLabel } from '@/lib/labels';
import { openLegal } from '@/lib/legal';
import { setPrefs } from '@/lib/prefs';
import { digits, ltr } from '@/lib/rtl';
import { arrive } from '@/lib/session';
import { useT } from '@/lib/t';
import { queries } from '@/lib/query';
import { newId } from '@/offline/runtime';
import { BirthDate } from '@/features/birth-date';
import { buzz } from '@/lib/haptics';
import { Button, Field, Note, Pick, Press } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';
import { Icon, type IconName } from '@/ui/icon';

type Mode = 'in' | 'up' | 'phone' | 'code' | 'role';
type Join = 'commuter' | 'company' | 'carrier';
export default function SignIn() {
  const { l, t } = useT(), { c } = useTheme(), q = useLocalSearchParams<{ mode?: string; step?: string; join?: string }>(), router = useRouter();
  const [mode, setMode] = useState<Mode>(q.step === 'role' ? 'role' : q.mode === 'up' ? 'up' : 'in'), [join, setJoin] = useState<Join>(q.join === 'company' || q.join === 'carrier' ? q.join : 'commuter');
  const [f, set] = useState({ name: '', email: '', password: '', phone: '', code: '', first: '', birth: '', company: '', industry: 'fashion' }), [full, setFull] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false), [wait, setWait] = useState(0), last = useRef(''), [key] = useState(newId);
  const put = (p: Partial<typeof f>): void => { set((x) => ({ ...x, ...p })); setError(''); };
  const go = (m: Mode): void => { setMode(m); setError(''); };
  useEffect(() => { if (wait <= 0) return; const id = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(id); }, [wait]);
  const attempt = async (run: () => Promise<string | void>): Promise<void> => { setError(''); setBusy(true); try { const p = await run(); if (p) { setError(p); buzz('bad'); } } catch (e) { setError(errorText(e, l)); buzz('bad'); } finally { setBusy(false); } };
  const common = (status: number): string | null => (status === 429 ? errorLabel('too_many_requests', l) : status === 0 ? errorLabel('offline', l) : null);
  const signIn = () => attempt(async () => { const r = await auth.signIn(f.email.trim(), f.password); if (!r.ok) return common(r.status) ?? t('الإيميل أو كلمة السر مش مظبوطين.', 'That email and password do not match.'); buzz('ok'); await arrive(); });
  const signUp = () => attempt(async () => { const r = await auth.signUp(f.name.trim(), f.email.trim(), f.password, l); if (!r.ok) return common(r.status) ?? (r.code.includes('EXIST') ? t('فيه حساب بالإيميل ده. سجّل دخولك.', 'That email already has an account. Sign in.') : r.code.includes('PASSWORD') ? t('كلمة السر لازم ١٠ حروف على الأقل.', 'Use at least 10 characters for the password.') : errorLabel('invalid', l)); await queries.invalidateQueries({ queryKey: ['/me'] }); go('role'); });
  const send = () => attempt(async () => { const n = toE164(f.phone, brand.defaultCountry); if (!n) return t('الرقم ده مش مظبوط.', 'That number does not look right.'); const r = await auth.sendCode(n); if (!r.ok) return common(r.status) ?? t('الرقم ده مش مظبوط.', 'That number does not look right.'); setFull(n); setWait(60); last.current = ''; put({ code: '' }); go('code'); });
  const check = (code: string) => attempt(async () => { last.current = code; const r = await auth.checkCode(full, code); if (!r.ok) return common(r.status) ?? errorLabel('wrong_code', l); buzz('ok'); await arrive(); });
  const finish = () => attempt(async () => {
    if (join === 'commuter') { const m = await api<Me>('GET', '/me'); if (!m.commuter) await api('POST', '/me/commuter', { firstName: f.first.trim(), birthDate: f.birth }); await setPrefs({ role: 'commuter' }); }
    else { const r = await api<{ id: string }>('POST', '/companies', { kind: join === 'carrier' ? 'carrier' : 'brand', name: f.company.trim(), ...(join === 'company' ? { industry: f.industry } : {}) }, key); await setPrefs({ role: 'company', companyId: r.id }); }
    await arrive();
  });
  const ready = { in: f.email.includes('@') && f.password.length > 0, up: f.name.trim().length > 0 && f.email.includes('@') && f.password.length >= 10, phone: digits(f.phone).length >= 10, code: f.code.length === 6, role: join === 'commuter' ? f.first.trim().length >= 2 && f.birth.length === 10 : f.company.trim().length >= 2 }[mode];
  const main = { in: [t('ادخل', 'Sign in'), signIn], up: [t('اعمل حساب', 'Create account'), signUp], phone: [t('ابعت الكود', 'Send the code'), send], code: [t('كمّل', 'Continue'), () => check(f.code)], role: [t('يلا بينا', "Let's go"), finish] }[mode] as [string, () => Promise<void>];
  const titles = { in: t('أهلًا بيك تاني', 'Welcome back'), up: t('اركب معانا', 'Get on board'), phone: t('ادخل برقمك', 'Sign in by phone'), code: t('الكود وصلك؟', 'Got the code?'), role: t('هتركب من أنهي خط؟', 'Which line is yours?') };
  const email = <Field label={t('الإيميل', 'Email')} code value={f.email} onChangeText={(v) => put({ email: v })} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType={mode === 'up' ? 'emailAddress' : 'username'} style={{ fontFamily: 'Vazirmatn_500Medium', letterSpacing: 0 }} />;
  const other = (to: Mode, icon: IconName, text: string) => <Press key={to} onPress={() => go(to)} style={{ minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon name={icon} dot={c.mango} /><Tx w="bold" style={{ textDecorationLine: 'underline' }}>{text}</Tx></Press>;
  const roles = [['commuter', 'mango', 'user', t('ماشي بالمرّة', 'I travel'), t('مشواري اليومي ممكن يكسّبني', 'My daily trip can earn')], ['company', 'sky', 'shop', t('عندي بيزنس', 'I sell'), t('عايز أبعت أوردراتي', 'I want to send my orders')], ['carrier', 'pistachio', 'network', t('شركة شحن', 'Shipping company'), t('محتاج ناس زيادة في منطقة', 'I need more people in an area')]] as const;
  return (
    <Screen title={titles[mode]} line={mode === 'role' ? (join === 'commuter' ? 'mango' : join === 'company' ? 'sky' : 'pistachio') : 'aubergine'} reload={false} onBack={mode === 'code' ? () => go('phone') : mode === 'role' ? () => router.replace('/') : undefined}
      action={<Button busy={busy} disabled={!ready} onPress={() => void main[1]()}>{main[0]}</Button>}>
      {error ? <Note tone="bad">{error}</Note> : null}
      {mode === 'in' ? <View style={{ gap: 18 }}>{email}<Field label={t('كلمة السر', 'Password')} code secureTextEntry value={f.password} onChangeText={(v) => put({ password: v })} autoComplete="current-password" textContentType="password" onSubmitEditing={() => { if (ready) void signIn(); }} /></View> : null}
      {mode === 'up' ? <View style={{ gap: 18 }}><Field label={t('اسمك', 'Your name')} value={f.name} onChangeText={(v) => put({ name: v })} autoComplete="name" textContentType="name" maxLength={80} />{email}<Field label={t('كلمة سر جديدة', 'New password')} hint={t('١٠ حروف على الأقل.', 'At least 10 characters.')} code secureTextEntry value={f.password} onChangeText={(v) => put({ password: v })} autoComplete="new-password" textContentType="newPassword" />
        <Tx size={14} color={c.inkMuted}>{t('بالتسجيل إنت موافق على ', 'By signing up you agree to the ')}<Tx size={14} w="bold" accessibilityRole="link" onPress={() => openLegal('terms', l)} style={{ textDecorationLine: 'underline' }}>{t('الشروط', 'terms')}</Tx>{t(' و', ' and the ')}<Tx size={14} w="bold" accessibilityRole="link" onPress={() => openLegal('privacy', l)} style={{ textDecorationLine: 'underline' }}>{t('الخصوصية', 'privacy policy')}</Tx>.</Tx></View> : null}
      {mode === 'phone' ? <Field label={t('رقم الموبايل', 'Mobile number')} hint={t('هنبعتلك كود في رسالة.', 'We will text you a code.')} big value={f.phone} onChangeText={(v) => put({ phone: v })} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" placeholder="01012345678" style={{ writingDirection: 'ltr' }} /> : null}
      {mode === 'code' ? <View style={{ gap: 14 }}><Field label={t('الكود (٦ أرقام)', 'Code (6 digits)')} hint={t(`بعتناه على ${ltr(full)}`, `Sent to ${ltr(full)}`)} big value={f.code} onChangeText={(v) => { const n = digits(v, 6); put({ code: n }); if (n.length === 6 && n !== last.current && !busy) void check(n); }} keyboardType="number-pad" autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'} textContentType="oneTimeCode" autoFocus style={{ letterSpacing: 10, writingDirection: 'ltr' }} />
        <Button tone="quiet" disabled={wait > 0 || busy} onPress={() => void send()}>{wait > 0 ? t(`ابعت كود جديد بعد ${new Intl.NumberFormat('ar-EG').format(wait)} ث`, `Send a new code in ${wait}s`) : t('ابعت كود جديد', 'Send a new code')}</Button><Button tone="quiet" onPress={() => go('phone')}>{t('غيّر الرقم', 'Change the number')}</Button></View> : null}
      {mode === 'role' ? <View style={{ gap: 22 }}>
        <View accessibilityRole="radiogroup" accessibilityLabel={titles.role} style={{ gap: 12 }}>{roles.map(([v, color, icon, a, b]) => { const on = join === v; return <Press key={v} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${a}. ${b}`} onPress={() => { setJoin(v); setError(''); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 84, borderRadius: 10, borderWidth: 3, borderColor: on ? '#2b0f25' : c.grout, backgroundColor: on ? c[color] : c.surface, paddingHorizontal: 16, paddingVertical: 10 }}><Icon name={icon} size={34} color={on ? '#2b0f25' : c.ink} dot={on ? '#ffffff' : c[color]} /><View style={{ flex: 1 }}><Hx w="bold" size={21} color={on ? '#2b0f25' : c.ink} accessibilityRole="text">{a}</Hx><Tx size={15} color={on ? '#2b0f25' : c.inkMuted}>{b}</Tx></View></Press>; })}</View>
        {join === 'commuter' ? <><Field label={t('اسمك الأول', 'First name')} hint={t('ده بس اللي بيظهر للناس.', 'This is all other people see.')} value={f.first} onChangeText={(v) => put({ first: v })} maxLength={30} autoComplete="given-name" textContentType="givenName" /><BirthDate value={f.birth} onChange={(v) => put({ birth: v })} /></>
          : <><Field label={t('اسم الشركة', 'Company name')} value={f.company} onChangeText={(v) => put({ company: v })} maxLength={60} autoComplete="organization" />{join === 'company' ? <Pick label={t('بتبيع إيه؟', 'What do you sell?')} value={f.industry} onChange={(v) => put({ industry: v })} options={categories.map((x) => [x, categoryLabel(x, l)] as const)} /> : null}</>}
      </View> : null}
      {mode === 'in' || mode === 'up' || mode === 'phone' ? <View style={{ borderTopWidth: 2, borderColor: c.grout, paddingTop: 10 }}>{mode !== 'in' ? other('in', 'user', t('عندي حساب بإيميل', 'I have an account')) : null}{mode !== 'phone' ? other('phone', 'phone', t('ادخل برقم الموبايل', 'Use my phone number')) : null}{mode !== 'up' ? other('up', 'add', t('أول مرة؟ اعمل حساب', 'New here? Create an account')) : null}</View> : null}
    </Screen>
  );
}
