import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import type { Shipment } from '@/api/types';
import { useCompany } from '@/features/company';
import { PhotoField } from '@/features/photo-field';
import { Scanner } from '@/features/scanner';
import { useStep } from '@/features/sheets';
import { num } from '@/lib/format';
import { openLegal } from '@/lib/legal';
import { api } from '@/lib/api';
import { useAction, useApi } from '@/lib/query';
import { useT } from '@/lib/t';
import { Button, Check, Field } from '@/ui/kit';
import { Rail, Stop } from '@/ui/rail';
import { Screen } from '@/ui/screen';
import { Sheet } from '@/ui/sheet';
import { Hx, Tx } from '@/ui/text';

/** Photograph, close, seal. Works underground: the photo and the number wait on the phone. */
export default function SealScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(), { l, t } = useT(), router = useRouter(), c = useCompany(), send = useStep(), s = useApi<Shipment>(`/shipments/${id}`), stock = useApi<{ next: string[]; remaining: number; requests: { status: string }[] }>(c ? `/companies/${c.id}/seals` : null);
  const waiting = stock.data?.requests.some((r) => r.status === 'open') ?? false, order = useAction(() => api('POST', `/companies/${c?.id}/seals`, { quantity: 100 }), t('طلبك وصل. هنبعتلك إشعار أول ما الأختام تتصرف.', 'Request received. We will tell you when your seals are issued.'));
  const [photo, setPhoto] = useState<string | null>(null), [typed, setTyped] = useState<string | null>(null), [match, setMatch] = useState(false), [scan, setScan] = useState(false), [busy, setBusy] = useState(false), seal = typed ?? stock.data?.next[0] ?? '';
  const go = async (): Promise<void> => { setBusy(true); const r = await send({ shipmentId: id, kind: 'seal', title: s.data?.description ?? '', body: { sealNumber: seal.trim().toUpperCase(), contentsMatch: true }, photo: photo! }, t('اتختمت', 'Sealed')); setBusy(false); if (r === 'sent' || r === 'saved') router.back(); };
  return (
    <Screen title={t('صوّر، واقفل، واختم', 'Photograph, close, seal')} line={c?.line ?? 'sky'} reload={false} action={<Button icon="seal" busy={busy} disabled={!photo || !match || seal.trim().length < 4} onPress={() => void go()}>{t('ختمتها', 'It is sealed')}</Button>}>
      <Rail>
        <Stop first state={photo ? 'past' : 'now'}><PhotoField label={t('صوّر المحتوى قبل ما تقفل', 'Photograph the contents before closing')} hint={t('بتحميك وبتحمي اللي هيشيلها.', 'It protects you and the carrier.')} value={photo} onChange={setPhoto} /></Stop>
        <Stop state={!photo ? 'next' : match ? 'past' : 'now'}><Check value={match} onChange={setMatch} label={t('اللي جوه هو اللي كتبته في الوصف، ومفيهوش حاجة ممنوعة.', 'The contents are what I described, and nothing is on the prohibited list.')} /><Tx w="bold" size={14} accessibilityRole="link" onPress={() => openLegal('prohibited', l)} style={{ textDecorationLine: 'underline' }}>{t('إيه الممنوع؟', 'What is not allowed?')}</Tx></Stop>
        <Stop last state={photo && match ? 'now' : 'next'}><Hx w="bold" size={21}>{t('اقفل والزق الختم', 'Close it and stick the seal on')}</Hx><View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}><View style={{ flex: 1 }}><Field label={t('رقم الختم', 'Seal number')} hint={stock.data ? t(`فاضلك ${num(stock.data.remaining, l)} ختم. ده الرقم الجاي.`, `${stock.data.remaining} seals left. This is the next one.`) : undefined} code autoCapitalize="characters" value={seal} onChangeText={setTyped} maxLength={24} /></View></View><Button small tone="line" icon="scan" onPress={() => setScan(true)}>{t('امسح الختم بالكاميرا', 'Scan the seal')}</Button>{stock.data && stock.data.remaining < 10 ? waiting ? <Tx>{t('طلب الأختام عندنا وبنجهّزه.', 'We have your seal request and are working on it.')}</Tx> : <Button small tone="quiet" busy={order.isPending} onPress={() => order.mutate()}>{t('أختامك قربت تخلص: اطلب ١٠٠', 'Running low on seals: request 100')}</Button> : null}</Stop>
      </Rail>
      <Sheet open={scan} onClose={() => setScan(false)} title={t('امسح الختم', 'Scan the seal')}><Scanner label={t('أو اكتب رقمه', 'Or type its number')} onValue={(v) => { setTyped(v); setScan(false); }} /></Sheet>
    </Screen>
  );
}
