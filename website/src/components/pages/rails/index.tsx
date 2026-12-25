import type { Locale } from '@/config/brand';
import { tFor } from '@/lib/pair';

/** Two networks: the company's own steel lines and ours. They join for the season and part again. */
export function Rails({ l }: { l: Locale }) {
  const t = tFor(l), dot = (path: string, i: number, n: number, d: number, fill: string) => <circle key={`${path}${i}`} r="15" fill={fill} stroke="#2b0f25" strokeWidth="7" className="rail-dot" style={{ offsetPath: `path("${path}")`, '--d': `${d}s`, '--o': i / n } as React.CSSProperties} />;
  const own = ['M-300 210H470L600 330', 'M-300 330H600', 'M-300 450H470L600 330'], ours = ['M600 330 720 210H1240', 'M600 330 720 450H1240', 'M600 330 740 560H1240'];
  const say: [string, string][] = [[t('قبل الموسم', 'Before the season'), t('خطوطك شايلة شغلك. كل واحد في حاله.', 'Your lines carry your work. We each run our own.')], [t('أسبوع الزحمة', 'The rush'), t('الخريطتين بيلزقوا في نقطة واحدة، والزيادة بتعدّي علينا.', 'The two maps meet at one point and the overflow crosses to us.')], [t('بلونك واسمك', 'Your colour, your name'), t('الطرد بيفضل بتاعك: اسمك على التتبّع والبوليصة طول الطريق.', 'The parcel stays yours: your name on tracking and label all the way.')], [t('بعد الموسم', 'Afterwards'), t('الخطين بينفصلوا. من غير حد أدنى ولا عربيات واقفة.', 'The lines part. No minimum, no vans standing idle.')]];
  return (
    <div className="stage flex flex-col justify-center gap-4 py-8 live:py-3">
      <div className="rails min-h-0 flex-1"><svg viewBox="0 0 1200 640" className="h-full w-full rtl:-scale-x-100 max-md:h-[52svh]" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden>
        <g className="rail-own">{own.map((d) => <path key={d} d={d} stroke="#2b0f25" strokeWidth="26" strokeLinejoin="round" />)}{own.map((d) => <path key={`${d}i`} d={d} stroke="#c8c1cb" strokeWidth="12" strokeLinejoin="round" />)}{own.flatMap((d, k) => [0, 1, 2, 3, 4].map((i) => dot(d, i, 5, 9 + k * 2, '#ff5a4a')))}</g>
        <g className="rail-ours">{ours.map((d, k) => <path key={d} d={d} stroke={['#ffa91f', '#1fa9d6', '#a4cf3f'][k]} strokeWidth="26" strokeLinejoin="round" />)}<g className="rail-flow">{ours.flatMap((d, k) => [0, 1, 2].map((i) => dot(d, i, 3, 6 + k, '#ff5a4a')))}</g></g>
        <circle className="rail-join" cx="600" cy="330" r="40" fill="#fff" stroke="#2b0f25" strokeWidth="17" />
      </svg></div>
      <ol className="grid gap-5 px-4 md:px-10 xl:px-16 live:relative live:block live:min-h-[9.5rem]">{say.map(([a, b], i) => <li key={a} data-at={i} className="now-in live:absolute live:inset-x-4 live:top-0 live:opacity-0 live:data-now:opacity-100 md:live:inset-x-10 xl:live:inset-x-16"><h3 className="font-display text-[clamp(2rem,5vw,5rem)] font-extrabold leading-[1.25]">{a}</h3><p className="text-lg md:text-2xl">{b}</p></li>)}</ol>
    </div>
  );
}
