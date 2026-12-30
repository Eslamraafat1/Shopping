'use client';
import './hello.css';
import type { CSSProperties } from 'react';
import { Pic } from '@/components/ui/pic';
import microbus from '@/images/cut-microbus';
import van from '@/images/cut-van';
import a from '@/images/cut-walk-a';
import b from '@/images/cut-walk-b';
import e from '@/images/cut-walk-e';
import f from '@/images/cut-walk-f';
import h from '@/images/cut-walk-h';
import { useT } from '@/lib/t';

const street = { mango: [h, microbus, a, b], sky: [e, van, f, h], pistachio: [van, b, van, e], aubergine: [a, microbus, f, van] } as const;
/** The street outside, at the top of every portal's first screen. */
export function Hello({ line, name }: { line: keyof typeof street; name: string }) {
  const { l, t } = useT(), hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Africa/Cairo' }).format(new Date()));
  return (
    <div className="relative mb-7 h-44 overflow-hidden rounded-2xl md:h-52 print:hidden" style={{ background: `var(--${line})`, color: line === 'aubergine' ? 'var(--on-aubergine)' : 'var(--on-line)' }}>
      <p suppressHydrationWarning className="relative z-10 truncate px-5 pt-4 font-display text-2xl font-extrabold leading-relaxed md:px-7 md:text-4xl md:leading-relaxed">{hour < 12 ? t('صباح الخير', 'Good morning') : t('مساء الخير', hour < 18 ? 'Good afternoon' : 'Good evening')}{t('، ', ', ')}<bdi>{name}</bdi></p>
      <div aria-hidden dir="ltr" className="hello-street absolute inset-0"><i className="absolute inset-x-0 bottom-0 h-5 bg-[#2b0f25]" /><i className="absolute inset-x-0 bottom-2 h-1 bg-[repeating-linear-gradient(90deg,#fff_0_2rem,transparent_2rem_4rem)] opacity-70" />
        {street[line].map((x, i) => <span key={i} className={`hello-pass absolute bottom-2 left-0 ${x.width > 1000 ? 'h-20 md:h-24' : 'h-24 md:h-28'}`} style={{ '--t': `${[31, 17, 37, 26][i]}s`, '--d': `${[-6, -9, -27, -3][i]}s`, '--rest': `${1 + street[line].slice(0, i).reduce((n, y) => n + (y.width > 1000 ? 14 : 5), 0)}rem` } as CSSProperties}><Pic img={x} l={l} alt="" sizes="14rem" className="hello-bob h-full w-auto max-w-none" /></span>)}</div>
    </div>
  );
}
