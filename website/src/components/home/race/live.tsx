import { gsap, progress } from '../stage';
import type { Mount } from '../live';
import { hours, joy, xAt, yAt, W, H } from './curve';

const sky: [number, string, string][] = [[0, '#ffd978', '#2b0f25'], [3, '#ffbe6b', '#2b0f25'], [5.2, '#f0915f', '#2b0f25'], [6.4, '#7a3a5e', '#ffffff'], [8, '#2b1733', '#ffffff'], [80, '#1a0b17', '#ffffff']];
/** One number, hours since noon, drives the sky, the clock, both lines and the face. */
const mount: Mount = (section, { l, t }) => {
  const q = (s: string) => section.querySelector<HTMLElement>(s)!, ground = q('[data-sky]'), clock = q('[data-clock]'), cut = section.querySelector<SVGRectElement>('[data-cut]')!, face = q('[data-face]'), mouth = section.querySelector<SVGPathElement>('[data-mouth]')!, side = l === 'ar' ? 'right' : 'left';
  const same = q('[data-run="same"] [data-bar]'), seat = q('[data-seat]'), wait = q('[data-run="wait"] [data-bar]'), slow = q('[data-slow]'), endA = q('[data-run="same"] [data-end]'), endB = q('[data-run="wait"] [data-end]'), textA = endA.textContent!, textB = endB.textContent!, days = [t('بكرة', 'Tomorrow'), t('بعد بكرة', 'Two days'), t('تالت يوم', 'Three days')];
  const nf = new Intl.NumberFormat(l === 'ar' ? 'ar-EG' : 'en', { minimumIntegerDigits: 2 }), n1 = new Intl.NumberFormat(l === 'ar' ? 'ar-EG' : 'en');
  const stop = progress(section, (raw) => {
    const p = Math.min(1, raw * 1.04), h = hours(p), i = Math.max(0, sky.findIndex((s, k) => h >= s[0] && h < (sky[k + 1]?.[0] ?? 999))), a = sky[i]!, b = sky[i + 1] ?? a, f = a === b ? 0 : (h - a[0]) / (b[0] - a[0]);
    ground.style.background = gsap.utils.interpolate(a[1], b[1], f); ground.style.color = f < 0.5 ? a[2] : b[2];
    if (h <= 7.8) { const min = Math.round((h * 60) / 5) * 5, hh = Math.floor(min / 60) || 12; clock.textContent = `${n1.format(hh)}:${nf.format(min % 60)}`; clock.style.fontSize = ''; } else { clock.textContent = days[Math.min(2, Math.floor((h - 7.8) / 23.3))]!; clock.style.fontSize = 'clamp(2.8rem,min(8.4vw,16svh),9rem)'; }
    const x = xAt(h) / W; cut.setAttribute('width', String(x * W + 20));
    face.style.left = l === 'ar' ? 'auto' : `${x * 100}%`; face.style.right = l === 'ar' ? `calc(${x * 100}% - ${face.offsetWidth}px)` : 'auto'; face.style.top = `${(yAt(h) / H) * 100}%`; const m = joy(h); mouth.setAttribute('d', `M25 ${(50 - (m - 0.45) * 8).toFixed(1)}Q40 ${(50 + (m - 0.45) * 34).toFixed(1)} 55 ${(50 - (m - 0.45) * 8).toFixed(1)}`);
    const go = Math.min(1, h / 5.5) * 60; same.style.width = seat.style[side] = `${go}%`; seat.style[side] = `${go}%`; wait.style.width = `${x * 100}%`; slow.style[side] = `${x * 100}%`;
    endA.textContent = h >= 5.5 ? textA : t('في السكة', 'On the way'); endB.textContent = p > 0.97 ? textB : h < 5.5 ? t('في السكة', 'On the way') : t('مستني', 'Waiting');
  });
  return () => { stop(); cut.setAttribute('width', String(W + 40)); clock.textContent = t('١٢:٠٠', '12:00'); clock.style.fontSize = ''; ground.removeAttribute('style'); same.style.width = '60%'; wait.style.width = '100%'; seat.removeAttribute('style'); slow.removeAttribute('style'); seat.style.insetInlineStart = '60%'; slow.style.insetInlineStart = '100%'; endA.textContent = textA; endB.textContent = textB; };
};
export default mount;
