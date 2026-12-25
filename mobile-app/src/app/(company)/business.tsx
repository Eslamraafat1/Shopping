import { useCompany } from '@/features/company';
import { More } from '@/features/more';

export default function Business() { const c = useCompany(); return <More role="company" line={c?.line ?? 'sky'} />; }
