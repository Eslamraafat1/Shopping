import type { ComponentType } from 'react';

export interface Words { title: string; description: string }
/** One piece of long text. The body lives beside its index as `<slug>.ar.mdx` and `<slug>.en.mdx`. */
export interface Piece { slug: string; ar: Words; en: Words; load: { ar: () => Promise<{ default: ComponentType }>; en: () => Promise<{ default: ComponentType }> } }
export interface Article extends Piece {
  /** Picture name under src/images */
  img: string; date: string; minutes: number; topic: 'commuter' | 'brand' | 'carrier' | 'everyone';
  /** The answer in one or two sentences, shown first. */
  answer: { ar: string; en: string };
}
export interface HelpPage extends Piece { group: 'commuter' | 'company' | 'recipient' | 'account'; words: string }
export interface LegalPage extends Piece { updated: string }
