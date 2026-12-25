import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useMe } from '@/lib/query';
import { TabBar, type Tab } from '@/ui/tabs';

const tabs: readonly Tab[] = [{ name: 'today', icon: 'home', ar: 'النهارده', en: 'Today' }, { name: 'trips', icon: 'ticket', ar: 'مشاويري', en: 'Trips' }, { name: 'map', icon: 'map', ar: 'أسبوعي', en: 'My week' }, { name: 'money', icon: 'wallet', ar: 'فلوسي', en: 'Money' }, { name: 'more', icon: 'menu', ar: 'أكتر', en: 'More' }];
export default function MeTabs() {
  const me = useMe();
  if (me.data && !me.data.commuter) return <Redirect href="/" />;
  return <Tabs screenOptions={{ headerShown: false, lazy: true }} tabBar={(p) => <TabBar state={p.state} navigateToTab={p.navigateToTab} tabs={tabs} line="mango" />}>{tabs.map((x) => <Tabs.Screen key={x.name} name={x.name} />)}</Tabs>;
}
