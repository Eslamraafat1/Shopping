import { brand, type Locale } from '@/config/brand';

/** The letter ب: its body is the line you ride, its dot is the parcel you carry. */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title ? <title>{title}</title> : null}
      <path d="M8 14v9c0 9.4 5.6 15 15 15h18c9.4 0 15-5.6 15-15v-9" stroke="var(--aubergine)" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <circle data-logo-dot cx="32" cy="54" r="6.5" fill="var(--mango)" />
    </svg>
  );
}
/** While something loads: the dot rides the line from end to end, then drops under the curve and it is the logo again. */
export const LogoLoader = ({ className = '' }: { className?: string }) => <span aria-hidden className={`logo-loader ${className}`}><LogoMark className="size-full" /></span>;

export function Logo({ locale, className = '' }: { locale: Locale; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark className="size-9 shrink-0" />
      <span className="font-display text-2xl font-bold leading-normal text-ink">{brand.name[locale]}</span>
    </span>
  );
}
