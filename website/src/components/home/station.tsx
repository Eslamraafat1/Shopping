import type { ReactNode } from 'react';
import { stations, type StationId } from './stations';

/** One stop on the home line. `pin` is how many screens it stays; without motion it is only as tall as its content. */
export function Station({ id, label, pin, className = '', children, live }: { id: StationId; label?: string; pin?: number; className?: string; children: ReactNode; live?: ReactNode }) {
  const n = stations.findIndex((s) => s[0] === id) + 1;
  return (
    <section id={id} data-station={n} aria-labelledby={label ? undefined : `${id}-title`} aria-label={label} className={`relative scroll-mt-[var(--head)] ${pin ? 'pinned' : ''} ${className}`} style={pin ? ({ '--pin': pin } as React.CSSProperties) : undefined}>
      {children}{live}
    </section>
  );
}
/** Where the parcel's dot sits in a scene. The one travelling dot flies from seat to seat; without motion each seat shows its own. */
export const Seat = ({ className = '', style }: { className?: string; style?: React.CSSProperties }) => <span data-dot aria-hidden className={`seat ${className}`} style={style} />;
