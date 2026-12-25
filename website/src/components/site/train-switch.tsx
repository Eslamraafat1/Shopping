'use client';
import { useTheme } from 'next-themes';
import { useRef } from 'react';
import { Icon } from '@/components/ui/icon';
import { useMounted } from '@/components/ui/switches';
import { calm } from '@/lib/motion';
import { useT } from '@/lib/t';

/** A train passes and the light changes: the theme flips while the carriage covers the screen. */
export function TrainSwitch() {
  const { t } = useT(), { resolvedTheme, setTheme } = useTheme(), mounted = useMounted(), busy = useRef(false);
  const dark = mounted && resolvedTheme === 'dark', next = dark ? 'light' : 'dark';
  const go = () => {
    if (busy.current) return;
    if (calm()) return setTheme(next);
    busy.current = true;
    const train = document.createElement('div'), way = document.documentElement.dir === 'rtl' ? 1 : -1;
    train.className = 'pass-train'; train.setAttribute('aria-hidden', 'true'); train.innerHTML = '<i></i><b></b><i></i>'; document.body.append(train);
    const run = train.animate([{ transform: `translateX(${-way * 100}%)` }, { transform: 'translateX(0)', offset: 0.45, easing: 'linear' }, { transform: 'translateX(0)', offset: 0.55, easing: 'cubic-bezier(.6,0,.9,.6)' }, { transform: `translateX(${way * 100}%)` }], { duration: 1100, easing: 'cubic-bezier(.1,.5,.4,1)' });
    setTimeout(() => setTheme(next), 545);
    run.onfinish = () => { train.remove(); busy.current = false; };
  };
  return <button type="button" onClick={go} aria-label={dark ? t('اطلع لنور النهار', 'Come up to daylight') : t('انزل تحت الأرض: الوضع الليلي', 'Go underground: night mode')} className="grid size-11 place-items-center rounded-md hover:bg-grout/60"><Icon name={dark ? 'sun' : 'moon'} dot="var(--mango)" /></button>;
}
