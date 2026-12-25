import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import type { Conversation } from '@/api/types';
import { startChat, TextSheet } from '@/features/sheets';
import { when } from '@/lib/format';
import { statusLabel } from '@/lib/labels';
import { useApi } from '@/lib/query';
import { useT } from '@/lib/t';
import { Button, Empty, Failed, Loading, Row, Rows } from '@/ui/kit';
import { Screen } from '@/ui/screen';

export default function Messages() {
  const { l, t } = useT(), router = useRouter(), q = useApi<{ items: Conversation[] }>('/conversations', 30_000), [open, setOpen] = useState(false);
  return (
    <Screen title={t('الرسايل والدعم', 'Messages and support')} line="aubergine" action={<Button icon="message" onPress={() => setOpen(true)}>{t('اكتب للدعم', 'Write to support')}</Button>}>
      {!q.data ? (q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : <Loading />) : q.data.items.length === 0 ? <Empty who="walkC" title={t('لسه مفيش رسايل', 'No messages yet')}>{t('عندك سؤال؟ اكتبلنا، وحد من الفريق هيرد عليك هنا.', 'A question? Write to us and a person on the team answers here.')}</Empty>
        : <View><Rows>{q.data.items.map((x) => <Row key={x.id} icon={x.kind === 'support' ? 'message' : 'parcel'} title={x.subject ?? (x.kind === 'support' ? t('الدعم', 'Support') : t('عن طرد', 'About a parcel'))} note={`${when(x.createdAt, l)} · ${statusLabel(x.status, l)}`} onPress={() => router.push(`/chat/${x.id}?title=${encodeURIComponent(x.subject ?? (x.kind === 'support' ? t('الدعم', 'Support') : t('عن طرد', 'About a parcel')))}`)} />)}</Rows></View>}
      <TextSheet open={open} close={() => setOpen(false)} title={t('إزاي نساعدك؟', 'How can we help?')} lead={t('لو في خطر، افتح «الأمان» الأول.', 'If you are in danger, open Safety first.')} label={t('رسالتك', 'Your message')} min={2} send={async (b) => { const r = await startChat(null, b); router.push(`/chat/${r.id}`); }} done={t('وصلتنا', 'We have it')} />
    </Screen>
  );
}
