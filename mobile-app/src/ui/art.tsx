import { Image } from 'expo-image';
import type { StyleProp, ImageStyle } from 'react-native';
import { useT } from '@/lib/t';

/** The same people as on the website, cut out. Width over height, so a height is enough to place one. */
export const art = {
  walkA: [require('@assets/art/walk-a.webp') as number, 351 / 868], walkB: [require('@assets/art/walk-b.webp') as number, 318 / 894], walkC: [require('@assets/art/walk-c.webp') as number, 235 / 882], walkD: [require('@assets/art/walk-d.webp') as number, 308 / 871],
  walkE: [require('@assets/art/walk-e.webp') as number, 326 / 878], walkF: [require('@assets/art/walk-f.webp') as number, 255 / 882], walkG: [require('@assets/art/walk-g.webp') as number, 300 / 875], walkH: [require('@assets/art/walk-h.webp') as number, 393 / 874],
  strapA: [require('@assets/art/strap-a.webp') as number, 270 / 841], strapB: [require('@assets/art/strap-b.webp') as number, 270 / 835], sitB: [require('@assets/art/sit-b.webp') as number, 335 / 858], sitC: [require('@assets/art/sit-c.webp') as number, 335 / 865], standA: [require('@assets/art/stand-a.webp') as number, 298 / 879], standB: [require('@assets/art/stand-b.webp') as number, 336 / 880],
  bag: [require('@assets/art/bag.webp') as number, 600 / 600], parcel: [require('@assets/art/parcel.webp') as number, 550 / 430], microbus: [require('@assets/art/microbus.webp') as number, 678 / 329],
} as const;
export type ArtName = keyof typeof art;
/** People walk the way the language reads. */
export function Art({ name, height, style }: { name: ArtName; height: number; style?: StyleProp<ImageStyle> }) {
  const { rtl } = useT(), [source, ratio] = art[name];
  return <Image source={source} contentFit="contain" cachePolicy="memory" accessible={false} aria-hidden style={[{ height, width: height * ratio }, rtl ? { transform: [{ scaleX: -1 }] } : null, style]} />;
}
