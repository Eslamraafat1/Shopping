import type { ReactNode } from 'react';
import { armsUp, hands, standing, walkers } from '@/components/scenes/cast';
import { Skyline, vars } from '@/components/scenes/shared';
import { pad } from '@/components/pages/base';
import { Pic, type Img } from '@/components/ui/pic';
import type { Locale } from '@/config/brand';
import bag from '@/images/cut-bag';
import xray from '@/images/cut-bag-xray';
import microbus from '@/images/cut-microbus';
import parcel from '@/images/cut-parcel';
import van from '@/images/cut-van';

const tones = { mango: ['bg-[#ffa91f] text-[#2b0f25]', '#2b0f25'], sky: ['bg-[#1fa9d6] text-[#2b0f25]', '#2b0f25'], pistachio: ['bg-[#a4cf3f] text-[#2b0f25]', '#2b0f25'], aubergine: ['bg-[#6a1b52] text-white', '#ffa91f'] } as const;
export type Tone = keyof typeof tones;
export type Act = 'ride' | 'walk' | 'load' | 'vote' | 'xray' | 'keep' | 'claim' | 'leave';
/** Something small happens at the head of every long text, and it is about that text. */
export function ReadTop({ l, tone, act, n = 0, children }: { l: Locale; tone: Tone; act: Act; n?: number; children: ReactNode }) {
  const [field, ground] = tones[tone], one = (img: Img, className: string, k = 0, extra = '') => <span key={`${img.name}${k}`} className={`absolute ${className}`} style={vars({ '--k': k })}><Pic img={img} l={l} alt="" sizes="18rem" priority={!k} className={`h-full w-auto max-w-none ${extra}`} /></span>;
  const pick = <T,>(list: readonly T[], i: number): T => list[(n + i) % list.length]!;
  return (
    <header className={`${field} relative grid overflow-hidden lg:min-h-[min(38rem,72svh)] lg:grid-cols-[1.35fr_1fr]`}>
      <Skyline seed={n + act.length} colour="currentColor" lit="transparent" className="absolute inset-x-0 bottom-0 h-[46%] w-full opacity-[.09]" />
      <div className={`${pad} relative z-10 pb-10 pt-6 lg:pb-16`}>{children}</div>
      <div aria-hidden dir="ltr" className="mir relative h-60 sm:h-80 lg:h-auto">
        {act === 'ride' ? <><i className="absolute left-[-3%] right-[-60vw] top-[7%] h-3 rounded-full" style={{ background: ground }} />{[0, 1, 2].map((i) => <span key={i} className="read-sway absolute top-[7%] h-[104%]" style={vars({ '--k': i, left: `${4 + i * 32}%` })}><Pic img={pick(armsUp, i)} l={l} alt="" sizes="18rem" priority={!i} className="h-full w-auto max-w-none" /></span>)}</> : null}
        {act !== 'ride' ? <i className="absolute inset-x-[-60vw] bottom-0 h-[9%]" style={{ background: ground }} /> : null}
        {act === 'walk' ? [0, 1, 2].map((i) => one(pick(walkers, i * 3), `read-come bottom-[5%] h-[82%] ${['left-[64%]', 'left-[34%]', 'left-[4%]'][i]}`, i, 'read-bob')) : null}
        {act === 'load' ? <>{one(van, 'read-come bottom-[3%] right-[-3%] h-[47%] max-sm:right-[-24%]', 0, 'read-bob')}{[0, 1, 2].map((i) => one(parcel, `read-drop h-[25%] ${['left-[2%] lg:left-[-16%] bottom-[-1%]', 'left-[17%] lg:left-[-1%] bottom-[-1%]', 'left-[9%] lg:left-[-8%] bottom-[15%]'][i]}`, i + 1))}</> : null}
        {act === 'vote' ? hands.map((h, i) => one(h, `read-raise bottom-[-24%] h-full ${['left-[4%]', 'left-[27%]', 'left-[50%]', 'left-[73%]'][i]}`, i)) : null}
        {act === 'xray' ? <div className="absolute bottom-[8%] left-1/2 aspect-[1.15] h-[80%] -translate-x-1/2 overflow-hidden rounded-[2rem] border-[12px] border-[#2b0f25] bg-[#dff3f4]"><Pic img={xray} l={l} alt="" sizes="24rem" priority className="size-full object-cover" /><i className="read-scan absolute inset-y-0 left-0 w-2 bg-[#ff4b3e]" /></div> : null}
        {act === 'keep' ? <>{one(bag, 'read-hug bottom-[4%] left-[30%] h-[74%]')}{one(standing[0], 'bottom-[4%] left-[6%] h-[84%]', 1)}</> : null}
        {act === 'claim' ? <>{one(standing[1], 'bottom-[4%] left-[8%] h-[84%]')}{one(parcel, 'read-drop bottom-[-4%] left-[44%] h-[46%]', 1)}</> : null}
        {act === 'leave' ? <>{one(hands[2], 'read-wave bottom-[-14%] left-[4%] h-[86%]')}{one(microbus, 'read-off bottom-[3%] left-[30%] h-[56%]', 1, 'read-bob')}</> : null}
      </div>
    </header>
  );
}
