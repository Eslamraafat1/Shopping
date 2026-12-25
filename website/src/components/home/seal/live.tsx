import type { Mount } from '../live';
import { ease, progress, span } from '../stage';

/** Two halves of cloth share one seam. Above the slider the seam opens in a curve; below it stays shut. */
const mount: Mount = (section) => {
  const stage = section.querySelector<HTMLElement>('.stage')!, [a, b] = [...section.querySelectorAll<HTMLElement>('[data-half]')] as [HTMLElement, HTMLElement], edges = section.querySelectorAll<SVGPathElement>('[data-edge]'), pull = section.querySelector<HTMLElement>('[data-pull]')!, inside = section.querySelector<HTMLElement>('[data-inside]')!; let p = 0;
  const draw = () => {
    const w = stage.clientWidth, h = stage.clientHeight, y = ease(span(p, 0.08, 0.72)) * (h + 220) - 30, open = Math.min(w * 0.5 + 60, Math.pow(Math.max(0, y) / h, 1.6) * w * 0.62), away = span(p, 0.66, 0.84) * (w / 2 + 60), pts: [number, number][] = [];
    for (let i = 0; i <= 26; i++) { const v = i / 26; pts.push([open * Math.pow(1 - v, 1.7) + away, v * Math.max(0, y)]); } pts.push([away, h + 60]);
    const left = pts.map(([x, q]) => `${(w / 2 - x).toFixed(1)}px ${q.toFixed(1)}px`).join(','), right = pts.map(([x, q]) => `${(w / 2 + x).toFixed(1)}px ${q.toFixed(1)}px`).join(',');
    a.style.clipPath = `polygon(0 0,${left},0 ${h + 60}px)`; b.style.clipPath = `polygon(${w}px 0,${right},${w}px ${h + 60}px)`;
    const d = pts.map(([x, q], i) => `${i ? 'L' : 'M'}${(w / 2 - x).toFixed(1)} ${q.toFixed(1)}`).join('') + pts.map(([x, q], i) => `${i ? 'L' : 'M'}${(w / 2 + x).toFixed(1)} ${q.toFixed(1)}`).join(''); edges.forEach((e) => e.setAttribute('d', d));
    pull.style.transform = `translateY(${y - 40}px)`; inside.style.transform = `scale(${0.94 + ease(span(p, 0.2, 0.8)) * 0.06})`;
  };
  const stop = progress(section, (x) => { p = x; draw(); }), size = new ResizeObserver(draw); size.observe(stage);
  return () => { stop(); size.disconnect(); for (const e of [a, b, pull, inside]) e.removeAttribute('style'); };
};
export default mount;
