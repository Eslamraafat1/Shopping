import { Redirect } from 'expo-router';
import { View } from 'react-native';
import { ApiError } from '@/lib/api';
import { homePath } from '@/lib/home';
import { useMe } from '@/lib/query';
import { usePrefs } from '@/lib/prefs';
import { Loading, Failed } from '@/ui/kit';

export default function Index() {
  const me = useMe(), p = usePrefs();
  if (me.data) return <Redirect href={homePath(me.data, p)} />;
  if (me.error instanceof ApiError && me.error.status === 401) return <Redirect href={homePath(undefined, p)} />;
  // Offline on a phone that has never signed in: tracking and the first steps still work.
  if (me.error && (!p.onboarded || p.role === 'recipient')) return <Redirect href={homePath(undefined, p)} />;
  return <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>{me.error ? <Failed error={me.error} retry={() => void me.refetch()} /> : <Loading />}</View>;
}
