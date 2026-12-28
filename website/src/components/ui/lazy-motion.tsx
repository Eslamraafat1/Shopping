'use client';
import { LazyMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { onFirstMove } from '@/lib/motion';

const features = async () => { await new Promise<void>((go) => { onFirstMove(go); }); return (await import('./motion-features')).default; };
/** The animation engine arrives with the visitor's first move: until then nothing here has a reason to animate. Use the `m.` components inside. */
export const Lazy = ({ children }: { children: ReactNode }) => <LazyMotion features={features} strict>{children}</LazyMotion>;
