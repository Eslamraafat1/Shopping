import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useMe } from '@/lib/query';
import { TabBar, type Tab } from '@/ui/tabs';

const tabs: readonly Tab[] = [{ name: 'counter', icon: 'scan', ar: 'الكاونتر', en: 'Counter' }, { name: 'shelf', icon: 'shop', ar: 'الرف', en: 'Shelf' }, { name: 'cash', icon: 'wallet', ar: 'الكاش', en: 'Cash' }, { name: 'shop', icon: 'menu', ar: 'أكتر', en: 'More' }];
export default function PointTabs() {
  const me = useMe();
  if (me.data && me.data.pointIds.length === 0) return <Redirect href="/" />;
  return <Tabs screenOptions={{ headerShown: false, lazy: true }} tabBar={(p) => <TabBar state={p.state} navigateToTab={p.navigateToTab} tabs={tabs} line="aubergine" />}>{tabs.map((x) => <Tabs.Screen key={x.name} name={x.name} />)}</Tabs>;
}
