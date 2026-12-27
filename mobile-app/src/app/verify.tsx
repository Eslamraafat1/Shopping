import { useState } from 'react';
import { View } from 'react-native';
import type { DocKind } from '@/api/types';
import { useCommuter } from '@/features/commuter';
import { PhotoField } from '@/features/photo-field';
import { api } from '@/lib/api';
import { statusLabel } from '@/lib/labels';
import { discardPhoto, photoBase64 } from '@/lib/photo';
import { useAction } from '@/lib/query';
import { useT } from '@/lib/t';
import { Button, Empty, Failed, Loading, Tag } from '@/ui/kit';
import { Rail, Stop } from '@/ui/rail';
import { Screen } from '@/ui/screen';
import { Hx, Tx } from '@/ui/text';
import { useTheme } from '@/ui/theme';

/** Three photos, one at a time. Each is deleted from the phone once it has been received. */
export default function Verify() {
  const { l, t } = useT(), { c } = useTheme(), h = useCommuter(), [photo, setPhoto] = useState<string | null>(null), [passport, setPassport] = useState(false), d = h.data;
  const send = useAction(async (kind: DocKind) => { await api('PUT', '/me/commuter/documents', { kind, image: await photoBase64(photo!) }); }, t('وصلت، ومتشفّرة', 'Received and encrypted'), () => { discardPhoto(photo ?? undefined); setPhoto(null); });
  if (!d) return <Screen title={t('التوثيق', 'Verification')}>{h.error ? <Failed error={h.error} retry={() => void h.refetch()} /> : <Loading />}</Screen>;
  if (d.status === 'verified') return <Screen title={t('التوثيق', 'Verification')} line="pistachio"><Empty who="standA" title={t('حسابك متوثّق', 'You are verified')}>{t('راجعنا بياناتك. صور بطاقتك بتتمسح لوحدها بعد ٩٠ يوم بالكتير، ومش محتاج تعمل حاجة.', 'We checked your details. ID photos are deleted after 90 days at the latest and there is nothing more to do.')}</Empty></Screen>;
  const doc = (k: DocKind) => d.documents.find((x) => x.kind === k), withPassport = passport || Boolean(doc('passport')), kinds: DocKind[] = withPassport ? ['passport', 'selfie'] : ['national_id_front', 'national_id_back', 'selfie'], next = kinds.find((k) => { const x = doc(k); return !x || x.status === 'rejected'; });
  const names: Record<DocKind, string> = { national_id_front: t('وش البطاقة', 'ID, front'), national_id_back: t('ضهر البطاقة', 'ID, back'), passport: t('صفحة الصورة في الباسبور', 'Passport photo page'), selfie: t('صورة ليك دلوقتي', 'A photo of you now'), student_card: t('كارنيه الجامعة', 'Student card') };
  const tips: Partial<Record<DocKind, string>> = { national_id_front: t('على سطح غامق، والأربع أركان باينين، من غير فلاش.', 'On a dark surface, all four corners visible, no flash.'), national_id_back: t('نفس الحاجة من الناحية التانية.', 'The same, on the other side.'), passport: t('الصفحة كلها باينة ومن غير لمعة.', 'The whole page, without glare.'), selfie: t('وشك كله باين ومن غير نضارة شمس.', 'Your whole face, no sunglasses.') };
  return (
    <Screen title={t('التوثيق', 'Verification')} lead={t('الصور متشفّرة، والمراجع بس بيشوفها، وكل مرة بيفتحها بتتسجل، وبتتمسح بعد ٩٠ يوم بالكتير.', 'Photos are encrypted, only a reviewer can open them, every view is recorded, and they are deleted after 90 days at the latest.')} reload={!photo}
      action={next && photo ? <Button icon="lock" busy={send.isPending} onPress={() => send.mutate(next)}>{t('ابعتها', 'Send it')}</Button> : undefined}>
      <Rail>{kinds.map((k, i) => { const x = doc(k), now = k === next; return <Stop key={k} first={i === 0} last={i === kinds.length - 1} state={now ? 'now' : x ? 'past' : 'next'} color={c.mango}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Hx w="bold" size={21}>{names[k]}</Hx>{x ? <Tag tone={x.status === 'rejected' ? 'bad' : x.status === 'accepted' ? 'ok' : 'warn'}>{statusLabel(x.status, l)}</Tag> : null}</View>{now ? <PhotoField label={x?.status === 'rejected' ? t('محتاجين واحدة أوضح', 'We need a clearer one') : t('صوّرها', 'Take the photo')} hint={tips[k] ?? ''} value={photo} onChange={setPhoto} front={k === 'selfie'} library={k !== 'selfie'} /> : null}</Stop>; })}</Rail>
      {next ? null : <Tx size={17}>{t('كله وصل. بنراجع، وهنبعتلك أول ما نخلص.', 'We have everything. We are checking and will tell you when it is done.')}</Tx>}
      {!d.documents.length ? <Button tone="quiet" onPress={() => setPassport(!withPassport)}>{withPassport ? t('معايا بطاقة', 'I have a national ID') : t('معايا باسبور بس', 'I only have a passport')}</Button> : null}
    </Screen>
  );
}
