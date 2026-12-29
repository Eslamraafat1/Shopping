import type { CSSProperties, ReactNode } from 'react';
import type { Locale } from '@/config/brand';
import { Drive } from '@/components/pages/drive';
import { Pic } from '@/components/ui/pic';
import bag from '@/images/cut-bag';
import microbus from '@/images/cut-microbus';
import parcel from '@/images/cut-parcel';
import { armsUp, hands, standing, walkers } from './cast';

export const vars = (x: Record<string, string | number>): CSSProperties => x as CSSProperties;
/** Numbers that look random but are the same on the server and in the browser. */
function scatter(seed: number) { let n = seed * 7919; return (a: number, b: number): number => { n = (n * 48271) % 2147483647; return a + (n % 1000) / 1000 * (b - a); }; }
/** A row of houses, the same every time. It fades into the colour behind it. */
export function Skyline({ className = '', seed = 1, colour = 'currentColor', lit = '#fff' }: { className?: string; seed?: number; colour?: string; lit?: string }) {
  const r = scatter(seed);
  const houses: ReactNode[] = []; let x = 0;
  while (x < 1600) {
    const w = Math.min(1600 - x, Math.round(r(90, 170))), h = Math.round(r(120, 290)), cols = Math.max(1, Math.floor(w / 42)), rows = Math.floor(h / 52), y = 300 - h, gap = (w - cols * 18) / (cols + 1);
    houses.push(<g key={x}><path d={`M${x} 300V${y}h${w}V300z`} fill={colour} />{r(0, 1) > .5 ? <path d={`M${x + 14} ${y}v-22h26v22`} fill={colour} /> : null}{Array.from({ length: rows * cols }, (_, i) => <rect key={i} x={x + gap + (i % cols) * (18 + gap)} y={y + 20 + Math.floor(i / cols) * 50} width="18" height="26" fill={lit} opacity={r(0, 1) > .45 ? .5 : .16} />)}</g>);
    x += w;
  }
  return <svg viewBox="0 0 1600 300" preserveAspectRatio="none" className={className} aria-hidden>{houses}</svg>;
}
/** The answer first, in large type. Each word takes its ink as it is reached; it can be read before that. */
export function Lit({ children }: { children: string }) {
  const words = children.split(' ');
  return <>{words.map((w, i) => <span key={i} className="lit" style={vars({ '--i': (i / words.length).toFixed(3) })}>{w} </span>)}</>;
}

const tiles = ['bg-mango', 'bg-sky', 'bg-pistachio', 'bg-[#f0a4d3]', 'bg-mango'] as const;
/** People with a hand up. Press a question and the person who asked stands taller. The answers are always in the HTML. */
export function Askers({ l, items, from = 0 }: { l: Locale; items: { q: string; a: ReactNode }[]; from?: number }) {
  return (
    <div className="grid gap-6 md:gap-9">{items.map((x, i) => { const k = (i + from) % armsUp.length; return (
      <div key={x.q} className={`asker grid grid-cols-[4.6rem_1fr] items-end gap-4 md:grid-cols-[9rem_1fr] md:gap-8 ${i % 2 ? 'md:ms-[12%]' : 'md:me-[12%]'}`} style={vars({ '--i': i })}>
        <span aria-hidden className={`asker-tile relative block h-24 self-start rounded-b-2xl border-[5px] border-ink md:h-40 md:border-[7px] ${tiles[k]}`}><span className="asker-clip absolute inset-x-0 bottom-0 overflow-hidden"><Pic img={armsUp[k]!} l={l} alt="" sizes="9rem" className="asker-who absolute start-1/2 top-0 h-[17rem] w-auto max-w-none md:h-[27rem]" /></span></span>
        <details className="asker-said group relative rounded-[1.6rem] border-[5px] border-ink bg-surface text-ink md:rounded-[2.2rem] md:border-[7px]">
          <summary className="flex min-h-20 cursor-pointer list-none items-center justify-between gap-5 px-5 py-4 font-display text-xl font-extrabold leading-snug md:min-h-28 md:px-9 md:text-4xl md:leading-snug [&::-webkit-details-marker]:hidden">{x.q}<span aria-hidden className="relative size-9 shrink-0 rounded-full bg-mango before:absolute before:inset-x-2 before:top-1/2 before:-mt-[3px] before:h-1.5 before:bg-on-line after:absolute after:inset-y-2 after:left-1/2 after:-ml-[3px] after:w-1.5 after:bg-on-line after:transition-transform group-open:after:scale-y-0 md:size-12" /></summary>
          <div className="max-w-3xl px-5 pb-6 text-lg leading-loose md:px-9 md:pb-9 md:text-xl md:leading-loose">{x.a}</div>
        </details>
      </div>); })}</div>
  );
}

export type Ride = 'bus' | 'walk' | 'metro' | 'pile' | 'hands' | 'bag';
/** How a page ends: something arrives, and there is room on it. */
export function RideIn({ l, ride, dark }: { l: Locale; ride: Ride; dark: boolean }) {
  const ground = dark ? '#ffa91f' : '#2b0f25';
  return (
    <div aria-hidden className={`mir relative min-h-[17rem] flex-1 md:min-h-[24rem] ride-${ride}`} dir="ltr">
      <Drive />
      {ride === 'bus' || ride === 'walk' || ride === 'pile' ? <Skyline seed={ride.length + 3} className="absolute inset-x-0 bottom-[14%] h-[62%] w-full opacity-[.13]" lit={dark ? '#2b0f25' : '#fff'} /> : null}
      {ride === 'bus' ? <><i className="absolute inset-x-0 bottom-0 h-[15%]" style={{ background: ground }} /><i className="absolute inset-x-0 bottom-[6.5%] h-1.5 bg-[repeating-linear-gradient(90deg,#fff_0_3rem,transparent_3rem_6rem)] opacity-80" />
        <Pic img={standing[0]} l={l} alt="" sizes="14rem" className="absolute bottom-[12%] right-[6%] h-[66%] w-auto max-w-none max-md:right-[2%] max-md:h-[46%]" /><Pic img={armsUp[2]} l={l} alt="" sizes="14rem" className="ride-hail absolute bottom-[12%] right-[17%] h-[72%] w-auto max-w-none max-md:right-[18%] max-md:h-[50%]" />
        <span className="ride-vehicle absolute bottom-[5%] left-[16%] h-[62%] max-md:left-[-14%] max-md:h-[40%]"><Pic img={microbus} l={l} alt="" sizes="60vw" className="ride-bob h-full w-auto max-w-none" /></span></> : null}
      {ride === 'walk' ? <><i className="absolute inset-x-0 bottom-0 h-[12%]" style={{ background: ground }} />{walkers.map((w, i) => <span key={w.name} className="ride-step absolute bottom-[7%] h-[70%]" style={vars({ '--k': i, left: `${i * 13 - 2}%`, '--s': [22, 46, 14, 38, 60, 26, 50, 18][i]!, zIndex: i % 3 })}><Pic img={w} l={l} alt="" sizes="14rem" className="ride-bob h-full w-auto max-w-none" style={{ animationDelay: `${i * -.17}s` }} /></span>)}</> : null}
      {ride === 'metro' ? <><i className="absolute inset-x-0 bottom-0 h-[9%]" style={{ background: ground }} /><div className="ride-train absolute bottom-[7%] left-[-15%] flex h-[84%] w-[190%] items-stretch gap-[2.5%] rounded-t-[3rem] border-[10px] border-b-[26px] border-[#2b0f25] bg-[#f6f3ec] px-[3%] pb-[2.4%] pt-[2.6%] shadow-[inset_0_-3.4rem_0_#1fa9d6] md:w-[130%]">
        {Array.from({ length: 5 }, (_, i) => i % 2 ? <span key={i} className="relative w-[19%] overflow-hidden border-[8px] border-b-0 border-[#2b0f25] bg-[#ffe3b0]"><Pic img={i === 1 ? armsUp[3] : armsUp[0]} l={l} alt="" sizes="14rem" className="absolute bottom-[-8%] left-1/2 h-[96%] w-auto max-w-none -translate-x-1/2" /><i className="ride-door ride-door-a absolute inset-y-0 left-0 w-1/2 border-r-4 border-[#2b0f25] bg-[#e6e1d6]"><i className="absolute inset-x-[18%] top-[9%] h-[42%] rounded-xl border-[6px] border-[#2b0f25] bg-[#8fc9dd]" /></i><i className="ride-door ride-door-b absolute inset-y-0 right-0 w-1/2 border-l-4 border-[#2b0f25] bg-[#e6e1d6]"><i className="absolute inset-x-[18%] top-[9%] h-[42%] rounded-xl border-[6px] border-[#2b0f25] bg-[#8fc9dd]" /></i></span>
          : <span key={i} className="relative mb-[4%] mt-[1.5%] flex-1 overflow-hidden rounded-[1.6rem] border-[8px] border-[#2b0f25] bg-[#bfe3ee]"><Pic img={walkers[[1, 0, 6, 0, 4][i]!]!} l={l} alt="" sizes="14rem" className="absolute left-[12%] top-[14%] h-[190%] w-auto max-w-none" /><Pic img={standing[i === 2 ? 1 : 0]} l={l} alt="" sizes="14rem" className="absolute left-[54%] top-[8%] h-[190%] w-auto max-w-none" /></span>)}</div></> : null}
      {ride === 'pile' ? <><i className="absolute inset-x-0 bottom-0 h-[12%]" style={{ background: ground }} /><Pic img={standing[1]} l={l} alt="" sizes="14rem" className="absolute bottom-[8%] left-[5%] h-[76%] w-auto max-w-none max-md:left-[-4%]" />{[[24, 0], [39, 0], [54, 0], [69, 0], [31, 1], [46, 1], [61, 1], [39, 2], [54, 2], [46, 3]].map(([x, y], i) => <span key={i} className="ride-drop absolute w-[17%] max-md:w-[23%]" style={vars({ '--k': i, left: `${x}%`, bottom: `${2 + y! * 20.5}%` })}><Pic img={parcel} l={l} alt="" sizes="18vw" className="w-full" /></span>)}</> : null}
      {ride === 'hands' ? <>{hands.map((h, i) => <span key={h.name} className="ride-hand absolute bottom-[-46%] h-[104%]" style={vars({ '--k': i, left: `${8 + i * 24}%` })}><Pic img={h} l={l} alt="" sizes="12rem" className="h-full w-auto max-w-none" /></span>)}<span className="ride-tossed absolute bottom-[50%] left-[1%] w-[20%] max-md:w-[28%]"><Pic img={parcel} l={l} alt="" sizes="20vw" className="w-full" /></span></> : null}
      {ride === 'bag' ? <>{[[34, 0], [47, 1], [41, 2]].map(([x, k]) => <span key={k} className="ride-into absolute top-0 w-[16%] max-md:w-[26%]" style={vars({ '--k': k!, left: `${x}%` })}><Pic img={parcel} l={l} alt="" sizes="20vw" className="w-full" /></span>)}<span className="ride-bag absolute bottom-[-22%] left-1/2 h-[104%] -translate-x-1/2"><Pic img={bag} l={l} alt="" sizes="40vw" className="h-full w-auto max-w-none" /></span></> : null}
    </div>
  );
}
