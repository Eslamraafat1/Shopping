import type { ReactNode } from 'react';
import type { Locale } from '@/config/brand';
import { Pic } from '@/components/ui/pic';
import microbus from '@/images/cut-microbus';
import parcel from '@/images/cut-parcel';
import { tFor } from '@/lib/pair';
import { armsUp, standing, walkers } from './cast';
import { Skyline, vars } from './shared';

/** The street goes by behind a microbus, and each stop holds up what a parcel left there would pay. */
export function Street({ l, pays }: { l: Locale; pays: string[] }) {
  return (
    <div aria-hidden className="mir relative min-h-[17rem] flex-1 overflow-hidden text-[#2b0f25]" dir="ltr">
      <div className="glide absolute inset-x-0 bottom-[17%] flex h-[78%] w-[260vw] [--t:70s] md:w-[200vw]"><Skyline seed={3} colour="#f59a12" lit="#ffd48a" className="h-full w-1/2 shrink-0" /><Skyline seed={3} colour="#f59a12" lit="#ffd48a" className="h-full w-1/2 shrink-0" /></div>
      <div className="glide absolute inset-x-0 bottom-[17%] flex h-[52%] w-[260vw] [--t:38s] md:w-[200vw]"><Skyline seed={8} colour="#d97a08" lit="#ffe3ae" className="h-full w-1/2 shrink-0" /><Skyline seed={8} colour="#d97a08" lit="#ffe3ae" className="h-full w-1/2 shrink-0" /></div>
      <i className="absolute inset-x-0 bottom-0 h-[18%] bg-[#4a2741]" /><i className="absolute inset-x-0 bottom-[16.5%] h-[3.5%] bg-[#f1dcc0]" />
      <i className="glide absolute bottom-[6%] left-0 block h-2 w-[260vw] bg-[repeating-linear-gradient(90deg,#ffe3ae_0_5vw,transparent_5vw_10vw)] [--t:20s] md:w-[200vw]" />
      <div className="glide absolute bottom-[18%] left-0 flex h-[74%] w-[440vw] calm:left-[44vw] [--t:30s] md:w-[260vw]">{[0, 1].map((half) => <div key={half} className="flex h-full w-1/2 shrink-0 justify-around">{pays.map((x, i) => <span key={i} className="relative flex h-full items-end"><span className="relative flex h-full flex-col items-center justify-end"><b className="unmir whitespace-nowrap rounded-lg border-[6px] border-[#2b0f25] bg-white px-3 py-1 font-display text-xl font-extrabold md:text-3xl" dir="auto">{x}</b><i className="h-[52%] w-2.5 bg-[#2b0f25]" /></span><Pic img={[armsUp[2], standing[1], armsUp[3], standing[0]][i % 4]!} l={l} alt="" sizes="9rem" className="ms-2 h-[58%] w-auto max-w-none" /></span>)}</div>)}</div>
      <span className="absolute bottom-[3%] left-[8%] h-[56%] md:left-[14%] md:h-[66%]"><Pic img={microbus} l={l} priority alt="" sizes="(min-width: 768px) 46vw, 90vw" className="ride-bob h-full w-auto max-w-none" /></span>
    </div>
  );
}

const tapes = ['#ffa91f', '#1fa9d6', '#a4cf3f', '#f0a4d3', '#6a1b52', '#d9572f', '#ffa91f', '#1fa9d6'];
/** People walking past, each with something written over their head. `back` sends a second, smaller row the other way. */
export function Parade({ l, says, back = false, className = '' }: { l: Locale; says?: string[]; back?: boolean; className?: string }) {
  const row = (list: readonly (typeof walkers)[number][], far: boolean): ReactNode => <div className={`stroll absolute left-0 flex w-[640vw] md:w-[210vw] ${far ? 'stroll-back bottom-[22%] h-[56%] [--t:70s]' : 'bottom-0 h-full [--t:46s]'}`}>{[0, 1].map((half) => <div key={half} className="flex h-full w-1/2 shrink-0 items-end justify-around">{list.map((w, i) => <span key={w.name} className={`relative flex flex-col items-center justify-end ${far ? 'h-full' : says ? 'h-full' : 'h-[88%]'}`}>{says && !far ? <b className="unmir mb-2 whitespace-nowrap rounded-full border-[5px] border-[#2b0f25] px-4 py-0.5 font-display text-lg font-extrabold md:text-2xl" style={{ background: tapes[i], color: i === 4 || i === 5 ? '#fff' : '#2b0f25' }}>{says[i % says.length]}</b> : null}<Pic img={w} l={l} alt="" sizes="10rem" className={`ride-bob w-auto max-w-none ${says && !far ? 'h-[78%]' : 'h-full'} ${far ? '-scale-x-100' : ''}`} style={{ animationDelay: `${i * -.13}s` }} /></span>)}</div>)}</div>;
  return <div aria-hidden className={`mir relative h-[38svh] min-h-[16rem] overflow-hidden ${className}`} dir="ltr">{back ? row([...walkers].reverse(), true) : null}{row(walkers, false)}</div>;
}

/** Two strangers, one lamp. They meet under it, the parcel changes hands, and both go on. */
export function Meet({ l }: { l: Locale }) {
  const t = tFor(l);
  return (
    <div aria-hidden className="mir relative h-[50svh] min-h-[21rem] overflow-hidden bg-[#2b0f25]" dir="ltr">
      <div className="absolute inset-0 bg-[radial-gradient(46%_92%_at_50%_100%,#ffcf7a_0,#a8605a_42%,#2b0f25_100%)]" />
      <Skyline seed={5} colour="#1c0a18" lit="#ffcf7a" className="absolute inset-x-0 bottom-[14%] h-[66%] w-full opacity-60" />
      <i className="absolute inset-x-0 bottom-0 h-[15%] border-t-8 border-[#1c0a18] bg-[#6a4a62]" /><i className="absolute bottom-[3%] left-1/2 h-[9%] w-[34rem] max-w-[90vw] -translate-x-1/2 rounded-[50%] bg-[#ffcf7a] opacity-60" />
      <svg viewBox="0 0 120 170" className="meet-pin absolute left-1/2 top-[4%] h-[27%] -translate-x-1/2"><path d="M60 162C28 112 12 88 12 60a48 48 0 1 1 96 0c0 28-16 52-48 102Z" fill="#ffa91f" stroke="#1c0a18" strokeWidth="10" /><circle cx="60" cy="60" r="19" fill="#fff" stroke="#1c0a18" strokeWidth="10" /></svg>
      <span className="meet-a absolute bottom-[6%] left-1/2 h-[60%]"><Pic img={walkers[1]} l={l} alt="" sizes="16rem" className="ride-bob h-full w-auto max-w-none" /></span>
      <span className="meet-b absolute bottom-[6%] left-1/2 h-[58%]"><Pic img={walkers[2]} l={l} alt="" sizes="16rem" className="ride-bob h-full w-auto max-w-none -scale-x-100" /></span>
      <span className="meet-box absolute bottom-[29%] left-1/2 w-24 md:w-32"><Pic img={parcel} l={l} alt="" sizes="8rem" className="w-full" /></span>
      <b className="meet-say absolute left-1/2 top-[9%] ml-20 rounded-[1.4rem] border-[6px] border-[#1c0a18] bg-white px-3 py-1 font-display text-lg font-extrabold whitespace-nowrap text-[#2b0f25] md:px-5 md:text-4xl max-md:ml-8"><span className="unmir block">{t('الكود مظبوط', 'Code is right')}</span></b>
    </div>
  );
}

/** Five stamps come down on one parcel. Without all five it does not move. */
export function Stamps({ l, words }: { l: Locale; words: string[] }) {
  const at = [[6, 8, -14], [66, 2, 11], [-6, 52, 9], [74, 46, -10], [34, 70, 5]] as const, inks = ['#ffa91f', '#1fa9d6', '#a4cf3f', '#f0a4d3', '#ffa91f'];
  return (
    <div aria-hidden className="stamps relative mx-auto aspect-[11/9] w-full max-w-[44rem]">
      <span className="stamps-box absolute inset-[7%]"><Pic img={parcel} l={l} alt="" sizes="(min-width: 1024px) 44vw, 90vw" className="size-full object-contain" /></span>
      {words.map((w, i) => <span key={w} className="stamp absolute grid aspect-square w-[31%] place-items-center rounded-full border-[8px] border-[#2b0f25] text-center font-display text-[clamp(1.1rem,2.5vw,2.5rem)] font-extrabold leading-tight text-[#2b0f25]" style={vars({ '--k': i, '--r': `${at[i]![2]}deg`, left: `${at[i]![0]}%`, top: `${at[i]![1]}%`, background: inks[i]! })}><i className="absolute inset-[7%] rounded-full border-4 border-dashed border-[#2b0f25]" />{w}</span>)}
    </div>
  );
}

const tracks = [['M-20 70H300l90 90h330l110-110h420', '#ffa91f'], ['M-20 230h210l120-120h270l130 130h540', '#1fa9d6'], ['M120 340V250l110-110h560l90 90v110', '#a4cf3f'], ['M-20 300h520l150-150V-20', '#d9572f'], ['M1220 300H930L760 130V-20', '#a23c84']] as const;
/** The lines draw themselves, and then people start riding them. */
export function Network({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 1200 320" preserveAspectRatio="xMidYMid slice" className={`mir ${className}`} fill="none" aria-hidden>
      {tracks.map(([d, c], i) => <g key={d}><path d={d} stroke="#2b0f25" strokeWidth="26" className="net-line" pathLength={1} style={vars({ '--k': i })} /><path d={d} stroke={c} strokeWidth="15" className="net-line" pathLength={1} style={vars({ '--k': i })} /></g>)}
      {([[300, 70], [390, 160], [720, 160], [310, 110], [580, 110], [710, 240], [650, 150], [830, 50]] as const).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="13" fill="#fff" stroke="#2b0f25" strokeWidth="8" className="net-stop" style={vars({ '--k': i })} />)}
      {tracks.flatMap(([d], i) => [0, 1, 2].map((k) => <circle key={`${i}${k}`} r="10" fill="#fff" stroke="#2b0f25" strokeWidth="6" className="rail-dot" style={vars({ offsetPath: `path('${d}')`, '--d': `${15 + i * 3}s`, '--o': (k / 3 + i * .07).toFixed(2) })} />))}
    </svg>
  );
}

/** A light passes over a plain parcel and shows everything the system knows about it. */
export function Xray({ l, facts }: { l: Locale; facts: [string, string][] }) {
  const spots = ['left-[4%] top-[12%]', 'right-[4%] top-[8%]', 'left-[8%] bottom-[14%]', 'right-[6%] bottom-[20%]'];
  return (
    <div aria-hidden className="xray relative aspect-[11/8] w-full overflow-hidden border-[8px] border-[#2b0f25] bg-[#ffe9c7]">
      <Pic img={parcel} l={l} alt="" sizes="(min-width: 1024px) 45vw, 100vw" className="absolute inset-[6%] size-[88%] object-contain" />
      <div className="xray-in absolute inset-0 bg-[#12222f] bg-[linear-gradient(#2c5a72_1px,transparent_1px),linear-gradient(90deg,#2c5a72_1px,transparent_1px)] bg-[length:34px_34px]">
        <Pic img={parcel} l={l} alt="" sizes="(min-width: 1024px) 45vw, 100vw" className="absolute inset-[6%] size-[88%] object-contain opacity-70 [filter:grayscale(1)_invert(1)_contrast(1.5)_sepia(1)_hue-rotate(155deg)_saturate(3)]" />
        {facts.map(([a, b], i) => <span key={a} className={`absolute max-w-[44%] border-s-[6px] border-[#ffa91f] bg-[#12222f] px-3 py-1 text-white ${spots[i]}`}><span className="block text-sm md:text-lg">{a}</span><b className="font-display text-lg font-extrabold leading-snug text-[#5cc8ec] md:text-3xl md:leading-snug">{b}</b></span>)}
      </div>
      <i className="xray-bar absolute inset-0"><i className="absolute inset-y-0 right-0 w-4 bg-[#ffa91f] shadow-[0_0_50px_18px_#ffa91f99]" /></i>
    </div>
  );
}
