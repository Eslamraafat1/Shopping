import type { ReactNode } from 'react';
import type { Locale } from '@/config/brand';
import { H2, pad, Sec } from '@/components/pages/base';
import { Drive } from '@/components/pages/drive';
import { To } from '@/components/site/go';
import { Pic } from '@/components/ui/pic';
import bagSeen from '@/images/cut-bag-xray';
import parcel from '@/images/cut-parcel';
import van from '@/images/cut-van';
import { num } from '@/lib/format';
import { tFor } from '@/lib/pair';
import { armsUp, standing, walkers } from './cast';
import { Skyline, vars } from './shared';

type Row = readonly [string, string];
const inkOn = ['#2b0f25', '#2b0f25', '#2b0f25', '#fff', '#2b0f25'], paints = ['#ffa91f', '#1fa9d6', '#a4cf3f', '#6a1b52', '#f0a4d3'];

/** Carriage doors: each choice opens from the middle over the one before it and fills the screen. */
export function Doors({ l, title, items, foot }: { l: Locale; title: string; items: readonly Row[]; foot?: string }) {
  const who = [walkers[1], armsUp[2], walkers[6], standing[1], armsUp[0]];
  return (
    <Sec pin={items.length + .8} label={title} className="bg-[#2b0f25]"><Drive pin steps={items.length} />
      <div className="stage flex flex-col">
        <div className={`${pad} relative z-20 bg-[#2b0f25] py-5 text-white md:py-7`}><h2 className="text-[clamp(1.6rem,3.6vw,3.6rem)] font-extrabold leading-[1.25]">{title}</h2>{foot ? <p className="mt-1 max-w-4xl text-base md:text-xl">{foot}</p> : null}</div>
        <ul className="relative flex-1">{items.map(([a, b], i) => <li key={a} data-at={i} className="door-leaf relative overflow-hidden px-4 py-10 md:px-10 xl:px-16 live:absolute live:inset-0" style={{ background: paints[i], color: inkOn[i], zIndex: i }}>
          <span aria-hidden className="mir absolute inset-y-0 left-[56%] right-0 rtl:left-0 rtl:right-[56%]" dir="ltr"><i className="absolute bottom-[-30%] left-[10%] aspect-square h-[120%] rounded-full bg-white/25" /><span className="door-who absolute bottom-[-14%] left-[22%] h-[96%] max-md:left-0 max-md:h-[62%]"><Pic img={who[i % who.length]!} l={l} alt="" sizes="40vw" className="h-full w-auto max-w-none" /></span></span>
          <div className="relative flex h-full max-w-[60%] flex-col justify-center max-md:max-w-none max-md:justify-start"><span aria-hidden className="font-display text-xl font-bold md:text-3xl">{num(i + 1, l)} / {num(items.length, l)}</span><h3 className="font-display text-[clamp(3.6rem,min(9.4vw,20svh),11rem)] font-extrabold leading-[1.3]">{a}</h3><p className="mt-3 max-w-2xl text-xl leading-relaxed max-md:max-w-[17rem] md:text-3xl md:leading-relaxed">{b}</p></div></li>)}</ul>
      </div></Sec>
  );
}

/** What others are shown of you. The bars slide over whatever is nobody's business. */
export function Redact({ l, rows }: { l: Locale; rows: { k: string; v: string; hide?: boolean }[] }) {
  const t = tFor(l);
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-[46rem] rotate-[-2deg] border-[8px] border-[#2b0f25] bg-[#fff8ea] px-5 pb-8 pt-6 text-[#2b0f25] shadow-[14px_14px_0_#2b0f25] md:px-10 md:pb-12 rtl:rotate-[2deg] rtl:shadow-[-14px_14px_0_#2b0f25]">
      <p className="flex items-baseline justify-between border-b-[6px] border-[#2b0f25] pb-3 font-display text-xl font-extrabold md:text-3xl"><span>{t('اللي غيرك بيشوفه عنك', 'What others see of you')}</span><span className="text-base font-bold">{t('مثال', 'Example')}</span></p>
      <dl>{rows.map((r, i) => <div key={r.k} className="flex flex-wrap items-baseline justify-between gap-x-6 border-b-2 border-[#2b0f25]/25 py-3 md:py-5"><dt className="text-lg md:text-xl">{r.k}</dt><dd className="relative font-display text-2xl font-extrabold md:text-4xl"><span>{r.v}</span>{r.hide ? <i className="ink-bar absolute -inset-x-3 inset-y-0 bg-[#2b0f25]" style={vars({ '--k': i })} /> : null}</dd></div>)}</dl>
    </div>
  );
}

/** A road with bends, and someone already on it. */
export function Road({ l, title, items }: { l: Locale; title: string; items: readonly Row[] }) {
  const d = 'M-30 420H230q70 0 70-70V130q0-70 70-70H530q70 0 70 70V350q0 70 70 70H830q70 0 70-70V130q0-70 70-70h270', at = ['md:start-[3%] md:top-[10%]', 'md:start-[29%] md:top-[31%]', 'md:start-[54%] md:top-[10%]', 'md:start-[79.5%] md:top-[31%]'];
  return (
    <Sec className="overflow-hidden bg-sky py-16 text-on-line md:py-24"><Drive /><div className={pad}><H2>{title}</H2></div>
      <div className="road relative mt-10 md:mt-4 md:aspect-[1200/480]">
        <svg viewBox="0 0 1200 480" className="mir absolute inset-0 hidden size-full md:block" fill="none" aria-hidden><path d={d} stroke="#2b0f25" strokeWidth="74" /><path d={d} stroke="#fff" strokeWidth="5" strokeDasharray="26 24" /><g className="road-lit"><path d={d} stroke="#ffa91f" strokeWidth="50" /><path d={d} stroke="#2b0f25" strokeWidth="5" strokeDasharray="26 24" /></g><g className="road-me" style={{ offsetPath: `path('${d}')` }}><circle r="38" fill="#fff" stroke="#2b0f25" strokeWidth="13" /><circle r="13" fill="#ffa91f" /></g></svg>
        <i aria-hidden className="absolute inset-y-0 start-7 w-6 rounded-full border-[5px] border-[#2b0f25] bg-mango md:hidden" />
        <ol className="grid gap-10 md:block">{items.map(([a, b], i) => <li key={a} className={`relative ps-20 pe-4 md:absolute md:w-[18%] md:p-0 ${at[i]}`}><span aria-hidden className="absolute start-3 top-1 grid size-14 place-items-center rounded-full border-[7px] border-[#2b0f25] bg-white font-display text-2xl font-extrabold text-[#2b0f25] md:static md:mb-2 xl:size-16">{num(i + 1, l)}</span><h3 className="font-display text-3xl font-extrabold leading-snug md:text-2xl lg:text-3xl xl:text-4xl xl:leading-snug">{a}</h3><p className="mt-1 text-lg md:text-base xl:text-xl">{b}</p></li>)}</ol>
      </div></Sec>
  );
}

/** A coin rolls down the steps the money takes, and drops off each one. */
export function Coin({ l, items, className = '' }: { l: Locale; items: readonly Row[]; className?: string }) {
  return (
    <div className={`coin relative ${className}`} style={vars({ '--n': items.length })}>
      <span aria-hidden className="coin-path mir max-md:hidden" dir="ltr"><span className="coin-x"><span className="coin-y"><span className="coin-disc grid size-28 place-items-center rounded-full border-[9px] border-[#2b0f25] bg-[#ffcf4a] font-display text-5xl font-extrabold text-[#2b0f25] shadow-[inset_0_0_0_7px_#ffa91f] xl:size-36 xl:text-6xl"><span className="unmir">{tFor(l)('ج', 'E£')}</span></span></span></span></span>
      <ol className="grid gap-8 md:flex md:gap-0">{items.map(([a, b], i) => <li key={a} className="flex-1 md:mt-[calc(var(--k)*5.5rem+7rem)] xl:mt-[calc(var(--k)*5.5rem+9rem)]" style={vars({ '--k': i })}><i aria-hidden className="block h-5 border-y-[5px] border-current md:h-7" style={{ background: paints[i] }} /><div className="md:pe-6"><h3 className="pt-4 font-display text-3xl font-extrabold leading-snug lg:text-4xl xl:text-5xl xl:leading-snug">{a}</h3><p className="mt-2 text-lg md:text-xl">{b}</p></div></li>)}</ol>
    </div>
  );
}

/** Two loops, one clock. The left half shows what goes in, the right half shows what the scanner made of it. */
export function Belt({ l, goIn, comeOut, stop = false }: { l: Locale; goIn: ReactNode[]; comeOut: ReactNode[]; stop?: boolean }) {
  const loop = (xs: ReactNode[], side: string) => <div className={`belt-side absolute inset-0 ${side}`}><div className="belt-run flex h-full w-max">{[0, 1].map((h) => <div key={h} className="flex h-full shrink-0">{[...xs, ...xs].map((x, i) => <span key={i} className="flex w-[13rem] items-end justify-center md:w-[21rem]">{x}</span>)}</div>)}</div></div>;
  return (
    <div aria-hidden className="mir relative h-[17rem] overflow-hidden md:h-[25rem]" dir="ltr">
      <div className="absolute inset-x-0 bottom-[4.6rem] top-0 md:bottom-[6.6rem]">{loop(goIn, 'belt-in')}{loop(comeOut, 'belt-out')}</div>
      <div className="belt-floor absolute inset-x-0 bottom-0 h-[4.6rem] border-y-[8px] border-[#120610] bg-[#4a3a48] md:h-[6.6rem]" />
      <div className={`absolute bottom-[2rem] left-1/2 top-0 w-36 -translate-x-1/2 border-[10px] border-[#120610] md:bottom-[3rem] md:w-60 md:border-[14px] ${stop ? 'bg-[#ad1f2d]' : 'bg-[#1fa9d6]'}`}><Pic img={bagSeen} l={l} alt="" sizes="15rem" className="absolute left-1/2 top-[16%] h-[62%] w-auto max-w-none -translate-x-1/2 opacity-90" /><i className="belt-lamp absolute inset-y-0 left-1/2 w-2 bg-white shadow-[0_0_30px_12px_#fff9]" /></div>
    </div>
  );
}
export const Word = ({ children, bad = false }: { children: string; bad?: boolean }) => <b className={`unmir mb-5 whitespace-nowrap border-[6px] px-5 py-2 font-display text-2xl font-extrabold md:text-4xl md:leading-normal ${bad ? 'rotate-[-7deg] border-[#ad1f2d] bg-white text-[#ad1f2d] line-through decoration-[6px]' : 'border-[#120610] bg-[#fff8ea] text-[#2b0f25]'}`} dir="auto">{children}</b>;
export const Boxed = ({ l }: { l: Locale }) => <Pic img={parcel} l={l} alt="" sizes="14rem" className="w-36 md:w-60" />;

/** Leaves of a calendar. Each one flips up and away, and the next day is under it. */
export function Calendar({ title, items, className }: { title: string; items: readonly Row[]; className: string }) {
  return (
    <Sec pin={items.length + .6} label={title} className={className}><Drive pin steps={items.length} />
      <div className={`stage ${pad} grid content-center gap-8 py-14 live:py-4 lg:grid-cols-[1fr_1.5fr] lg:items-center lg:gap-16`}><H2 className="text-[clamp(2.1rem,6vw,6rem)]">{title}</H2>
        <div className="relative"><span aria-hidden className="absolute -top-5 z-30 flex w-full justify-around">{[0, 1, 2, 3, 4].map((i) => <i key={i} className="h-11 w-4 rounded-full border-4 border-[#2b0f25] bg-[#d8d2c6] md:h-14 md:w-5" />)}</span>
          <ol className="leaves relative grid gap-5 live:block live:h-[min(58svh,34rem)]">{items.map(([a, b], i) => <li key={a} data-at={i + 1} className="leaf flex flex-col border-[8px] border-[#2b0f25] bg-[#fffdf7] text-[#2b0f25] live:absolute live:inset-0" style={{ zIndex: 20 - i }}><span aria-hidden className="block h-12 shrink-0 border-b-[8px] border-[#2b0f25] md:h-16" style={{ background: paints[i % 3] }} /><div className="flex flex-1 flex-col justify-center px-5 py-6 md:px-12"><h3 className="font-display text-[clamp(2.8rem,8.4vw,8.4rem)] font-extrabold leading-[1.2]">{a}</h3><p className="mt-2 max-w-3xl text-xl leading-relaxed md:text-3xl md:leading-relaxed">{b}</p></div></li>)}</ol></div>
      </div></Sec>
  );
}

/** Levels as real stairs: the higher the step, the more you may carry. */
export function Climb({ l, items }: { l: Locale; items: { name: string; lines: readonly Row[] }[] }) {
  return (
    <div className="climb relative mt-10 md:mt-20"><ol className="grid gap-3 md:flex md:items-end md:gap-0">{items.map((x, i) => <li key={x.name} className="climb-step relative border-[7px] border-ink text-on-line max-md:w-[calc(64%+var(--k)*9%)] md:-ms-[7px] md:flex-1 md:first:ms-0" style={vars({ '--k': i, background: paints[i]!, color: inkOn[i]!, '--h': `${22 + i * 3.4}rem` })}>
      {i === items.length - 1 ? <span aria-hidden className="mir absolute bottom-full left-[12%] h-56 max-md:hidden xl:h-72" dir="ltr"><Pic img={armsUp[1]} l={l} alt="" sizes="16rem" className="h-full w-auto max-w-none" /></span> : i === 1 ? <span aria-hidden className="mir absolute bottom-full left-[14%] h-44 max-md:hidden xl:h-56" dir="ltr"><Pic img={walkers[3]} l={l} alt="" sizes="16rem" className="ride-bob h-full w-auto max-w-none" /></span> : null}
      <div className="flex items-start gap-4 p-3 md:block md:p-4 xl:p-5"><h3 className="font-display text-6xl font-extrabold leading-[1.1] md:text-7xl xl:text-8xl"><span className="sr-only">{tFor(l)('المستوى', 'Level')} </span>{x.name}</h3><dl className="grid flex-1 gap-1 md:mt-2 md:gap-2">{x.lines.map(([a, b]) => <div key={a} className="max-md:flex max-md:flex-wrap max-md:justify-between max-md:gap-x-3"><dt className="text-sm md:text-base">{a}</dt><dd className="font-display font-extrabold leading-snug md:text-xl xl:text-2xl xl:leading-snug">{b}</dd></div>)}</dl></div></li>)}</ol></div>
  );
}

/** Two sides of one agreement slide in and close on each other. */
export function Halves({ children, className = '' }: { children: [ReactNode, ReactNode]; className?: string }) {
  return <Sec className={`halves grid overflow-hidden lg:grid-cols-2 ${className}`}><Drive /><div className="half half-a grid">{children[0]}</div><div className="half half-b grid">{children[1]}</div><span aria-hidden className="half-seal absolute left-1/2 top-1/2 z-10 grid size-36 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[10px] border-[#2b0f25] bg-white max-lg:hidden"><svg viewBox="0 0 60 60" className="w-20" fill="none" stroke="#2b0f25" strokeWidth="9"><path d="m10 32 14 14 27-32" /></svg></span></Sec>;
}

/** Things that are not on the bill, crossed out word by word. */
export function Struck({ items }: { items: string[] }) {
  return <ul className="mt-8 grid gap-3 font-display text-[clamp(1.6rem,3.1vw,3.1rem)] font-extrabold leading-[1.5]">{items.map((x, k) => <li key={x}>{x.split(' ').map((w, i, all) => <span key={i} className="struck" style={vars({ '--i': (k * .16 + (i / all.length) * .14).toFixed(3) })}>{w}{i < all.length - 1 ? ' ' : ''}</span>)}</li>)}</ul>;
}

/** Cards that hang from one nail and settle a little crooked. */
export function Nailed({ items }: { items: readonly Row[] }) {
  return <dl className="mt-14 grid gap-x-8 gap-y-14 lg:grid-cols-3">{items.map(([a, b], i) => <div key={a} className="nailed relative border-[8px] border-[#ff8b95] bg-[#fff8ea] px-6 pb-8 pt-12 text-[#2b0f25] md:px-8" style={vars({ '--k': i, '--r': `${[-3, 2, -1.5][i % 3]}deg` })}><i aria-hidden className="absolute left-1/2 top-3 size-6 -translate-x-1/2 rounded-full border-[5px] border-[#2b0f25] bg-[#ff8b95]" /><dt className="font-display text-3xl font-extrabold leading-snug md:text-4xl md:leading-snug">{a}</dt><dd className="mt-3 text-xl leading-relaxed">{b}</dd></div>)}</dl>;
}

/** One parcel, four pairs of hands, and always exactly one name beside it. */
export function Baton({ l, title, lead, items }: { l: Locale; title: string; lead: string; items: { when: string; who: string; what: string }[] }) {
  const t = tFor(l), people = [standing[0], walkers[3], armsUp[3], walkers[6]];
  return (
    <Sec pin={4.6} label={title} className="bg-[#f0a4d3] text-[#2b0f25]"><Drive pin steps={4} />
      <div className="stage flex flex-col justify-between py-12 live:py-6"><div className={pad}><h2 className="text-[clamp(2.1rem,min(6vw,11svh),6.4rem)] font-extrabold leading-[1.18]">{title}</h2><p className="mt-2 max-w-3xl text-lg md:text-2xl">{lead}</p></div>
        <div aria-hidden className="baton mir relative h-[42svh] min-h-[13rem] max-md:hidden max-md:live:block max-md:live:h-[36svh]" dir="ltr"><i className="absolute inset-x-0 bottom-0 h-[7%] bg-[#2b0f25]" />{people.map((p, i) => <span key={p.name} data-at={i} className="baton-who absolute bottom-[4%] flex h-[92%] w-1/4 justify-center" style={{ left: `${i * 25}%` }}><Pic img={p} l={l} alt="" sizes="20vw" className="h-full w-auto max-w-none" /></span>)}<span className="baton-x absolute bottom-[26%] left-0 w-1/4"><span className="baton-y mx-auto block w-[74%] max-w-[13rem]"><Pic img={parcel} l={l} alt="" sizes="14vw" className="w-full" /></span></span></div>
        <ol className="grid bg-[#2b0f25] text-white md:grid-cols-4 max-md:live:relative max-md:live:min-h-[11.5rem]">{items.map((x, i) => <li key={x.when} data-at={i} className="baton-note px-4 py-5 md:px-8 md:py-6 max-md:live:absolute max-md:live:inset-0"><p className="text-base md:text-lg">{x.when} <span className="sr-only">{t('الطرد مع', 'held by')}</span></p><h3 className="font-display text-4xl font-extrabold leading-snug md:text-5xl md:leading-snug">{x.who}</h3><p className="mt-1 text-lg">{x.what}</p></li>)}</ol>
      </div></Sec>
  );
}

/** A corner that starts as a dark street. Each rule builds one more piece of it. */
export function Corner({ l, title, items }: { l: Locale; title: string; items: string[] }) {
  const t = tFor(l);
  return (
    <Sec pin={6} label={title} className="bg-[#1c0a18] text-white"><Drive pin steps={7} />
      <div className="stage grid live:grid-rows-[1fr_auto] lg:grid-cols-[1.35fr_1fr] lg:live:grid-rows-1">
        <div aria-hidden className="corner relative min-h-[19rem] overflow-hidden bg-[linear-gradient(#1c0a18,#4a2442)]" dir="ltr"><Skyline seed={11} colour="#120610" lit="#ffcf7a" className="absolute inset-x-0 bottom-[17%] h-[60%] w-full" />
          <svg viewBox="0 0 800 640" preserveAspectRatio="xMidYMax slice" className="mir absolute inset-0 size-full" fill="none" stroke="#120610" strokeWidth="9" strokeLinejoin="round">
            <path d="M0 640V535h800v105Z" fill="#3a2436" />
            <g className="piece" data-at={1}><path d="M60 640l70-92h560l70 92Z" fill="#c9b7a4" /><path d="M250 548l-40 92M410 548v92M570 548l40 92" strokeWidth="5" /></g>
            <g className="piece piece-lamp" data-at={2}><path d="M170 160 40 560h320L230 160Z" fill="#ffcf7a" opacity=".5" stroke="none" /><path d="M200 555V150q0-46 46-46" strokeWidth="16" /><path d="M150 150h100l-18-46h-64Z" fill="#ffa91f" /></g>
            <g className="piece" data-at={3}><path d="M600 555V210" strokeWidth="16" /><rect x="538" y="112" width="124" height="124" rx="26" fill="#1fa9d6" /><path d="M566 206v-58l34 34 34-34v58" stroke="#fff" strokeWidth="13" /></g>
            <g className="piece" data-at={4}><path d="M330 555V330h230v225" fill="#6a1b52" /><path d="M310 330h270l-24-60H334Z" fill="#ffa91f" /><path d="M362 555V400h70v155M456 460v-60h76v60Z" fill="#ffe3ae" /></g>
            <g className="piece" data-at={5}><circle cx="446" cy="216" r="50" fill="#fff" /><path d="M446 184v34l24 16" /></g>
            <g className="piece" data-at={6}><path d="M352 270V160" strokeWidth="12" /><path d="M352 160h-92l22 32-22 32h92Z" fill="#a4cf3f" /></g>
          </svg>
          <span className="piece mir absolute bottom-[4%] left-[30%] h-[46%]" data-at={6}><Pic img={walkers[4]} l={l} alt="" sizes="14rem" className="ride-bob h-full w-auto max-w-none" /></span>
          <p className="absolute left-4 top-4 text-sm font-semibold" dir="auto">{t('رسم توضيحي', 'An illustration')}</p></div>
        <div className="flex flex-col justify-center px-4 py-8 md:px-10 live:py-5"><h2 className="text-[clamp(1.8rem,3.9vw,3.9rem)] font-extrabold leading-[1.22]">{title}</h2><ul className="mt-5 grid gap-2 text-lg md:mt-8 md:gap-4 md:text-2xl max-lg:live:relative max-lg:live:min-h-[6.5rem]">{items.map((x, i) => <li key={x} data-at={i + 1} className="corner-rule border-s-[10px] border-white/30 ps-4 max-lg:live:absolute max-lg:live:inset-x-0">{x}</li>)}</ul></div>
      </div></Sec>
  );
}

const skies = ['linear-gradient(#ffb56b,#ffe3ae)', 'linear-gradient(#7fd0ec,#dff3f8)', 'linear-gradient(#5cc8ec,#ffe3ae)', 'linear-gradient(#d9572f,#ffa91f)', 'linear-gradient(#1c0a18,#4a2a5c)'], crowds = [6, 2, 8, 4, 1];
/** The whole day in one window: the sky turns, the sun crosses, and the street fills and empties. */
export function DaySky({ l, title, items, note }: { l: Locale; title: string; items: readonly Row[]; note: string }) {
  return (
    <Sec pin={5.6} label={title} className="bg-[#2b0f25] text-white"><Drive pin steps={5} />
      <div className="stage relative flex flex-col justify-between"><div aria-hidden className="absolute inset-0 hidden live:block" dir="ltr">{skies.map((s, i) => <i key={i} data-at={i} className="sky-sheet absolute inset-0" style={{ background: s }} />)}
        <div className="mir absolute inset-0"><span className="sky-sun absolute left-0 top-0 h-[70%] w-full"><i className="absolute left-0 top-0 size-24 -translate-x-1/2 rounded-full border-[9px] border-[#2b0f25] bg-[#ffcf4a] md:size-44" /></span><Skyline seed={14} colour="#2b0f25" lit="#ffcf7a" className="absolute inset-x-0 bottom-[13%] h-[34%] w-full opacity-80" /><i className="absolute inset-x-0 bottom-0 h-[14%] bg-[#2b0f25]" />{crowds.map((n, k) => <div key={k} data-at={k} className="sky-crowd absolute inset-x-0 bottom-[8%] flex h-[34%] items-end justify-evenly">{Array.from({ length: n }, (_, i) => <span key={i} className={`h-full ${i > 3 ? 'max-md:hidden' : ''}`}><Pic img={walkers[(i + k * 3) % 8]!} l={l} alt="" sizes="10rem" className="ride-bob h-full w-auto max-w-none" style={{ animationDelay: `${i * -.16}s` }} /></span>)}</div>)}</div></div>
        <h2 className={`${pad} relative pt-8 text-[clamp(1.6rem,3.4vw,3.4rem)] font-extrabold leading-tight live:text-[#2b0f25]`}><span className="live:inline-block live:rounded-full live:border-[6px] live:border-[#2b0f25] live:bg-white live:px-6 live:py-1">{title}</span></h2>
        <ol className={`${pad} relative grid gap-8 py-8 md:grid-cols-5 live:block live:flex-1 live:p-0`}>{items.map(([a, b], i) => <li key={a} data-at={i} className={`sky-hour live:absolute live:inset-x-4 live:top-[6%] md:live:inset-x-16 ${i === 4 ? '' : 'live:text-[#2b0f25]'}`}><h3 className="font-display text-4xl font-extrabold leading-[1.2] live:text-[clamp(4rem,min(15vw,26svh),15rem)]">{a}</h3><p className="text-lg live:max-w-xl live:text-xl md:live:text-3xl">{b}</p></li>)}</ol>
        <p className={`${pad} relative pb-3 text-base`}>{note}</p>
      </div></Sec>
  );
}

/** One wheel, six questions. It turns a sixth at a time, with the parcel in the middle. */
export function Wheel({ l, title, items }: { l: Locale; title: string; items: readonly Row[] }) {
  const wedge = (i: number): string => { const a = (i * 60 - 120) * Math.PI / 180, b = (i * 60 - 60) * Math.PI / 180, q = (r: number, x: number): string => `${(300 + r * Math.cos(x)).toFixed(1)} ${(300 + r * Math.sin(x)).toFixed(1)}`; return `M${q(280, a)}A280 280 0 0 1 ${q(280, b)}L${q(130, b)}A130 130 0 0 0 ${q(130, a)}Z`; }, ink = ['#ffa91f', '#1fa9d6', '#a4cf3f', '#f0a4d3', '#ffcf4a', '#8fd6ee'];
  return (
    <Sec pin={6.4} label={title} className="bg-surface"><Drive pin steps={6} />
      <div className="stage grid gap-x-10 py-14 live:grid-rows-[1fr_auto] live:py-3 lg:grid-cols-2 lg:live:grid-rows-1">
        <div aria-hidden className="relative min-h-0 max-lg:hidden max-lg:live:block" dir="ltr"><div className="wheel absolute left-1/2 top-1/2 aspect-square h-[min(100%,41rem)] max-w-none max-lg:h-[min(100%,24rem)]"><svg viewBox="0 0 600 600" className="wheel-disc size-full">{ink.map((c, i) => <g key={c}><path d={wedge(i)} fill={c} stroke="#2b0f25" strokeWidth="12" /><text x="300" y="118" textAnchor="middle" transform={`rotate(${i * 60} 300 300)`} fill="#2b0f25" fontSize="86" fontWeight="800" className="font-display">{num(i + 1, l)}</text></g>)}</svg><i className="absolute inset-[29%] rounded-full border-[12px] border-[#2b0f25] bg-white" /><Pic img={parcel} l={l} alt="" sizes="16rem" className="absolute left-1/2 top-1/2 w-[34%] -translate-x-1/2 -translate-y-1/2" /><svg viewBox="0 0 60 60" className="absolute -top-2 left-1/2 w-[12%] -translate-x-1/2"><path d="M8 6h44L30 52Z" fill="#6a1b52" stroke="#2b0f25" strokeWidth="6" /></svg></div></div>
        <div className="flex flex-col justify-center px-4 md:px-10"><H2 className="text-[clamp(1.6rem,3vw,3rem)]">{title}</H2><dl className="mt-6 grid gap-6 live:relative live:mt-3 live:min-h-[12.5rem] lg:live:mt-8 lg:live:min-h-[24rem]">{items.map(([a, b], i) => <div key={a} data-at={i} className="wheel-word live:absolute live:inset-0"><dt className="font-display text-4xl font-extrabold leading-[1.2] live:text-[clamp(2.9rem,7.6vw,7.6rem)]">{a}</dt><dd className="mt-2 max-w-xl text-xl leading-relaxed lg:text-3xl lg:leading-relaxed">{b}</dd></div>)}</dl></div>
      </div></Sec>
  );
}

/** Parcels pile up around the van until it cannot move. Then you read why. */
export function Flood({ l, title, items }: { l: Locale; title: string; items: readonly Row[] }) {
  return (
    <Sec pin={4.4} label={title} className="bg-[#ffcf4a] text-[#2b0f25]"><Drive pin steps={3} />
      <div className="stage flex flex-col justify-between gap-6"><div className={`${pad} relative z-10 pt-10 live:pt-6`}><h2 className="font-display text-xl font-extrabold md:text-3xl">{title}</h2><ol className="mt-3 grid gap-8 live:relative live:block live:min-h-[15rem]">{items.map(([a, b], i) => <li key={a} data-at={i} className="flood-word live:absolute live:inset-0"><h3 className="font-display text-[clamp(3.2rem,min(10vw,17svh),10.5rem)] font-extrabold leading-[1.15]">{a}</h3><p className="mt-2 max-w-4xl text-xl leading-relaxed md:text-3xl md:leading-relaxed">{b}</p></li>)}</ol></div>
        <div aria-hidden className="mir relative h-[15rem] shrink-0 md:h-[44svh]" dir="ltr"><i className="absolute inset-x-0 bottom-0 h-[10%] bg-[#2b0f25]" /><span className="absolute bottom-[5%] left-1/2 h-[80%] -translate-x-1/2"><Pic img={van} l={l} alt="" sizes="50vw" className="h-full w-auto max-w-none" /></span>{Array.from({ length: 24 }, (_, i) => { const w = Math.floor(i / 8), k = i % 8, row = [0, 0, 0, 0, 1, 1, 1, 2][k]!, x = [[2, 74, 14, 88, 6, 80, 17, 85], [26, 62, -4, 68, 30, 58, 22, 66], [38, 50, 44, 34, 42, 54, 47, 36]][w]![k]!; return <span key={i} data-at={w} className="flood-box absolute w-[21%] md:w-[13%]" style={vars({ '--k': k, left: `${x}%`, bottom: `${2 + row * 19 + w * 5}%`, zIndex: w + 1 })}><Pic img={parcel} l={l} alt="" sizes="13vw" className="w-full" /></span>; })}</div>
      </div></Sec>
  );
}

/** Station signs on chains. They swing a little when you walk under them. */
export function Signs({ l, items }: { l: Locale; items: readonly Row[] }) {
  return <ol className="mt-16 grid gap-20 md:gap-24">{items.map(([a, b], i) => <li key={a} className={`sign relative max-w-5xl ${i % 2 ? 'md:ms-auto' : ''}`} style={vars({ '--k': i })}><i aria-hidden className="absolute -top-24 start-[12%] h-24 w-2.5 bg-ink" /><i aria-hidden className="absolute -top-24 end-[12%] h-24 w-2.5 bg-ink" /><div className="grid items-center border-[10px] border-[#2b0f25] md:grid-cols-[auto_1fr]" style={{ background: paints[i], color: inkOn[i] }}><span aria-hidden className="m-5 grid size-20 place-items-center rounded-full border-[9px] border-[#2b0f25] bg-white font-display text-4xl font-extrabold text-[#2b0f25] md:m-8 md:size-36 md:text-7xl">{num(i + 1, l)}</span><div className="px-5 pb-6 md:py-8 md:pe-10 md:ps-0"><h3 className="font-display text-4xl font-extrabold leading-[1.25] md:text-6xl md:leading-[1.25]">{a}</h3><p className="mt-2 text-xl leading-relaxed md:text-2xl md:leading-relaxed">{b}</p></div></div></li>)}</ol>;
}

/** People look out over the top of each line. */
export function Peek({ l, items }: { l: Locale; items: readonly Row[] }) {
  return <div className="mt-24 grid gap-28 md:mt-40 md:gap-44">{items.map(([a, b], i) => <div key={a} className="relative"><span aria-hidden className={`peek absolute bottom-full h-24 w-40 overflow-clip md:h-40 md:w-72 ${i % 2 ? 'start-[6%]' : 'end-[8%]'}`}><Pic img={[armsUp[1], standing[0], armsUp[4], walkers[2]][i % 4]!} l={l} alt="" sizes="18rem" className="peek-who absolute start-1/2 top-0 h-[17rem] w-auto max-w-none md:h-[29rem]" /></span><div className="grid gap-x-12 gap-y-2 border-[8px] border-ink px-5 py-6 text-on-line md:grid-cols-[1fr_1.4fr] md:items-center md:px-10 md:py-10" style={{ background: paints[i], color: inkOn[i] }}><h3 className="font-display text-4xl font-extrabold leading-snug md:text-6xl md:leading-snug">{a}</h3><p className="text-xl leading-relaxed md:text-2xl md:leading-relaxed">{b}</p></div></div>)}</div>;
}

/** Your own door. It stands ajar, and opens when you come near. */
export function Entrances({ l, items }: { l: Locale; items: readonly (readonly [string, string])[] }) {
  const who = [standing[1], walkers[3], standing[0], armsUp[4], armsUp[3]];
  return <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 md:mt-16 md:grid-cols-5 md:gap-6">{items.map(([href, name], i) => <li key={href} className={i === 4 ? 'max-md:col-span-2' : ''}><To href={href} l={l} className="entrance block"><span aria-hidden className={`entrance-frame relative block overflow-hidden border-[9px] border-ink ${i === 4 ? 'aspect-[2/1] md:aspect-[5/8]' : 'aspect-[5/8]'}`} style={{ background: paints[i] }}><Pic img={who[i]!} l={l} alt="" sizes="18vw" className="absolute bottom-[-6%] left-1/2 h-[88%] w-auto max-w-none -translate-x-1/2" /><i className="entrance-door absolute inset-0 border-[5px] border-ink bg-surface"><i className="absolute inset-x-[14%] top-[8%] h-[34%] border-[6px] border-ink" style={{ background: paints[i] }} /><i className="absolute end-[9%] top-[52%] size-5 rounded-full border-4 border-ink bg-mango" /></i></span><span className="mt-3 block border-t-[9px] border-ink pt-2 font-display text-2xl font-extrabold leading-snug underline-offset-8 xl:text-4xl xl:leading-snug">{name}</span></To></li>)}</ul>;
}

/** Which of them has it? The parcel hops along the row and never stands still. */
export function Hop({ l }: { l: Locale }) {
  return <div aria-hidden className="mir hop relative mx-auto mt-12 flex w-full max-w-[76rem] h-[34svh] min-h-[13rem] items-end justify-around border-b-[10px] border-[#2b0f25]" dir="ltr">{[walkers[0], standing[0], walkers[5], armsUp[2], walkers[2]].map((p, i) => <span key={p.name} className={`flex h-[84%] flex-1 justify-center ${i > 2 ? 'max-md:hidden' : ''}`}><Pic img={p} l={l} alt="" sizes="14rem" className="hop-who h-full w-auto max-w-none" style={{ animationDelay: `${i * .9}s` }} /></span>)}<span className="hop-x absolute bottom-[30%] left-0 w-1/3 md:w-1/5"><span className="hop-y mx-auto block w-24 md:w-36"><Pic img={parcel} l={l} alt="" sizes="9rem" className="w-full" /></span></span></div>;
}
