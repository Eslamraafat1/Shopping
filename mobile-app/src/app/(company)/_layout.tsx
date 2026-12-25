import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useCompany } from '@/features/company';
import { useMe } from '@/lib/query';
import { TabBar, type Tab } from '@/ui/tabs';

const tabs: readonly Tab[] = [{ name: 'home', icon: 'home', ar: 'دلوقتي', en: 'Now' }, { name: 'shipments', icon: 'parcel', ar: 'الشحنات', en: 'Parcels' }, { name: 'network', icon: 'team', ar: 'شبكتي', en: 'Network' }, { name: 'wallet', icon: 'wallet', ar: 'المحفظة', en: 'Wallet' }, { name: 'business', icon: 'menu', ar: 'أكتر', en: 'More' }];
export default function CompanyTabs() {
  const me = useMe(), c = useCompany();
  if (me.data && me.data.companies.length === 0) return <Redirect href="/" />;
  return <Tabs screenOptions={{ headerShown: false, lazy: true }} tabBar={(p) => <TabBar state={p.state} navigateToTab={p.navigateToTab} tabs={tabs} line={c?.line ?? 'sky'} />}>{tabs.map((x) => <Tabs.Screen key={x.name} name={x.name} />)}</Tabs>;
}
