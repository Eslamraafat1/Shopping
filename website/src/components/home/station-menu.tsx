'use client';
import { Dialog } from '@/components/ui/kit';
import { siteLive } from '@/lib/site-live';
import { useT } from '@/lib/t';
import { stations } from './stations';

export default function StationMenu({ onClose, here }: { onClose: () => void; here: number }) {
  const { t } = useT();
  return (
    <Dialog open onClose={onClose} title={t('إنت فين على الخط؟', 'Where are you on the line?')}>
      <ol className="relative grid ps-9 before:absolute before:inset-y-5 before:start-[0.55rem] before:w-2 before:rounded-full before:bg-aubergine sm:grid-cols-2 sm:gap-x-10">
        {stations.map((s, i) => [...s, i] as const).filter(([id]) => !siteLive()?.hidden.includes(id)).map(([id, ar, en, i]) => <li key={id}><a href={`#${id}`} onClick={onClose} aria-current={i === here ? 'location' : undefined} className="relative flex min-h-11 items-center text-lg font-semibold before:absolute before:-start-[2.13rem] before:size-6 before:rounded-full before:border-[5px] before:border-ink before:bg-surface hover:underline hover:decoration-mango hover:decoration-4 hover:underline-offset-4 aria-[current]:before:bg-mango">{t(ar, en)}</a></li>)}
      </ol>
    </Dialog>
  );
}
