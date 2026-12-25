import type { ReactNode } from 'react';
import type { Locale } from '@/config/brand';
import { Pic } from '@/components/ui/pic';
import desk from '@/images/help-window';

/** The enquiry window: two shutters slide apart when the page arrives, and what you came for is on the counter. */
export function Window({ l, children }: { l: Locale; children: ReactNode }) {
  return (
    <div className="grid lg:grid-cols-[1.1fr_1fr]">
      <div className="relative min-h-[44svh] overflow-hidden border-b-[12px] border-[#2b0f25] lg:min-h-[74svh] lg:border-b-0"><Pic img={desk} l={l} priority sizes="(min-width: 1024px) 55vw, 100vw" className="absolute inset-0 size-full object-cover" /><i aria-hidden className="shutter left-0" /><i aria-hidden className="shutter shutter-b right-0" /></div>
      <div className="grid content-center px-4 py-10 md:px-10 lg:py-14 xl:px-16">{children}</div>
    </div>
  );
}
