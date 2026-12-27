import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import type { Block } from '@/api/types';
import { api } from '@/lib/api';
import { auth } from '@/lib/auth';
import { applyDirection } from '@/lib/direction';
import { openLegal } from '@/lib/legal';
import { setPrefs, usePrefs } from '@/lib/prefs';
import { useAction, useApi, useMe } from '@/lib/query';
import { useT } from '@/lib/t';
import type { Locale } from '@/config/brand';
import { Button, Row, Rows, Section, Stations } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { Sheet } from '@/ui/sheet';
import { Tx } from '@/ui/text';

export default function Settings() {
  const { l, t } = useT(), p = usePrefs(), me = useMe(), router = useRouter(), [undo, setUndo] = useState<Block | null>(null), blocks = useApi<{ items: Block[] }>(me.data ? '/me/blocks' : null);
  const language = async (v: Locale): Promise<void> => { if (v === l) return; await setPrefs({ locale: v }); if (me.data) void auth.setLocale(v); await applyDirection(v); };
  const free = useAction((x: Block) => api('DELETE', '/me/blocks', { kind: x.kind, id: x.id }), t('رجعت', 'Undone'), () => setUndo(null));
  return (
    <Screen title={t('الإعدادات', 'Settings')} line="aubergine" reload={false}>
      <Stations label="اللغة · Language" value={l} onChange={(v) => void language(v)} options={[['ar', 'العربية'], ['en', 'English']]} />
      <Stations label={t('الشكل', 'Theme')} value={p.theme} onChange={(theme) => void setPrefs({ theme })} options={[['light', t('نهار', 'Day')], ['system', t('زي الموبايل', 'Like the phone')], ['dark', t('ليل', 'Night')]]} />
      <Section title={t('الخصوصية والقواعد', 'Privacy and rules')}><Rows>{[
        <Row key="data" icon="shield" title={t('التطبيق بياخد إيه منك؟', 'What the app collects')} onPress={() => router.push('/data')} />, me.data ? <Row key="n" icon="bell" title={t('الإشعارات وساعات الهدوء', 'Notifications and quiet hours')} onPress={() => router.push('/notifications')} /> : null,
        <Row key="p" icon="lock" title={t('سياسة الخصوصية', 'Privacy policy')} onPress={() => openLegal('privacy', l)} />, <Row key="t" icon="list" title={t('الشروط', 'Terms')} onPress={() => openLegal('terms', l)} />, me.data?.commuter ? <Row key="c" icon="ticket" title={t('شروط اللي ماشي بالمرّة', 'Commuter terms')} onPress={() => openLegal('commuter-terms', l)} /> : null, me.data?.companies.length ? <Row key="co" icon="shop" title={t('شروط الشركات', 'Company terms')} onPress={() => openLegal('company-terms', l)} /> : null,
        <Row key="x" icon="alert" title={t('الممنوع على الشبكة', 'What is not allowed')} onPress={() => openLegal('prohibited', l)} />, <Row key="cl" icon="refund" title={t('التعويضات', 'Claims')} onPress={() => openLegal('claims', l)} />,
      ]}</Rows></Section>
      {blocks.data?.items.length ? <Section title={t('اللي وقّفت عروضهم', 'Who you stopped')}><Rows>{blocks.data.items.map((b) => <Row key={`${b.kind}${b.id}`} icon="block" title={b.name ?? t('حساب اتمسح', 'A deleted account')} onPress={() => setUndo(b)} />)}</Rows></Section> : null}
      <Sheet open={undo !== null} onClose={() => setUndo(null)} title={undo?.name ?? t('حساب اتمسح', 'A deleted account')}><Tx>{t('ترجّع عروضهم؟', 'Allow their offers again?')}</Tx><Button busy={free.isPending} onPress={() => { if (undo) free.mutate(undo); }}>{t('رجّعها', 'Allow them')}</Button></Sheet>
      <View>{me.data ? <Row icon="user" title={t('حسابي', 'My account')} onPress={() => router.push('/account')} /> : null}</View>
    </Screen>
  );
}
