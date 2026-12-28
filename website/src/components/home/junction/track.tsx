import { brand } from '@/config/brand';
import type { ReactNode, Ref } from 'react';
import type { Locale } from '@/config/brand';
import { tFor } from '@/lib/pair';
import { Seat } from '../station';

/** Tracks read from the start side. The wide board is for screens, the tall one for phones. */
export const wide = { box: [1200, 430] as const, trunk: 'M-20 215H430', own: 'M430 215H1220', extra: ['M430 215L520 125H1000L1060 65H1220', 'M430 215L520 125H760L820 185', 'M430 215L520 305H1000L1060 365H1220', 'M430 215L520 305H760L820 245'], turn: [430, 215] as const, full: ['M430 215L520 125H1000L1060 65H1220', 'M430 215L490 155H1220', 'M430 215L520 305H1000L1060 365H1220', 'M430 215L490 275H1220'] };
export const tall = { box: [380, 640] as const, trunk: 'M190 -20V230', own: 'M190 230V660', full: ['M190 230L110 310V480L40 550V660', 'M190 230L130 290V660', 'M190 230L270 310V480L340 550V660', 'M190 230L250 290V660'], turn: [190, 230] as const };
export const hues = ['var(--mango)', 'var(--sky)', 'var(--aubergine)', '#fff'];

export function Track({ l, thrown, board = wide, className = '', dots, children }: { l: Locale; thrown: boolean; board?: typeof wide | typeof tall; className?: string; dots?: Ref<SVGGElement>; children?: ReactNode }) {
  const t = tFor(l), [w, h] = board.box, [x, y] = board.turn;
  return (
    <div className={`relative ${className}`}><svg viewBox={`0 0 ${w} ${h}`} className="w-full rtl:-scale-x-100" fill="none" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={thrown ? t(`الطرود اتوزعت على أربع خطوط من ${brand.name.ar}`, `Parcels spread over four ${brand.name.en} lines`) : t('خط واحد زحمة وطرود واقفة ورا بعض', 'One crowded line with parcels queueing')}>
      {board.full.map((d, i) => <path key={i} d={d} stroke="var(--on-line)" strokeWidth="6" strokeDasharray="2 16" />)}
      {board.full.map((d, i) => <path key={d} d={d} pathLength="1" stroke={hues[i]} strokeWidth="22" strokeDasharray="1" className="transition-[stroke-dashoffset] duration-1000 ease-out" style={{ strokeDashoffset: thrown ? 0 : 0.985, transitionDelay: `${i * 90}ms` }} />)}
      <path d={`${board.trunk}`} stroke="var(--on-line)" strokeWidth="26" /><path d={board.own} stroke="var(--on-line)" strokeWidth="26" />
      <g ref={dots}>{children}</g>
      <circle cx={x} cy={y} r="31" fill="#fff" stroke="var(--on-line)" strokeWidth="13" /><path d={`M${x - 14} ${y}H${x + 14}`} stroke="var(--on-line)" strokeWidth="11" className="transition-transform duration-500" style={{ transform: `rotate(${thrown ? 45 : board === tall ? 90 : 0}deg)`, transformOrigin: `${x}px ${y}px` }} />
    </svg><Seat className="absolute w-7 -translate-x-1/2 -translate-y-1/2 rtl:translate-x-1/2 md:w-10" style={{ insetInlineStart: `${(x / w) * 100}%`, top: `${(y / h) * 100}%` }} /></div>
  );
}
