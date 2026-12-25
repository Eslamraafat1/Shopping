import { useState } from 'react';
import { View } from 'react-native';
import { api } from '@/lib/api';
import { useAction, useMe } from '@/lib/query';
import { leave } from '@/lib/session';
import { useT } from '@/lib/t';
import { Button, Check } from '@/ui/kit';
import { Rail, Stop } from '@/ui/rail';
import { Screen } from '@/ui/screen';
import { Tx } from '@/ui/text';

export default function DeleteAccount() {
  const { t } = useT(), me = useMe(), [sure, setSure] = useState(false), gone = useAction(() => api('DELETE', '/me', { confirm: 'DELETE' }), t('حسابك اتمسح', 'Your account is deleted'), () => void leave(me.data?.userId, true));
  return (
    <Screen title={t('امسح حسابي', 'Delete my account')} line="aubergine" reload={false} action={<Button tone="bad" icon="bin" busy={gone.isPending} disabled={!sure || !me.data} onPress={() => gone.mutate()}>{t('امسح نهائي', 'Delete for good')}</Button>}>
      <Rail><Stop first state="past"><Tx w="bold" size={17}>{t('بيتمسح فورًا', 'Removed at once')}</Tx><Tx>{t('اسمك، إيميلك، موبايلك، مشاويرك، صور بطاقتك، ورسايلك.', 'Your name, email, phone, trips, ID photos and messages.')}</Tx></Stop><Stop state="past"><Tx w="bold" size={17}>{t('بيفضل من غير اسمك', 'Kept without your name')}</Tx><Tx>{t('سجلات الفلوس والتسليم، عشان الحسابات القانونية.', 'Money and handover records, for legal accounts.')}</Tx></Stop><Stop last state="now"><Tx w="bold" size={17}>{t('قبل ما تمسح', 'Before you do')}</Tx><Tx>{t('سلّم أي طرد معاك، واقفل أي فلوس ليك أو عليك. لو فيه حاجة مفتوحة هنقولك.', 'Hand over any parcel you hold and settle money owed to or by you. If something is open we will say so.')}</Tx></Stop></Rail>
      <View><Check value={sure} onChange={setSure} label={t('فاهم إن ده مابيرجعش.', 'I understand this cannot be undone.')} /></View>
    </Screen>
  );
}
