import { createTimeline, type Timeline } from 'animejs';
import type { Mount } from '../live';

/** Opening a question sends a note from hand to hand to the driver; it comes back with the answer. A second press skips the wait. */
const mount: Mount = (section) => {
  const aisle = section.querySelector<HTMLElement>('[data-aisle]')!, note = section.querySelector<HTMLElement>('[data-note]')!, hands = [...section.querySelectorAll<HTMLElement>('[data-hand]')], palms = [...section.querySelectorAll<HTMLElement>('[data-palm]')]; let run: Timeline | undefined, done: (() => void) | undefined;
  const finish = () => { run?.pause(); run = undefined; const f = done; done = undefined; for (const n of [note, ...hands]) { n.style.opacity = '0'; n.style.transform = ''; } f?.(); };
  const pass = (box: HTMLDetailsElement) => {
    const r = aisle.getBoundingClientRect(), at = palms.map((p, i) => { const q = p.getBoundingClientRect(); return { x: q.left - r.left - 40, y: q.top - r.top - 24, s: [1, 0.72, 0.54, 0.4][i]! }; });
    const seen = r.bottom > 80 && r.top < innerHeight - 80; box.dataset.busy = ''; done = () => { delete box.dataset.busy; box.open = true; box.querySelector('[data-answer]')?.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 -10% 0)' }], { duration: 260, easing: 'ease-out' }); }; if (!seen) return finish();
    const tl = createTimeline({ onComplete: finish }), step = 150, order = [0, 1, 2, 3, 2, 1, 0]; tl.set(note, { opacity: 1, translateX: at[0]!.x, translateY: at[0]!.y + 90, scale: 1.1, rotate: -8 }, 0);
    hands.forEach((h, i) => { tl.add(h, { opacity: { to: 1, duration: 60 }, translateY: ['38%', '0%'], duration: 190, ease: 'outBack' }, i * step * 0.8); tl.add(h, { translateY: '55%', opacity: { to: 0, delay: 120, duration: 80 }, duration: 200, ease: 'inQuad' }, 120 + (7 - i) * step); });
    order.forEach((k, i) => { const p = at[k]!; tl.add(note, { translateX: p.x, translateY: [{ to: p.y - 26 * p.s, duration: step * 0.6, ease: 'outQuad' }, { to: p.y, duration: step * 0.4, ease: 'inQuad' }], scale: p.s, rotate: i % 2 ? 7 : -7, duration: step, ease: 'inOutQuad' }, 90 + i * step); }); run = tl;
  };
  const press = (e: MouseEvent) => {
    const head = (e.target as HTMLElement).closest('summary'), box = head?.parentElement as HTMLDetailsElement | null | undefined; if (!box) return; if (box.open) return; e.preventDefault(); const same = 'busy' in box.dataset; if (done) finish(); if (same) return; for (const o of section.querySelectorAll('details')) o.open = false; pass(box);
  };
  section.addEventListener('click', press);
  return () => { section.removeEventListener('click', press); if (done) finish(); };
};
export default mount;
