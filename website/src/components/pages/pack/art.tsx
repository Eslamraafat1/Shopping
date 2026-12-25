import type { ReactNode } from 'react';
import type { Outer, Wrap } from '@/content/trades';

const ink = '#2b0f25', line = { stroke: ink, strokeWidth: 9, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
/** Each trade's own thing, drawn inside a 240 square around 0,0. */
export const products: Record<string, ReactNode> = {
  fashion: <g {...line}><path d="M-48-104h96l66 44-32 50-32-16v124H-50V-26l-32 16-32-50Z" fill="#1fa9d6" /><path d="M-48-104q48 46 96 0" fill="#fff8ea" /><path d="M0-78V98" /><circle cx="14" cy="-40" r="4" fill={ink} /><circle cx="14" cy="4" r="4" fill={ink} /><circle cx="14" cy="48" r="4" fill={ink} /></g>,
  'shoes-and-bags': <g {...line}><path d="M-112 52v-92q30 16 58-14l74 62q24 14 62 16 34 4 34 40v12H-112Z" fill="#1fa9d6" /><path d="M-116 64h236v22q0 12-14 12h-208q-14 0-14-12Z" fill="#fff" /><path d="m-34-34-20 24M-12-16l-20 24M10 2-10 26" stroke="#fff" /><circle cx="-84" cy="18" r="13" fill="#ffa91f" /></g>,
  'beauty-and-perfume': <g {...line}><rect x="-34" y="-116" width="68" height="46" rx="8" fill="#6a1b52" /><path d="M-22-70h44v22h-44Z" fill="#fff8ea" /><rect x="-76" y="-48" width="152" height="152" rx="20" fill="#ffa91f" /><rect x="-46" y="-6" width="92" height="66" fill="#fff8ea" /><path d="M-26 28h52" strokeWidth="7" /></g>,
  accessories: <g {...line}><rect x="-84" y="-110" width="168" height="216" rx="10" fill="#fff8ea" /><path d="M-54-86q4 128 54 132 50-4 54-132" fill="none" stroke="#ffa91f" strokeWidth="13" strokeDasharray="1 17" /><circle cy="62" r="22" fill="#1fa9d6" /></g>,
  'books-and-gifts': <g {...line}><path d="M-112 46h214v46h-214q-14-22 0-46Z" fill="#1fa9d6" /><path d="M-92-6H106v50H-92q-14-24 0-50Z" fill="#ffa91f" /><path d="M-106-58H82v50h-188q-14-24 0-50Z" fill="#e98bc4" /><path d="M-78-102H92v42H-78q-12-20 0-42Z" fill="#a4cf3f" /><path d="M50-102v42M40-58v50M64-6v50M60 46v46" stroke="#fff" /></g>,
  handmade: <g {...line}><path d="M-56-24q-4-88 56-88t56 88" fill="none" stroke="#c98b55" strokeWidth="19" /><path d="M-104-26H104q14 60-20 108-14 20-38 20H-46q-24 0-38-20-34-48-20-108Z" fill="#a4cf3f" /><path d="M-98 10q24 22 49 0t49 0 49 0 49 0M-96 48q24 22 48 0t48 0 48 0 48 0" fill="none" strokeWidth="7" /></g>,
  'electronics-and-spare-parts': <g {...line}><path d="M-88 30v-32q0-98 88-98t88 98v32" fill="none" stroke="#6a1b52" strokeWidth="24" /><rect x="-112" y="8" width="56" height="94" rx="24" fill="#6a1b52" /><rect x="56" y="8" width="56" height="94" rx="24" fill="#6a1b52" /><path d="M-56 24v62M56 24v62" strokeWidth="13" stroke="#ffa91f" /></g>,
  'print-and-documents': <g {...line}><path d="M-64-112H92v196H-64Z" fill="#fff" /><path d="M-92-88H64v196H-92Z" fill="#fff8ea" /><path d="M-62-48H34M-62-16H34M-62 16H6" strokeWidth="7" /><path d="M-24 70q16-34 28-8t38-10" fill="none" stroke="#1fa9d6" /></g>,
};
/** The layer that touches the product. */
export const wraps: Record<Wrap, ReactNode> = {
  tissue: <g {...line} strokeWidth="7"><path d="M-130-30 0-116 130-30 118 110H-118Z" fill="#fff" fillOpacity=".82" /><path d="M-130-30 6 30 130-30M6 30-20 110" fill="none" /></g>,
  bubble: <g {...line} strokeWidth="7"><rect x="-126" y="-126" width="252" height="240" rx="26" fill="#cfeefa" fillOpacity=".78" />{Array.from({ length: 20 }, (_, i) => <circle key={i} cx={-92 + (i % 5) * 46} cy={-88 + Math.floor(i / 5) * 56} r="13" fill="#fff" strokeWidth="4" />)}</g>,
  card: <g {...line} strokeWidth="7"><path d="M-128-124h70v24h-46v46h-24ZM128-124H58v24h46v46h24ZM-128 114h70V90h-46V44h-24ZM128 114H58V90h46V44h24Z" fill="#dba56b" /></g>,
  sleeve: <g {...line} strokeWidth="7"><path d="M-118-132h236v262h-236Z" fill="#cfeefa" fillOpacity=".6" /><path d="M-118-104h236" /><path d="m60-60 34-34M20-50l60-60" stroke="#fff" /></g>,
};
/** Outer packing: its back, then the front that hides what went in. */
export const outers: Record<Outer, { back: ReactNode; front: ReactNode; lid: ReactNode; y: number; k: number; label: readonly [number, number] }> = {
  mailer: { y: 408, k: .82, label: [205, 452], back: <path d="M142 280h316v284H142Z" fill="#7da02c" {...line} />, front: <path d="M142 330h316v234H142Z" fill="#a4cf3f" {...line} />, lid: <path d="M142 280h316v88H142Z" fill="#b9de5c" {...line} /> },
  box: { y: 424, k: .84, label: [190, 446], back: <path d="M112 330h376v60H112Z" fill="#a3703f" {...line} />, front: <path d="M112 372h376v196H112Z" fill="#dba56b" {...line} />, lid: <path d="M100 322h400v62H100Z" fill="#e8bb86" {...line} /> },
  'small-box': { y: 424, k: .74, label: [212, 448], back: <path d="M152 318h296v60H152Z" fill="#a3703f" {...line} />, front: <path d="M152 352h296v214H152Z" fill="#dba56b" {...line} />, lid: <path d="M140 306h320v58H140Z" fill="#e8bb86" {...line} /> },
  envelope: { y: 418, k: .92, label: [210, 452], back: <path d="M156 278h288v292H156Z" fill="#c98717" {...line} />, front: <path d="M156 318h288v252H156Z" fill="#ffa91f" {...line} />, lid: <path d="M156 278h288l-54 82H210Z" fill="#ffc25e" {...line} /> },
};
/** Everything on the table, as one drawing. Without motion it shows the last picture: closed, sealed and labelled. */
export function PackArt({ slug, wrap, outer }: { slug: string; wrap: Wrap; outer: Outer }) {
  const o = outers[outer], drop = { '--y': `${o.y - 196}px`, '--k': o.k } as React.CSSProperties;
  return (
    <svg viewBox="0 0 600 620" className="pack block h-full max-h-full w-full" aria-hidden>
      <path d="M20 572h560" stroke="var(--ink)" strokeWidth="12" strokeLinecap="round" />
      <g data-at="2" className="pack-back">{o.back}</g>
      <g data-at="2" className="pack-drop" style={drop}><g transform="translate(300 172) scale(1.22)">{products[slug]}<g data-at="1" className="pack-wrap">{wraps[wrap]}</g></g></g>
      <g data-at="3" className="pack-fill" stroke={ink} strokeWidth="6" fill="#fff">{[190, 236, 282, 328, 374, 414].map((x, i) => <circle key={x} cx={x} cy={366 - (i % 2) * 12} r="25" />)}</g>
      <g data-at="2" className="pack-back">{o.front}</g>
      <g data-at="4" className="pack-lid">{o.lid}<path d="M282 300h36v268h-36Z" fill="#ffa91f" stroke={ink} strokeWidth="6" /><circle cx="300" cy="380" r="38" fill="#6a1b52" stroke={ink} strokeWidth="8" /><path d="M282 380h36M300 362v36" stroke="#fff" strokeWidth="7" strokeLinecap="round" /></g>
      <g data-at="5" className="pack-label"><g transform={`translate(${o.label[0] - 40} ${o.label[1]})`}><rect width="104" height="92" rx="6" fill="#fff" stroke={ink} strokeWidth="7" /><path d="M18 24h40M18 42h24" stroke={ink} strokeWidth="7" strokeLinecap="round" /><path d="M20 60v18M30 60v18M42 60v18M50 60v18M62 60v18M74 60v18M84 60v18" stroke={ink} strokeWidth="5" /></g></g>
    </svg>
  );
}
