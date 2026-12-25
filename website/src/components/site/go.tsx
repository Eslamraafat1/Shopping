import type { ComponentProps, ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/config/brand';

/** Portals have their own root layout and policy, so going there is a full page load. */
const portal = /^\/(company|carrier|point|admin|me|sign-in)(\/|\?|$)/;
export function To({ href, l, children, ...rest }: { href: string; l: Locale; children: ReactNode } & Omit<ComponentProps<'a'>, 'href'>) {
  if (portal.test(href) || href.startsWith('/api')) return <a {...rest} href={href.startsWith('/api') ? href : `/${l}${href}`}>{children}</a>;
  if (href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')) return <a {...rest} href={href}>{children}</a>;
  return <Link {...rest} href={href} prefetch={false}>{children}</Link>;
}
const fills = { aubergine: 'bg-aubergine text-on-aubergine', mango: 'bg-mango text-on-line', sky: 'bg-sky text-on-line', pistachio: 'bg-pistachio text-on-line', ink: 'bg-ink text-bg' } as const;
/** The main button: a stretch of line with its dot waiting at the start. On hover the dot rides to the other end. */
export function Go({ href, l, children, tone = 'aubergine', className = '', big = false }: { href: string; l: Locale; children: ReactNode; tone?: keyof typeof fills; className?: string; big?: boolean }) {
  return (
    <To href={href} l={l} className={`go relative inline-flex items-center rounded-full font-display font-bold ${big ? 'min-h-16 whitespace-nowrap ps-14 pe-9 text-xl md:min-h-[4.5rem] md:text-2xl' : 'min-h-13 ps-12 pe-7 text-lg'} ${fills[tone]} ${className}`}>
      <span aria-hidden className="go-dot" />{children}
    </To>
  );
}
export function Plain({ href, l, children, className = '' }: { href: string; l: Locale; children: ReactNode; className?: string }) {
  return <To href={href} l={l} className={`inline-flex min-h-11 items-center font-display text-lg font-bold underline decoration-mango decoration-[5px] underline-offset-8 transition-[text-underline-offset] hover:underline-offset-4 ${className}`}>{children}</To>;
}
