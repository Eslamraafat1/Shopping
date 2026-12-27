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
      <Rail><Stop first state="past"><Tx w="bold" size={17}>{t('بيتمسح فورًا', 'Removed at once')}</Tx><Tx>{t('اسمك، إيميلك، موبايلك، مشاويرك، صور بطاقتك، ورسايلك.', 'Your name, email, phone, trips, ID photos and messages.')}</Tx></Stop><Stop state="past"><Tx w="bold" size={17}>{t('بيفضل من غير اسمك', 'Kept without your name')}</Tx><Tx>{t('سجلات الفلوس والتسليم، عشان الحسابات القانونية.', 'Money and handover records, for legal accounts.')}</Tx></Stop><Stop last state="now"><Tx w="bold" size={17}>{t('قبل ما تمسح', 'Before you do')}</Tx><Tx>{t('سلّم أي طرد أو كاش معاك، واسحب رصيدك كله حتى لو أقل من ١٠ جنيه. لو عندك شركة أو محل، خلّص طرودهم وحسابهم كمان. لو فيه حاجة مفتوحة هنقولك هي إيه.', 'Hand over any parcel or cash you hold and take out your whole balance, even under EGP 10. If you run a company or a shop, finish its parcels and money too. If something is open we will say what.')}</Tx></Stop></Rail>
      <View><Check value={sure} onChange={setSure} label={t('فاهم إن ده مابيرجعش.', 'I understand this cannot be undone.')} /></View>
    </Screen>
  );
}
