import { useRouter } from 'expo-router';
import { View } from 'react-native';
import type { Company } from '@/api/types';
import { homePath, rolesOf } from '@/lib/home';
import { prefs, setPrefs, type Role } from '@/lib/prefs';
import { useApi, useMe, useNetwork } from '@/lib/query';
import { useT } from '@/lib/t';
import { Icon, type IconName } from '@/ui/icon';
import { Button, Loading, Press } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

/** An interchange: the same person can ride more than one line. */
export default function Lines() {
  const { t } = useT(), router = useRouter(), me = useMe(), net = useNetwork(), m = me.data;
  if (!m) return <Screen title={t('الخطوط بتاعتي', 'My lines')} line="aubergine"><Loading /></Screen>;
  const go = (p: { role: Role; companyId?: string; pointId?: string }): void => { void setPrefs(p).then(() => { if (router.canDismiss()) router.dismissAll(); router.replace(homePath(m)); }); }, now = prefs(), mine = rolesOf(m);
  return (
    <Screen title={t('الخطوط بتاعتي', 'My lines')} line="aubergine" lead={t('بدّل بين الخطوط اللي بتركبها.', 'Change between the lines you ride.')}>
      <View style={{ gap: 12 }}>
        {m.commuter ? <Line color="mango" icon="user" title={t('ماشي بالمرّة', 'I travel')} on={now.role === 'commuter'} onPress={() => go({ role: 'commuter' })} /> : null}
        {m.companies.map((x) => <CompanyLine key={x.id} id={x.id} carrier={x.kind === 'carrier'} on={now.role === 'company' && (now.companyId ?? m.companies[0]?.id) === x.id} onPress={() => go({ role: 'company', companyId: x.id })} />)}
        {m.pointIds.map((id) => <Line key={id} color="aubergine" icon="shop" title={net.name(id)} on={now.role === 'point' && (now.pointId ?? m.pointIds[0]) === id} onPress={() => go({ role: 'point', pointId: id })} />)}
      </View>
      {mine.includes('commuter') && mine.includes('company') ? null : <Button tone="line" icon="add" onPress={() => router.push(`/sign-in?step=role&join=${m.commuter ? 'company' : 'commuter'}`)}>{t('اركب خط تاني', 'Join another line')}</Button>}
    </Screen>
  );
}
function CompanyLine({ id, carrier, on, onPress }: { id: string; carrier: boolean; on: boolean; onPress: () => void }) { const q = useApi<Company>(`/companies/${id}`), { t } = useT(); return <Line color={carrier ? 'pistachio' : 'sky'} icon={carrier ? 'network' : 'shop'} title={q.data?.name ?? '…'} note={carrier ? t('شركة شحن', 'Shipping company') : t('بيزنس', 'Business')} on={on} onPress={onPress} />; }
function Line({ color, icon, title, note, on, onPress }: { color: 'mango' | 'sky' | 'pistachio' | 'aubergine'; icon: IconName; title: string; note?: string; on: boolean; onPress: () => void }) {
  const { c, on: over } = useTheme(), ink = over(color);
  return <Press onPress={onPress} accessibilityState={{ selected: on }} accessibilityLabel={title} style={{ minHeight: 84, borderRadius: 10, backgroundColor: c[color], flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 18, paddingVertical: 12 }}><Icon name={icon} size={32} color={ink} /><View style={{ flex: 1 }}><Hx w="bold" size={21} color={ink} accessibilityRole="text">{title}</Hx>{note ? <Tx size={14} color={ink}>{note}</Tx> : null}</View><View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 6, borderColor: ink, backgroundColor: on ? ink : 'transparent' }} /></Press>;
}
