'use client';
import { createContext, useContext, type ReactNode } from 'react';

type Company = { id: string; name: string; status: string; role: string; base: 'company' | 'carrier' };
const Ctx = createContext<Company | null>(null);
export const CompanyProvider = ({ value, children }: { value: Company; children: ReactNode }) => <Ctx value={value}>{children}</Ctx>;
export function useCompany(): Company { const c = useContext(Ctx); if (!c) throw new Error('No company here'); return c; }
