import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { TextInput, View, type ScrollViewInstance } from 'react-native';
import type { Message } from '@/api/types';
import { api } from '@/lib/api';
import { when } from '@/lib/format';
import { useAction, useApi } from '@/lib/query';
import { useT } from '@/lib/t';
import { Failed, IconButton, Loading } from '@/ui/kit';
import { Screen } from '@/ui/screen';
import { Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

/** Two sides of one line. */
export default function Thread() {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>(), { l, t } = useT(), { c } = useTheme(), q = useApi<{ items: Message[] } | Message[]>(`/conversations/${id}`, 8000), [text, setText] = useState(''), list = useRef<ScrollViewInstance>(null);
  const items = Array.isArray(q.data) ? q.data : q.data?.items, send = useAction(() => api('POST', `/conversations/${id}`, { body: text.trim() }), undefined, () => { setText(''); setTimeout(() => list.current?.scrollToEnd({ animated: true }), 400); });
  return (
    <Screen title={title ?? t('المحادثة', 'Conversation')} line="aubergine" scroll={list} action={<View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
      <TextInput accessibilityLabel={t('اكتب رسالة', 'Write a message')} placeholder={t('اكتب رسالة', 'Write a message')} placeholderTextColor={c.inkMuted} multiline maxLength={2000} value={text} onChangeText={setText} style={{ flex: 1, minHeight: 58, maxHeight: 140, borderRadius: 8, borderWidth: 2.5, borderColor: c.ink, backgroundColor: c.surface, color: c.ink, paddingHorizontal: 14, paddingVertical: 14, fontSize: 17, fontFamily: 'Vazirmatn_500Medium', textAlign: 'start' as 'left' }} />
      <IconButton name="arrow" label={t('ابعت', 'Send')} color={c.onAubergine} onPress={() => { if (text.trim() && !send.isPending) send.mutate(); }} style={{ width: 58, height: 58, borderRadius: 8, backgroundColor: c.aubergine, opacity: text.trim() ? 1 : 0.45 }} /></View>}>
      {!items ? (q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : <Loading />) : <View style={{ gap: 14 }} accessibilityLiveRegion="polite">{items.map((m) => <View key={m.id} accessible accessibilityLabel={`${m.mine ? t('إنت', 'You') : t('هما', 'Them')}: ${m.body}. ${when(m.at, l)}`} style={{ alignSelf: m.mine ? 'flex-start' : 'flex-end', maxWidth: '84%', gap: 2 }}><View style={{ backgroundColor: m.mine ? c.mango : c.surface, borderRadius: 10, [m.mine ? 'borderBottomStartRadius' : 'borderBottomEndRadius']: 0, borderWidth: 2.5, borderColor: m.mine ? '#2b0f25' : c.ink, paddingHorizontal: 14, paddingVertical: 10 }}><Tx size={17} color={m.mine ? '#2b0f25' : c.ink} selectable>{m.body}</Tx></View><Tx size={12} color={c.inkMuted} style={{ alignSelf: m.mine ? 'flex-start' : 'flex-end' }}>{when(m.at, l)}</Tx></View>)}</View>}
    </Screen>
  );
}
