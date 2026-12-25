import type { Company, LineColor } from '@/api/types';
import { useApi, useMe } from '@/lib/query';
import { usePrefs } from '@/lib/prefs';

export type CompanyContext = { id: string; role: 'owner' | 'staff' | 'carrier_manager'; carrier: boolean; line: LineColor; data: Company | undefined; verified: boolean; error: unknown };
/** The company on screen: the one chosen under "My lines", or the first. Null until we know who this is. */
export function useCompany(): CompanyContext | null {
  const me = useMe(), { companyId } = usePrefs(), m = me.data?.companies.find((c) => c.id === companyId) ?? me.data?.companies[0], q = useApi<Company>(m ? `/companies/${m.id}` : null), carrier = m?.kind === 'carrier';
  return m ? { id: m.id, role: m.role, carrier, line: carrier ? 'pistachio' : 'sky', data: q.data, verified: q.data?.status === 'verified', error: q.error } : null;
}
