import { create } from 'qrcode';

/** Black on white always, so any camera reads it. */
export function Qr({ value, className = 'w-36', label = 'QR' }: { value: string; className?: string; label?: string }) {
  const { modules: m } = create(value, { errorCorrectionLevel: 'M' });
  let d = '';
  for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) if (m.get(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return <svg viewBox={`-2 -2 ${m.size + 4} ${m.size + 4}`} className={className} role="img" aria-label={label}><rect x="-2" y="-2" width={m.size + 4} height={m.size + 4} fill="#fff" /><path d={d} fill="#000" /></svg>;
}
