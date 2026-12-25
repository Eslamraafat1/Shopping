import { View } from 'react-native';
import type { Journey } from '@/api/types';
import { day, time } from '@/lib/format';
import { failLabel, partyLabel, stateLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { Rail, Stop } from '@/ui/rail';
import { Code, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

/** The custody chain: one station for each handover, the dot with whoever holds it now. */
export function Custody({ j }: { j: Journey }) {
  const { l, t } = useT(), { c } = useTheme(), who = (p: { kind: string; name: string | null }): string => p.name ?? partyLabel(p.kind, l), n = j.custody.length;
  return (
    <Rail>
      <Stop first last={n === 0} state={n === 0 ? 'now' : 'past'} color={c.sky}><Tx w="bold">{t('مع الراسل', 'With the sender')}</Tx>{j.seal ? <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Tx size={14} color={c.inkMuted}>{t('ختم', 'Seal')}</Tx><Code size={15}>{j.seal.number}</Code></View> : null}</Stop>
      {j.custody.map((x, i) => <Stop key={x.at} last={i === n - 1} state={i === n - 1 ? 'now' : 'past'} color={c.sky}><Tx w="bold">{t(`${who(x.from)} سلّم ${who(x.to)}`, `${who(x.from)} handed it to ${who(x.to)}`)}</Tx><Tx size={14} color={c.inkMuted}>{day(x.at, l)}{t('، ', ', ')}{time(x.at, l)}{x.place ? ` · ${x.place[l]}` : ''}</Tx><Tx size={14} w="semi" color={c.ok}>{t('الختم سليم والكود مظبوط', 'Seal intact, code correct')}</Tx></Stop>)}
    </Rail>
  );
}
export function Events({ items }: { items: readonly { state: string; at: string; reason?: string | null }[] }) {
  const { l } = useT(), { c } = useTheme();
  return <View style={{ gap: 10 }}>{[...items].reverse().map((e, i) => <View key={`${e.at}${i}`} accessible style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 14 }}><Tx w={i === 0 ? 'bold' : 'regular'} size={15} style={{ flexShrink: 1 }}>{stateLabel(e.state, l)}{e.reason ? ` (${failLabel(e.reason, l)})` : ''}</Tx><Tx size={14} color={c.inkMuted}>{day(e.at, l)} {time(e.at, l)}</Tx></View>)}</View>;
}
