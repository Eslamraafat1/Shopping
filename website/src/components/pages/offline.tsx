'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { useT } from '@/lib/t';

const watch = (f: () => void) => { addEventListener('online', f); addEventListener('offline', f); return () => { removeEventListener('online', f); removeEventListener('offline', f); }; };
/** Shown by the service worker when the train goes underground. It goes back by itself when the signal does. */
export function Tunnel() {
  const { t } = useT(), on = useSyncExternalStore(watch, () => navigator.onLine, () => true);
  useEffect(() => { const back = () => { if (!location.pathname.endsWith('/offline')) location.reload(); }; addEventListener('online', back); return () => removeEventListener('online', back); }, []);
  return (
    <div className="grid min-h-[calc(100dvh-72px)] content-between gap-10 bg-[#1c0a18] px-4 py-12 text-white md:px-10 md:py-16">
      <div><h1 className="max-w-5xl text-[clamp(3rem,9vw,9rem)] font-extrabold leading-[1.18]">{on ? t('النت رجع.', 'You are back.') : t('دخلنا النفق.', 'We are in the tunnel.')}</h1><p className="mt-5 max-w-2xl text-xl leading-relaxed md:text-2xl">{on ? t('كمّل من مكان ما كنت.', 'Carry on where you were.') : t('مفيش شبكة دلوقتي. الصفحة هترجع لوحدها أول ما نطلع. لو شايل طرد، التطبيق بيحفظ خطواتك من غير نت.', 'There is no signal. This page returns by itself when we come out. If you are carrying a parcel, the app keeps your steps without a connection.')}</p><button type="button" onClick={() => location.reload()} className="mt-8 min-h-14 rounded-full bg-[#ffa91f] px-9 font-display text-xl font-bold text-[#2b0f25]">{t('جرّب تاني', 'Try again')}</button></div>
      <svg viewBox="0 0 1200 170" className="w-full rtl:-scale-x-100" fill="none" aria-hidden><path d="M-20 160V120Q-20 20 90 20H1110Q1220 20 1220 120V160" stroke="#4a2741" strokeWidth="26" /><path d="M-20 130H1220" stroke="#ffa91f" strokeWidth="14" />{[180, 420, 660, 900].map((x) => <rect key={x} x={x} y="48" width="110" height="14" rx="7" fill="#ffd98f" className="motion-safe:animate-pulse" style={{ animationDelay: `${x}ms` }} />)}<circle cx="600" cy="130" r="22" fill="#fff" stroke="#2b0f25" strokeWidth="9" /></svg>
    </div>
  );
}
