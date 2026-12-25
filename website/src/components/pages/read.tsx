import type { ReactNode } from 'react';
import type { Locale } from '@/config/brand';
import type { Piece } from '@/content/types';
import { tFor } from '@/lib/pair';

/** Long text, set for reading: about 70 letters to a line, and a way to jump. */
export async function Body({ piece, l, className = '' }: { piece: Piece; l: Locale; className?: string }) { const { default: Text } = await piece.load[l](); return <div className={`max-w-[44rem] [&>:first-child]:mt-0 ${className}`}><Text /></div>; }
export const day = (iso: string, l: Locale): string => new Intl.DateTimeFormat(l === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'long', timeZone: 'Africa/Cairo' }).format(new Date(`${iso}T12:00:00Z`));
export function Aside({ children, l, label }: { children: ReactNode; l: Locale; label?: string }) { return <aside aria-label={label ?? tFor(l)('معلومات', 'Details')} className="lg:sticky lg:top-28 lg:self-start">{children}</aside>; }
