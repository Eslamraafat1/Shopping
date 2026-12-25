'use client';
import { createContext, useContext, type ReactNode } from 'react';
const Ctx = createContext('');
export const PointProvider = ({ id, children }: { id: string; children: ReactNode }) => <Ctx value={id}>{children}</Ctx>;
export const usePointId = (): string => useContext(Ctx);
