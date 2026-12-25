'use client';
import { inputClass } from '@/components/ui/kit';
import { useT } from '@/lib/t';

export function CompanySwitch({ all, id }: { all: { id: string; name: string }[]; id: string }) {
  const { t } = useT();
  if (all.length < 2) return null;
  return <select aria-label={t('غيّر الشركة', 'Change company')} className={inputClass} value={id} onChange={(e) => { document.cookie = `bm_company=${e.target.value}; path=/; max-age=31536000; samesite=lax`; window.location.reload(); }}>{all.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>;
}
