import { api } from '@/lib/api';
import { useAction } from '@/lib/query';
import { useT } from '@/lib/t';
import { Button } from '@/ui/kit';
import { Sheet } from '@/ui/sheet';
import { Tx } from '@/ui/text';

/** Stops one company's offers. The server keeps the list, so it follows the person to any phone. */
export function BlockSheet({ open, close, company, note, onDone }: { open: boolean; close: () => void; company: { id: string; name: string }; note: string; onDone?: () => void }) {
  const { t } = useT(), block = useAction(() => api('POST', '/me/blocks', { kind: 'company', id: company.id }), t('مش هيوصلك عروض من الشركة دي تاني', 'You will get no more offers from this company'), () => { close(); onDone?.(); });
  return <Sheet open={open} onClose={close} title={t(`توقف عروض ${company.name}؟`, `Stop offers from ${company.name}?`)}><Tx>{note}</Tx><Button busy={block.isPending} tone="bad" onPress={() => block.mutate()}>{t('أيوه، وقّفها', 'Yes, stop them')}</Button><Button tone="line" onPress={close}>{t('لأ', 'No')}</Button></Sheet>;
}
