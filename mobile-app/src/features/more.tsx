import { useRouter } from 'expo-router';
import { View } from 'react-native';
import type { Conversation, LineColor, Notice } from '@/api/types';
import type { Role } from '@/lib/prefs';
import { num } from '@/lib/format';
import { rolesOf } from '@/lib/home';
import { useApi, useMe } from '@/lib/query';
import { useT } from '@/lib/t';
import type { IconName } from '@/ui/icon';
import { Row, Rows } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

/** Everything that is not needed every day. */
export function More({ role, line }: { role: Role; line: LineColor }) {
  const { l, t } = useT(), { c } = useTheme(), router = useRouter(), me = useMe(), n = useApi<{ items: Notice[] }>('/me/notifications'), fresh = n.data?.items.filter((x) => !x.readAt).length ?? 0, m = useApi<{ items: Conversation[] }>('/conversations');
  const row = (icon: IconName, title: string, to: string, note?: string, end?: number) => <Row key={to} icon={icon} title={title} note={note} onPress={() => router.push(to)} end={end ? <View style={{ minWidth: 28, height: 28, borderRadius: 14, backgroundColor: c.mango, borderWidth: 3, borderColor: '#2b0f25', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}><Tx w="bold" size={13} color="#2b0f25" style={{ lineHeight: 20 }}>{num(end, l)}</Tx></View> : undefined} />;
  const mine = me.data ? rolesOf(me.data) : [];
  return (
    <Screen root title={t('أكتر', 'More')} line={line}>
      <Rows>{[
        ...(role === 'commuter' ? [row('clock', t('بتشتغل إزاي؟', 'How you work'), '/work', t('على سكتك، عند الطلب، أو ميكس', 'On your way, on demand, or a mix')), row('star', t('مستواك', 'Your level'), '/trust', t('الحدود، والتاريخ، والاعتراض', 'Limits, history and appeals')), row('shield', t('الأمان', 'Safety'), '/safety'), row('user', t('التوثيق', 'Verification'), '/verify')] : []),
        ...(role === 'company' ? [row('scan', t('امسح طرد', 'Scan a parcel'), '/scan'), row('team', t('مين يشيلها الأول؟', 'Who carries first?'), '/overflow')] : []),
        row('bell', t('الإشعارات', 'Notifications'), '/notifications', undefined, fresh), row('message', t('الرسايل والدعم', 'Messages and support'), '/chat', undefined, m.data?.items.filter((x) => x.status === 'open').length),
        row('search', t('تابع طرد', 'Track a parcel'), '/track'),
      ]}</Rows>
      <Rows>{[row('switch', mine.length > 1 ? t('غيّر الخط', 'Change line') : t('اركب خط تاني', 'Join another line'), '/lines', mine.length > 1 ? undefined : t('كمشوار، كبيزنس، أو كشركة شحن', 'As a commuter, a shop or a shipping company')), row('settings', t('الإعدادات', 'Settings'), '/settings', t('اللغة، الشكل، الهدوء، والخصوصية', 'Language, theme, quiet hours and privacy')), row('user', t('حسابي', 'My account'), '/account')]}</Rows>
    </Screen>
  );
}
