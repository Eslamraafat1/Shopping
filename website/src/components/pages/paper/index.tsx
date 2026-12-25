import { Drive } from '../drive';

/** Whoever holds the paper: two hands at its edges and the back of a head, which leans away as you read on. */
export function Shoulder() {
  const hand = (cls: string) => <svg viewBox="0 0 90 150" className={`pointer-events-none absolute top-[42svh] z-10 w-14 md:w-24 ${cls}`} aria-hidden fill="#c98a5c" stroke="#2b0f25" strokeWidth="6" strokeLinejoin="round"><path d="M-10 28H50a14 14 0 0 1 0 28H20Z" /><path d="M-10 54H58a14 14 0 0 1 0 28H20Z" /><path d="M-10 80H54a14 14 0 0 1 0 28H20Z" /><path d="M-10 106H42a12 12 0 0 1 0 25H-10Z" /></svg>;
  return (
    <>
      {hand('left-0')}{hand('right-0 -scale-x-100')}
      <section aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-svh calm:hidden"><Drive /><div className="paper-head fixed bottom-0 end-[4%] z-10 w-[58vw] max-w-[34rem] md:w-[34vw]"><svg viewBox="0 0 520 380" className="block w-full" stroke="#2b0f25" strokeWidth="12" strokeLinejoin="round"><path d="M20 392C24 290 110 252 208 246H312C410 252 496 290 500 392Z" fill="#e1523d" /><path d="M214 214H306V268C288 292 232 292 214 268Z" fill="#a86a43" /><path d="M150 140C150 60 200 20 260 20S370 60 370 140 330 244 260 244 150 220 150 140Z" fill="#3b2230" /><path d="M146 150C140 40 210 4 260 4S380 40 374 150" fill="none" stroke="#ffa91f" strokeWidth="18" /><rect x="122" y="116" width="46" height="84" rx="20" fill="#ffa91f" /><rect x="352" y="116" width="46" height="84" rx="20" fill="#ffa91f" /></svg></div></section>
    </>
  );
}
