import { useLocalSearchParams } from 'expo-router';
import { when } from '@/lib/format';
import { useApi } from '@/lib/query';
import { useT } from '@/lib/t';
import { Failed, Loading, Panel, Section } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { StateLine } from '@/ui/state-line';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

type Shared = { firstName: string; point: { ar: string; en: string }; state: string; expectedAt: string | null; expiresAt: string };
/** What a trusted person sees: a first name, a public place and a state. */
export default function SharedHandover() {
  const { token } = useLocalSearchParams<{ token: string }>(), { l, t } = useT(), { c } = useTheme(), q = useApi<Shared>(`/shared/${token}`, 30_000), d = q.data;
  return <Screen title={d ? t(`${d.firstName} بيسلّم طرد`, `${d.firstName} is delivering a parcel`) : t('متابعة تسليم', 'Following a handover')} line="aubergine">{!d ? (q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : <Loading />) : <><StateLine state={d.state} big /><Section title={t('رايح على', 'Heading to')}><Panel><Hx w="bold" size={22}>{d.point[l]}</Hx>{d.expectedAt ? <Tx>{t(`المفروض يوصل ${when(d.expectedAt, l)}`, `Expected ${when(d.expectedAt, l)}`)}</Tx> : null}</Panel></Section><Tx color={c.inkMuted}>{t(`اللينك ده بيقف لوحده ${when(d.expiresAt, l)}. مفيهوش موقع مباشر. لو قلقان، كلّمه.`, `This link ends by itself ${when(d.expiresAt, l)}. It has no live location. If you are worried, call them.`)}</Tx></>}</Screen>;
}
