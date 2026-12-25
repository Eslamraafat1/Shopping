import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import type { LineColor, Scan } from '@/api/types';
import { ApiError } from '@/lib/api';
import { useApi, useMe } from '@/lib/query';
import { useT } from '@/lib/t';
import { Button, Failed, Loading, Panel } from '@/ui/kit';
import { StateLine } from '@/ui/state-line';
import { Code, Tx } from '@/ui/text';
import { Scanner } from './scanner';
import { ReportSheet } from './sheets';

/** Scan anything of ours; the server says what this person can do with it. */
export function FindParcel({ atShop = false }: { atShop?: boolean; line?: LineColor }) {
  const { t } = useT(), router = useRouter(), me = useMe(), [value, setValue] = useState<string | null>(null), [report, setReport] = useState(false), q = useApi<Scan>(value ? `/scan/${encodeURIComponent(value)}` : null), f = q.data;
  if (!value) return <Scanner onValue={setValue} />;
  if (!f) return <View style={{ gap: 14 }}>{q.error ? <><Failed error={q.error} {...(q.error instanceof ApiError && q.error.status === 404 ? {} : { retry: () => void q.refetch() })} /><View style={{ alignItems: 'center' }}><Code>{value}</Code></View></> : <Loading />}<Button tone="line" icon="scan" onPress={() => setValue(null)}>{t('جرّب كود تاني', 'Try another code')}</Button></View>;
  const go = (p: Record<string, string>): void => { const s = new URLSearchParams({ title: t(`طرد ${value}`, `Parcel ${value}`), ...p }); setValue(null); router.push(`/handover/${f.id}?${s.toString()}`); };
  const act = f.next === 'receive' ? [t('استلمه على الرف', 'Take it onto the shelf'), () => go({ to: 'point', side: 'type' })] as const : f.next === 'give_recipient' && atShop ? [t('سلّمه للمستلم', 'Hand it to the buyer'), () => go({ to: 'recipient', side: 'type', ...(f.cod ? { cash: String(f.cod) } : {}) })] as const : f.next === 'show_code' ? [t('ادّيه للي هيكمّل بيه', 'Give it to the next carrier'), () => go({ to: 'commuter', side: 'show' })] as const
    : (f.next === 'pick_up' || f.next === 'give_recipient') && me.data?.commuter ? [t('افتح الطرد', 'Open the parcel'), () => router.push(`/carry/${f.id}`)] as const : !atShop && me.data?.companies.length ? [t('افتح الشحنة', 'Open the parcel'), () => router.push(`/shipment/${f.id}`)] as const : null;
  return (
    <Panel><Code size={20}>{value}</Code><StateLine state={f.state} big />{act ? <Button icon="parcel" onPress={act[1]}>{act[0]}</Button> : <Tx>{t('مفيش خطوة عليك في الطرد ده دلوقتي.', 'There is nothing for you to do with this parcel right now.')}</Tx>}
      <View style={{ flexDirection: 'row', gap: 10 }}><Button small tone="line" style={{ flex: 1 }} onPress={() => setValue(null)}>{t('طرد تاني', 'Another parcel')}</Button><Button small tone="quiet" icon="alert" onPress={() => setReport(true)}>{t('بلّغ', 'Report')}</Button></View>
      <ReportSheet atShop={atShop} id={f.id} title={value} open={report} close={() => setReport(false)} /></Panel>
  );
}
