'use client';
import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'motion/react';
import { Icon } from '@/components/ui/icon';
import { inputClass } from '@/components/ui/kit';
import { num } from '@/lib/format';
import { useCalm } from '@/lib/motion';
import { useT } from '@/lib/t';
import { tall, Track, wide } from './track';

interface Dot { road: number; at: number }
/** A small queue model: parcels arrive at a steady pace and one line can only let some through. The lever opens four more. */
export default function Board() {
  const { l, t } = useT(), still = useCalm(), [thrown, set] = useState(false), [name, setName] = useState(''), [phone, setPhone] = useState(false), [counted, setSeen] = useState({ waiting: 9, moved: 0 }), box = useRef<HTMLDivElement>(null), group = useRef<SVGGElement>(null), pull = useMotionValue(0), turn = useTransform(pull, [0, 120], [-34, 34]);
  const own = name.trim() || t('شركتك', 'Your company'), board = phone ? tall : wide;
  useEffect(() => { const m = matchMedia('(max-width: 767px)'), f = () => setPhone(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  const seen = still ? { waiting: thrown ? 0 : 9, moved: thrown ? 16 : 0 } : counted;
  const flip = (on: boolean) => { set(on); void animate(pull, on ? 120 : 0, still ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 22 }); };
  const live = useRef(thrown); useEffect(() => { live.current = thrown; }, [thrown]);
  useEffect(() => {
    const g = group.current, el = box.current; if (!g || !el) return; const NS = 'http://www.w3.org/2000/svg', make = (d: string) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); return { p, len: p.getTotalLength() }; }, trunk = make(board.trunk), roads = [board.own, ...board.full].map(make), gap = 46;
    let dots: Dot[] = [], id = 0, last = 0, wait = 0, turnTo = 0, moved = 0, tick = 0, on = false;
    const slots = Math.floor(trunk.len / gap), shapes: SVGGElement[] = []; for (let i = 0; i < slots; i++) dots.push({ road: -1, at: trunk.len - 34 - i * gap });
    const shape = (i: number) => { let s = shapes[i]; if (!s) { s = document.createElementNS(NS, 'g'); s.innerHTML = '<rect x="-17" y="-17" width="34" height="34" rx="6" fill="#d9a04e" stroke="#2b0f25" stroke-width="5"/><rect x="-17" y="-5" width="34" height="10" fill="var(--pistachio)" stroke="#2b0f25" stroke-width="3"/>'; g.append(s); shapes[i] = s; } return s; };
    const step = (dt: number) => {
      const queue = dots.filter((d) => d.road < 0).sort((a, b) => b.at - a.at); queue.forEach((d, i) => { const stop = trunk.len - 34 - i * gap; d.at = Math.min(stop, d.at + 170 * dt); });
      wait -= dt; const first = queue[0], open = live.current; if (first && wait <= 0 && first.at >= trunk.len - 36) { first.road = open ? turnTo++ % 5 : 0; first.at = 0; wait = open ? 0.22 : 1.5; if (first.road > 0) moved++; }
      for (const d of dots) if (d.road >= 0) d.at += (open || d.road ? 210 : 120) * dt; dots = dots.filter((d) => d.road < 0 || d.at < roads[d.road]!.len); if (queue.length < slots && (!queue.length || queue.at(-1)!.at > gap * 0.4)) dots.push({ road: -1, at: -20 });
      tick += dt; if (tick > 0.4) { tick = 0; setSeen({ waiting: queue.filter((d, i) => d.at >= trunk.len - 38 - i * gap).length, moved }); }
    };
    const draw = () => { dots.forEach((d, i) => { const r = d.road < 0 ? trunk : roads[d.road]!, p = r.p.getPointAtLength(Math.max(0, d.at)); shape(i).setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`); }); shapes.forEach((s, i) => { s.style.display = i < dots.length ? '' : 'none'; }); };
    if (still) { if (thrown) { dots = dots.slice(0, 2); roads.forEach((r, k) => { for (let i = 1; i < 5; i++) dots.push({ road: k, at: (r.len * i) / 5 }); }); } draw(); return () => { g.replaceChildren(); }; }
    const loop = (now: number) => { step(Math.min(0.05, (now - last) / 1000)); last = now; draw(); id = requestAnimationFrame(loop); }; draw();
    const see = new IntersectionObserver(([e]) => { if (!!e?.isIntersecting === on) return; on = !on; if (on) { last = performance.now(); id = requestAnimationFrame(loop); } else cancelAnimationFrame(id); }); see.observe(el);
    return () => { cancelAnimationFrame(id); see.disconnect(); g.replaceChildren(); };
  }, [board, still, still && thrown]); // eslint-disable-line react-hooks/exhaustive-deps -- live motion reads the lever through a ref so the queue is not restarted
  return (
    <div ref={box} className="mt-4 px-2 pb-10 md:px-6">
      <Track l={l} thrown={thrown} board={board} dots={group} />
      <div className="mt-2 grid min-h-44 gap-6 px-2 md:min-h-36 md:grid-cols-[auto_1fr_auto] md:items-center md:gap-12">
        <div className="flex items-center gap-6">
          <button type="button" role="switch" aria-checked={thrown} onClick={() => flip(!thrown)} data-cursor="drag" className="relative h-32 w-40 shrink-0 touch-none rounded-2xl bg-on-line" aria-label={t('ذراع التحويلة', 'Junction lever')}>
            <span aria-hidden className="absolute inset-x-6 bottom-5 h-4 rounded-full bg-[#5d4157]" />
            <motion.span aria-hidden style={{ rotate: turn, transformOrigin: '50% 100%' }} className="absolute bottom-6 left-1/2 -ml-2.5 block h-24 w-5 rounded-full bg-[#dfe5e6]"><i className="absolute -top-4 left-1/2 size-12 -translate-x-1/2 rounded-full border-[7px] border-[#2b0f25] bg-mango" /></motion.span>
            <motion.span aria-hidden tabIndex={-1} drag="x" dragConstraints={{ left: 0, right: 120 }} dragElastic={0.08} dragMomentum={false} style={{ x: pull }} onDragEnd={() => flip(pull.get() > 60)} onClick={(e) => e.stopPropagation()} onTap={() => { if (Math.abs(pull.getVelocity()) < 5) flip(!thrown); }} className="absolute inset-y-0 -left-2 block w-14 cursor-grab active:cursor-grabbing" />
          </button>
          <p className="max-w-52 font-display text-2xl font-extrabold leading-snug">{thrown ? t('التحويلة مفتوحة', 'The junction is open') : t('شد الدراع', 'Pull the lever')}</p>
        </div>
        <div className="grid gap-1" aria-live="polite"><p className="font-display text-xl font-bold md:text-3xl">{thrown ? t(`${own}: الطرود ماشية تاني.`, `${own}: parcels are moving again.`) : t(`${own}: ${num(seen.waiting, l)} طرود واقفة.`, `${own}: ${seen.waiting} parcels waiting.`)}</p><p className="flex items-center gap-2 font-semibold"><Icon name="seal" className="size-6" />{thrown ? t(`كل طرد لسه عليه شريط ${own}. اتحوّل ${num(seen.moved, l)} لحد دلوقتي.`, `Every parcel still wears ${own}'s tape. ${seen.moved} switched so far.`) : t('محاكاة صغيرة، مش بيانات شركة حقيقية.', 'A small simulation, not a real company.')}</p></div>
        <label className="grid gap-1 font-semibold">{t('اسم شركتك', 'Your company name')}<input value={name} maxLength={24} autoComplete="organization" onChange={(e) => setName(e.target.value)} className={`${inputClass} bg-surface text-ink md:w-64`} /></label>
      </div>
    </div>
  );
}
