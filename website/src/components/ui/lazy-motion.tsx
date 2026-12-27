'use client';
import { LazyMotion } from 'motion/react';
import type { ReactNode } from 'react';

const features = () => import('./motion-features').then((x) => x.default);
/** The animation engine arrives after the page does. Use the `m.` components inside. */
export const Lazy = ({ children }: { children: ReactNode }) => <LazyMotion features={features} strict>{children}</LazyMotion>;
