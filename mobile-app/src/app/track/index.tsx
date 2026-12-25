import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { trackingCode } from '@/lib/links';
import { useMe } from '@/lib/query';
import { usePrefs } from '@/lib/prefs';
import { useT } from '@/lib/t';
import { Scanner } from '@/features/scanner';
import { Button, Empty, Row, Rows, Section } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { toast } from '@/ui/toast';

export default function TrackHome() {
  const { t } = useT(), router = useRouter(), { tracked } = usePrefs(), me = useMe(), [again, setAgain] = useState(0);
  const open = (v: string): void => { const code = trackingCode(v); if (code) router.push(`/track/${code}`); else { toast(t('كود التتبع ١٢ حرف ورقم. هتلاقيه في الرسالة اللي وصلتك.', 'A tracking code has 12 letters and numbers. It is in the message you received.'), true); setAgain(again + 1); } };
  return (
    <Screen title={t('فين طردي؟', 'Where is my parcel?')} line="aubergine" lead={t('افتح اللينك اللي وصلك، أو امسح البوليصة، أو اكتب الكود. من غير حساب.', 'Open the link you were sent, scan the label, or type the code. No account needed.')} onBack={() => (router.canGoBack() ? router.back() : router.replace(me.data ? '/' : '/welcome'))}>
      <Scanner key={again} label={t('كود التتبع', 'Tracking code')} onValue={open} />
      {tracked.length ? <Section title={t('تابعتهم قبل كده', 'Tracked on this phone')}><Rows>{tracked.map((c) => <Row key={c} icon="parcel" title={`\u2066${c}\u2069`} onPress={() => router.push(`/track/${c}`)} />)}</Rows></Section> : <Empty who="standB" title={t('طردك جاي مع حد رايح ناحيتك', 'It is coming with someone headed your way')} />}
      {me.data ? null : <View style={{ gap: 10 }}><Button tone="quiet" onPress={() => router.push('/sign-in?mode=up')}>{t('عايز تكسب من مشوارك؟ اركب معانا', 'Want to earn on your own trip? Get on board')}</Button></View>}
    </Screen>
  );
}
