import type { CSSProperties } from 'react';
import type { Locale } from '@/config/brand';
import { Pic } from '@/components/ui/pic';
import city from '@/images/city-morning';
import one from '@/images/employee';
import ride from '@/images/morning-ride';
import { tFor } from '@/lib/pair';

/** One person, then their carriage, then their city, then every line in it: each picture becomes a detail of the next. */
export function Zoom({ l }: { l: Locale }) {
  const t = tFor(l), say = [t('واحد رايح شغله.', 'One person, on the way to work.'), t('جنبه عربية كاملة رايحة نفس السكة.', 'Beside them, a whole bus going the same way.'), t('وبرّه مدينة، بتعمل كده كل يوم الصبح.', 'Outside, a city that does this every morning.'), t('السكك دي موجودة. إحنا بس وصّلناها.', 'Those routes already exist. We only joined them up.')];
  const lay = 'zoom-lay relative overflow-hidden live:absolute live:inset-0 calm:aspect-[4/3]', fill = 'size-full object-cover';
  return (
    <div className="stage flex flex-col">
      <div className="zoom relative min-h-0 flex-1 overflow-clip bg-[#efe6da] calm:grid calm:gap-4 calm:p-4 md:calm:grid-cols-2">
        <div className={`${lay} bg-[#f7f1e6]`} style={{ '--k': 3 } as CSSProperties}><svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" className={fill} fill="none" role="img" aria-label={t('خريطة خطوط بتتقابل', 'A map of lines that meet')}><g stroke="#e4d8c5" strokeWidth="14"><path d="M0 130H1600M0 330H1600M0 690H1600M0 880H1600M180 0V1000M430 0V1000M1140 0V1000M1400 0V1000" /></g><path d="M-20 820C200 760 260 980 520 930S900 700 1130 780 1400 960 1640 860" stroke="#bfe3ee" strokeWidth="86" />{[['M-20 500H1640', '#ffa91f'], ['M-20 180H420L980 740H1640', '#1fa9d6'], ['M-20 860H420L1180 100H1640', '#a4cf3f'], ['M800-20V1020', '#e1523d'], ['M240-20V260L560 580V1020', '#9b4a86'], ['M1360-20V360L1060 660V1020', '#2b9c8e']].map(([d, c]) => <g key={d}><path d={d} stroke="#2b0f25" strokeWidth="34" /><path d={d} stroke={c} strokeWidth="19" /></g>)}{[[100, 500], [240, 180], [500, 260], [1060, 220], [1360, 280], [1500, 500], [1240, 740], [560, 720], [420, 860], [1060, 900], [100, 860], [1500, 100]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="24" fill="#fff" stroke="#2b0f25" strokeWidth="11" />)}</svg></div>
        <div className={lay} style={{ '--k': 2 } as CSSProperties}><Pic img={city} l={l} sizes="100vw" className={fill} /></div>
        <div className={lay} style={{ '--k': 1 } as CSSProperties}><Pic img={ride} l={l} sizes="100vw" className={fill} /></div>
        <div className={lay} style={{ '--k': 0 } as CSSProperties}><Pic img={one} l={l} sizes="100vw" className={fill} /></div>
      </div>
      <ol className="relative bg-[#2b0f25] px-4 py-6 text-white calm:grid calm:gap-3 live:h-[24svh] md:px-10 md:live:h-[22svh]">{say.map((x, i) => <li key={x} data-at={i} className="now-in font-display text-[clamp(1.8rem,4.6vw,4.8rem)] font-extrabold leading-[1.3] live:absolute live:inset-0 live:grid live:items-center live:px-4 live:opacity-0 live:data-now:opacity-100 md:live:px-10">{x}</li>)}</ol>
    </div>
  );
}
