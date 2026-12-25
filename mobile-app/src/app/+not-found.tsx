import { useRouter } from 'expo-router';
import { useT } from '@/lib/t';
import { Button, Empty } from '@/ui/kit';
import { Screen } from '@/ui/screen';

export default function Lost() {
  const { t } = useT(), router = useRouter();
  return <Screen title={t('المحطة دي مش على الخط', 'No such stop')} line="sky" action={<Button onPress={() => router.replace('/')}>{t('ارجع للأول', 'Back to the start')}</Button>}><Empty who="microbus" title={t('اللينك ده مابيوصّلش لحاجة', 'This link leads nowhere')}>{t('يمكن اتكتب غلط أو خلص وقته.', 'It may be mistyped or out of date.')}</Empty></Screen>;
}
