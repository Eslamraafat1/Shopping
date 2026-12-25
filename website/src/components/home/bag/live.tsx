import type { Mount } from '../live';
import { clamp, ease, gsap, mix, progress, span } from '../stage';

/** The lens follows the pointer or finger; left alone, scrolling sweeps it across the bag until it finds the space and the parcel drops in. */
const mount: Mount = (section, { rtl }) => {
  const q = <T extends HTMLElement>(s: string) => section.querySelector<T>(s)!, scan = q('[data-scan]'), lens = q('[data-lens]'), ring = q('[data-ring]'), box = q('[data-box]'), gap = q('[data-gap]'), belt = q('[data-belt]'), hint = q('[data-hint]');
  const at = { x: 50, y: 45, r: 17 }; let own = false, p = 0, last = 0;
  const paint = () => { lens.style.clipPath = `circle(${at.r}% at ${at.x}% ${at.y}%)`; ring.style.left = `${at.x}%`; ring.style.top = `${at.y}%`; ring.style.width = `${at.r * 2}%`; };
  const move = (x: number, y: number, r: number, slow = 0.35) => gsap.to(at, { x, y, r, duration: slow, ease: 'power3.out', overwrite: true, onUpdate: paint });
  const path = [[27, 34], [36, 70], [56, 72], [38, 82], [68, 36]] as const;
  const auto = () => { const t = span(p, 0.12, 0.66) * (path.length - 1), i = Math.min(path.length - 2, Math.floor(t)), f = ease(t - i), a = path[i]!, b = path[i + 1]!; move(mix(a[0], b[0], f), mix(a[1], b[1], f), mix(17, 24, ease(span(p, 0.6, 0.72))), 0.25); };
  const stop = progress(section, (x) => { p = x; const come = 1 - ease(span(p, 0, 0.12)); scan.style.transform = `translateX(${come * (rtl ? 60 : -60)}%)`; belt.style.backgroundPositionX = `${(p - 1) * (rtl ? -40 : 40)}rem`; if (!own) auto(); const fit = ease(span(p, 0.7, 0.8)); box.style.scale = '1'; box.style.transform = `scale(${fit}) rotate(${(1 - fit) * 40}deg)`; gap.style.opacity = String(1 - fit); if (p > 0.66 && own && performance.now() - last > 900) { own = false; auto(); } });
  const follow = (e: PointerEvent) => { const r = scan.getBoundingClientRect(); own = true; last = performance.now(); hint.style.visibility = 'hidden'; move(clamp(((e.clientX - r.left) / r.width) * 100, 4, 96), clamp(((e.clientY - r.top) / r.height) * 100, 4, 96), p > 0.7 ? 22 : 18, 0.18); };
  const leave = () => { own = false; auto(); };
  scan.addEventListener('pointermove', follow); scan.addEventListener('pointerdown', follow); scan.addEventListener('pointerleave', leave); paint();
  return () => { stop(); gsap.killTweensOf(at); scan.removeEventListener('pointermove', follow); scan.removeEventListener('pointerdown', follow); scan.removeEventListener('pointerleave', leave); for (const n of [scan, lens, ring, box, gap, belt, hint]) n.removeAttribute('style'); ring.style.cssText = 'left:50%;top:45%'; };
};
export default mount;
