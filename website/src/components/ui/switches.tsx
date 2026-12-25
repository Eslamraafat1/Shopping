'use client';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import { usePathname } from '@/i18n/navigation';
import { useT } from '@/lib/t';
import { Icon } from './icon';

const never = () => () => undefined;
export const useMounted = (): boolean => useSyncExternalStore(never, () => true, () => false);

export function ThemeButton({ className = '' }: { className?: string }) {
  const { t } = useT(), { resolvedTheme, setTheme } = useTheme(), mounted = useMounted();
  const dark = mounted && resolvedTheme === 'dark';
  return <button type="button" onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label={dark ? t('شغّل نور النهار', 'Switch to day') : t('انزل تحت الأرض: الوضع الليلي', 'Go underground: night mode')} className={`grid size-11 place-items-center rounded-md hover:bg-grout/60 ${className}`}><Icon name={dark ? 'sun' : 'moon'} dot="var(--mango)" /></button>;
}
/** Keeps the current page, its query and its anchor. */
export function LanguageLink({ className = '' }: { className?: string }) {
  const { l } = useT(), path = usePathname(), other = l === 'ar' ? 'en' : 'ar';
  return <a href={`/${other}${path === '/' ? '' : path}`} hrefLang={other} lang={other} onClick={(e) => { e.currentTarget.href = `/${other}${path === '/' ? '' : path}${location.search}${location.hash}`; }} className={`inline-flex min-h-11 items-center gap-2 rounded-md px-3 font-semibold hover:bg-grout/60 ${className}`}><Icon name="globe" dot="var(--mango)" />{other === 'en' ? 'English' : 'العربية'}</a>;
}
