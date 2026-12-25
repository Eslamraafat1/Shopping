'use client';
import { Icon } from '@/components/ui/icon';
import { Code } from '@/components/ui/kit';
import { time, day } from '@/lib/format';
import { failLabel, partyLabel, stateLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import type { JourneyData } from './company/types';

/** The custody chain: one vertical line, one station for each handover, the dot with whoever holds it now. */
export function Custody({ j }: { j: JourneyData }) {
  const { l, t } = useT();
  const who = (p: { kind: string; name: string | null }): string => p.name ?? partyLabel(p.kind, l);
  return (
    <ol className="relative grid gap-6 ps-10">
      <span aria-hidden className="absolute inset-y-2 start-3 w-2 rounded-full bg-sky" />
      <li className="relative"><Station on={j.custody.length === 0} /><b>{t('مع الراسل', 'With the sender')}</b>{j.seal ? <p className="text-sm text-ink-muted">{t('ختم', 'Seal')} <Code>{j.seal.number}</Code></p> : null}</li>
      {j.custody.map((c, i) => (
        <li key={c.at} className="relative"><Station on={i === j.custody.length - 1} />
          <b>{t(`${who(c.from)} سلّم ${who(c.to)}`, `${who(c.from)} handed it to ${who(c.to)}`)}</b>
          <p className="text-sm text-ink-muted">{day(c.at, l)}{t('، ', ', ')}{time(c.at, l)}{c.place ? ` · ${c.place[l]}` : ''}</p>
          <p className="flex items-center gap-1.5 text-sm text-ok"><Icon name="check" className="size-4" />{t('الختم سليم والكود مظبوط', 'Seal intact, code correct')}</p>
        </li>))}
    </ol>
  );
}
const Station = ({ on }: { on: boolean }) => <span aria-hidden className="absolute -start-[2.05rem] top-1 grid size-5 place-items-center rounded-full border-[3px] border-ink bg-surface">{on ? <span className="size-2.5 rounded-full bg-mango ring-2 ring-ink" /> : null}</span>;
export function Events({ j }: { j: JourneyData }) {
  const { l } = useT();
  return <ol className="grid gap-1.5 text-sm">{[...j.events].reverse().map((e, i) => <li key={`${e.at}${i}`} className="flex justify-between gap-4"><span>{stateLabel(e.state, l)}{e.reason ? <span className="text-ink-muted"> ({failLabel(e.reason, l)})</span> : null}</span><time dateTime={e.at} className="whitespace-nowrap text-ink-muted tabular-nums">{day(e.at, l)} {time(e.at, l)}</time></li>)}</ol>;
}

/** Behind a session and never cached, so the image optimiser must not touch it. */
export function PrivatePhoto({ src, alt }: { src: string; alt: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className="w-full rounded-md" />;
}
