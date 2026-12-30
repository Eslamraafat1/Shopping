import type { Locale } from '@/config/brand';
import { pad, Sec } from '@/components/pages/base';
import { Drive } from '@/components/pages/drive';
import { tFor } from '@/lib/pair';
import { World } from './world';

const said = 'live:absolute live:inset-x-0 live:bottom-0 live:opacity-0 live:transition-opacity live:duration-300 live:data-now:opacity-100';
/** The same letter in dots, for paper, for quiet visitors and for small machines. */
function Letter() {
  const dots: [number, number][] = []; for (let i = 0; i < 9; i++) for (const r of [0, 1, 2]) { dots.push([176 + r * 26, 60 + i * 25], [572 + r * 26, 60 + i * 25]); }
  for (let i = 1; i < 8; i++) for (const r of [0, 1, 2]) { const a = (i / 8) * (Math.PI / 2), R = 124 - r * 26; dots.push([300 - Math.cos(a) * R, 260 + Math.sin(a) * R], [500 + Math.cos(a) * R, 260 + Math.sin(a) * R]); }
  for (let i = 0; i < 9; i++) for (const r of [0, 1, 2]) dots.push([300 + i * 25, 384 - r * 26]);
  return <svg viewBox="0 0 800 560" className="size-full p-[6%] pb-[24%]" aria-hidden>{dots.map(([x, y], i) => <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r="10.5" fill="#6a1b52" />)}{[0, 1, 2, 3, 4, 5, 6].map((i) => <circle key={i} cx={(400 + (i ? Math.cos(i * 1.047) * 27 : 0)).toFixed(1)} cy={(480 + (i ? Math.sin(i * 1.047) * 27 : 0)).toFixed(1)} r="12" fill="#ffa91f" stroke="#2b0f25" strokeWidth="4" />)}</svg>;
}
/** A square full of people going their own way. As you scroll they gather, lift a card each, and the crowd writes our letter. */
export function Tifo({ l }: { l: Locale }) {
  const t = tFor(l), say = [t('كل واحد رايح سكته.', 'Everyone is going their own way.'), t('بس كلهم رايحين.', 'But everyone is going.'), t('ولما يتجمّعوا، بيبقوا شبكة.', 'Bring them together, and they are a network.')];
  return (
    <Sec pin={4.4} label={t('الزحمة بتكتب اسمنا', 'The crowd writes our letter')} className="bg-[#8fd6ee] text-[#2b0f25]"><Drive pin steps={3} />
      <div className="stage relative flex flex-col overflow-hidden calm:min-h-[80svh]"><World scene="letter" className="min-h-[50svh] flex-1 [&]:absolute [&]:inset-0"><Letter /></World>
        <div className={`${pad} pointer-events-none relative mt-auto pb-8 calm:pt-[62svh] md:pb-12`}><div className="relative live:h-[clamp(5rem,16vw,11rem)]">{say.map((x, i) => <p key={x} data-at={i} className={`${said} font-display text-[clamp(2rem,5.6vw,5.6rem)] font-extrabold leading-[1.25]`}>{x}</p>)}</div></div>
      </div></Sec>
  );
}
const roads = [['#ffa91f', 'M-20 470H250L390 330H560L690 200V60L760-10'], ['#1fa9d6', 'M150-10V190L300 340V520L420 640'], ['#a4cf3f', 'M1020 420H820L690 290H460L320 150H-20'], ['#e27bbd', 'M520-10V130L610 220V420L720 530V640']] as const;
/** From above the city to right behind the last carriage, and up again. The visitor's scroll is the driver. */
export function Flight({ l }: { l: Locale }) {
  const t = tFor(l), say = [[t('دي مدينة صاحية', 'A city that is awake'), t('كل خط بلون. وكل لون ناس بتركبه كل يوم.', 'Each line has a colour, and each colour is people who ride it every day.')], [t('اركب ورا الطرد', 'Get in behind the parcel'), t('القطر ده كان ماشي ماشي. الطرد بس طلع عليه.', 'This train was leaving anyway. The parcel just got on.')], [t('بتعدّي على محطات', 'Past station after station'), t('في كل محطة حد يقدر يستلم، أو يكمّل بيه.', 'At any of them somebody can collect it, or carry it on.')], [t('ومن فوق تاني', 'And up again'), t('مفيش عربية زيادة نزلت الشارع.', 'And not one extra vehicle on the road.')]];
  return (
    <Sec pin={6} label={t('لفّة فوق الخطوط', 'A flight over the lines')} className="bg-[#bfe4f2] text-[#2b0f25] dark:bg-[#2a1526] dark:text-white"><Drive pin steps={4} />
      <div className="stage relative overflow-hidden calm:min-h-[90svh]"><World scene="city" className="[&]:absolute [&]:inset-0"><svg viewBox="0 0 1000 620" preserveAspectRatio="xMidYMid slice" className="size-full" fill="none" aria-hidden>{roads.map(([c, d]) => <g key={c} strokeLinejoin="round"><path d={d} stroke="#2b0f25" strokeWidth="26" /><path d={d} stroke={c} strokeWidth="15" /></g>)}{[[250, 470], [390, 330], [690, 200], [300, 340], [610, 300], [150, 150], [820, 420]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="17" fill="#fff" stroke="#2b0f25" strokeWidth="9" />)}</svg></World>
        <ol className="pointer-events-none absolute inset-x-4 bottom-6 md:inset-x-10 md:bottom-10 xl:inset-x-16 calm:grid calm:gap-3 live:h-44">{say.map(([a, b], i) => <li key={a} data-at={i} className={`${said} w-fit max-w-[44rem] border-[6px] border-[#2b0f25] bg-white px-5 py-3 text-[#2b0f25] md:px-8 md:py-5 live:end-auto`}><h2 className="font-display text-[clamp(1.6rem,3.4vw,3.4rem)] font-extrabold leading-[1.25]">{a}</h2><p className="text-lg md:text-2xl">{b}</p></li>)}</ol>
        <p className="absolute end-4 top-4 border-2 border-[#2b0f25] bg-white px-3 py-1 text-sm font-semibold text-[#2b0f25] md:end-10">{t('مدينة من خيالنا، للتوضيح', 'An invented city, to show the idea')}</p>
      </div></Sec>
  );
}
