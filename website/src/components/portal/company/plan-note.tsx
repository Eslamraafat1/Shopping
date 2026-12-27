'use client';
import { Link } from '@/i18n/navigation';
import { useT } from '@/lib/t';
import { useCompany } from '../context';

/** Said before someone fills a form the server would refuse. */
export function PlanNote({ children }: { children?: string }) {
  const { t } = useT(), c = useCompany();
  return <p className="rounded-md border-s-8 border-warn bg-bg p-4">{children ?? t('الميزة دي مش في باقتك دلوقتي.', 'Your plan does not include this right now.')} <Link className="font-semibold underline" href={`/${c.base}/plan`}>{t('شوف الباقات', 'See the plans')}</Link></p>;
}
