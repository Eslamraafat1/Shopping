import type { CSSProperties } from 'react';
import { getImageProps } from 'next/image';
import type { Locale } from '@/config/brand';

export interface Img { name: string; width: number; height: number; widths: number[]; alt: { ar: string; en: string }; blur: string }
const loader = (img: Img, type: 'avif' | 'webp') => ({ width }: { width: number }) => `/images/${img.name}-${img.widths.find((w) => w >= width) ?? img.widths.at(-1)}.${type}`;
/** The sizes are made ahead of time, so nothing is resized on the server while someone waits. */
export function sources(img: Img, sizes: string, type: 'avif' | 'webp') { return img.widths.map((w) => `/images/${img.name}-${w}.${type} ${w}w`).join(', '); }

/** A picture from our own set. `tall` is a second crop for phones; `night` swaps the picture with the theme. `when` marks one of a day and night pair: the head preloads the one this device wants, and the hidden one is never downloaded. Pass `alt=""` when the text beside it already says it. */
export function Pic({ img, l, alt, sizes = '(min-width: 1024px) 50vw, 100vw', className = '', priority = false, style, tall, when }: { img: Img; l: Locale; alt?: string; sizes?: string; className?: string; priority?: boolean; style?: CSSProperties; tall?: Img; when?: 'light' | 'dark' }) {
  const { props } = getImageProps({ src: `/images/${img.name}`, alt: alt ?? img.alt[l], width: img.width, height: img.height, sizes, loader: loader(img, 'webp'), priority: priority && !when, ...(img.blur ? { placeholder: 'blur' as const, blurDataURL: img.blur } : {}) });
  return (
    <picture className="contents">
      {priority && when && ([['(max-width: 767px)', tall ?? img], ['(min-width: 768px)', img]] as const).map(([m, x]) => <link key={m} rel="preload" as="image" type="image/avif" media={`${m} and (prefers-color-scheme: ${when})`} imageSrcSet={sources(x, sizes, 'avif')} imageSizes={sizes} fetchPriority="high" />)}
      {tall && <source type="image/avif" media="(max-width: 767px)" srcSet={sources(tall, sizes, 'avif')} sizes="100vw" />}
      {tall && <source type="image/webp" media="(max-width: 767px)" srcSet={sources(tall, sizes, 'webp')} sizes="100vw" />}
      <source type="image/avif" srcSet={sources(img, sizes, 'avif')} sizes={sizes} />
      <img {...props} {...(priority ? { fetchPriority: 'high' as const, loading: when ? 'lazy' as const : 'eager' as const } : {})} srcSet={sources(img, sizes, 'webp')} src={`/images/${img.name}-${img.widths[Math.min(1, img.widths.length - 1)]}.webp`} alt={alt ?? img.alt[l]} className={className} style={{ ...props.style, ...style }} />
    </picture>
  );
}
