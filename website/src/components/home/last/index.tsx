import type { Locale } from '@/config/brand';
import { Late } from '../late';
import { Station } from '../station';
import { LastScene } from './shell';

/** 15. Every line on the page meets in one curve, and the dot lands under it. */
export function LastStation({ l }: { l: Locale }) {
  return <Station id="last" pin={2.8} className="late-stage"><Late tool="last"><LastScene l={l} notes={null} /></Late></Station>;
}
