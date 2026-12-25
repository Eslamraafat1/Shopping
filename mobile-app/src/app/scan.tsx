import { FindParcel } from '@/features/found';
import { useCompany } from '@/features/company';
import { usePrefs } from '@/lib/prefs';
import { useT } from '@/lib/t';
import { Screen } from '@/ui/screen';

export default function ScanScreen() { const { t } = useT(), c = useCompany(), { role } = usePrefs(); return <Screen title={t('امسح الطرد', 'Scan the parcel')} lead={t('امسح البوليصة أو الختم، وإحنا نقولك تعمل إيه.', 'Scan the label or the seal and we tell you what to do.')} line={role === 'company' ? c?.line ?? 'sky' : 'mango'} reload={false}><FindParcel /></Screen>; }
