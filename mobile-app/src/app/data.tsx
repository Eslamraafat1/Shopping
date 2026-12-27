import { useT } from '@/lib/t';
import { openLegal } from '@/lib/legal';
import { Button } from '@/ui/kit';
import { Rail, Stop } from '@/ui/rail';
import { Screen } from '@/ui/screen';
import { Hx, Tx } from '@/ui/text';

/** The same facts as the store privacy answers, in plain words. */
export default function DataPage() {
  const { l, t } = useT();
  const items: [string, string][] = [
    [t('اسمك وإيميلك أو موبايلك', 'Your name, email or phone'), t('عشان الحساب. الناس بتشوف اسمك الأول بس.', 'For your account. Other people see your first name only.')],
    [t('صور البطاقة وصورتك', 'ID photos and a photo of you'), t('لو هتشيل طرود بس. متشفّرة، والمراجع بس بيفتحها، وبتتمسح لوحدها بعد ٩٠ يوم بالكتير.', 'Only if you carry parcels. Encrypted, opened by a reviewer only, and deleted after 90 days at the latest.')],
    [t('مشاويرك ومواعيدك', 'Your trips and times'), t('عشان نلاقي طرد على سكتك. محدش بيشوفها: لا الشركات ولا المستلمين.', 'To find parcels on your way. Nobody sees them: not companies, not buyers.')],
    [t('التسليمات والفلوس', 'Handovers and money'), t('مين سلّم مين وإمتى، والأرباح والكاش. دي سجلات حسابات.', 'Who handed what to whom and when, earnings and cash. These are accounting records.')],
    [t('صورة الطرد قبل ما يتختم', 'The photo before sealing'), t('الراسل بيصوّرها عشان تحمي الطرفين.', 'The sender takes it to protect both sides.')],
    [t('مكانك', 'Your location'), t('مابنتتبعوش. لو دوست «أقرب نقطة ليا» بنقراه مرة واحدة على موبايلك، ومابيتبعتش.', 'We do not track it. If you press “The point nearest me”, it is read once on your phone and not sent.')],
    [t('الكاميرا والصور', 'Camera and photos'), t('لما تدوس على الزرار بس: صورة أو مسح كود.', 'Only when you press the button, to take a photo or scan a code.')],
    [t('مفيش إعلانات ولا تتبّع', 'No ads, no tracking'), t('مابنبيعش بياناتك، ومفيش أدوات تتبّع في التطبيق.', 'We do not sell your data and there are no tracking tools in the app.')],
  ];
  return <Screen title={t('التطبيق بياخد إيه منك؟', 'What the app collects')} line="aubergine" reload={false} action={<Button tone="line" onPress={() => openLegal('privacy', l)}>{t('اقرا السياسة كاملة', 'Read the full policy')}</Button>}><Rail>{items.map(([a, b], i) => <Stop key={a} first={i === 0} last={i === items.length - 1} state="past"><Hx w="bold" size={20}>{a}</Hx><Tx>{b}</Tx></Stop>)}</Rail></Screen>;
}
