'use client';
import { useState } from 'react';
import { Icon } from '@/components/ui/icon';
import { Button, Choice, Failed, Field, inputClass, Loading, Panel } from '@/components/ui/kit';
import { api } from '@/lib/api';
import { time, weekdays } from '@/lib/format';
import { modeLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, useApi, usePoints } from '@/lib/use-api';
import { PageHead } from '../shell';
import type { Home } from './types';

type Rule = { mode: 'route' | 'on_demand' | 'full_time'; days: number[]; startMin: number; endMin: number; maxParcels: number };
const toText = (m: number): string => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const toMin = (v: string): number => Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5));
const colour = { route: 'bg-mango', on_demand: 'bg-sky', full_time: 'bg-pistachio' } as const;

export function Work() { const h = useApi<Home>('/me/commuter'); return h.error ? <Failed error={h.error} /> : !h.data ? <Loading /> : <Editor h={h.data} />; }
function Editor({ h }: { h: Home }) {
  const { l, t } = useT(), { items, name } = usePoints(), days = weekdays(l), p = h.preferences;
  const [rules, setRules] = useState<Rule[]>(() => h.rules.map(({ mode, days: d, startMin, endMin, maxParcels }) => ({ mode, days: d, startMin, endMin, maxParcels })));
  const [quiet, setQuiet] = useState({ a: p?.quietStartMin ?? 1320, b: p?.quietEndMin ?? 480, n: p?.dailyNotificationLimit ?? 6 }), [near, setNear] = useState(''), [hours, setHours] = useState(2);
  const save = useAction(() => api('PUT', '/me/commuter/work', { rules, daysOff: p?.daysOff ?? [], paused: p?.paused ?? false, quietStartMin: quiet.a, quietEndMin: quiet.b, dailyNotificationLimit: quiet.n }), t('اتحفظ', 'Saved'));
  const demand = useAction((on: boolean) => api('POST', '/me/on-demand', on ? { on, hours, pointId: near || items[0]?.id } : { on }), t('تمام', 'Done'));
  const set = (i: number, x: Partial<Rule>): void => setRules((r) => r.map((y, k) => (k === i ? { ...y, ...x } : y)));
  const live = p?.onDemandUntil && Date.parse(p.onDemandUntil) > Date.parse(new Date().toISOString());
  return (
    <>
      <PageHead title={t('بتشتغل إزاي؟', 'How do you work?')} lead={t('من غير أي قواعد إنت «على سكتي» طول الوقت: بنعرض عليك اللي يناسب مشوارك بس. ضيف قواعد لو عايز تبدّل بين الأنظمة.', 'With no rules you are always “on my way”: we only show what fits your trip. Add rules to switch between modes.')} />
      <div className="grid items-start gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title={t('الميكس بتاعي', 'My mix')} action={<Button tone="line" icon="add" onClick={() => setRules((r) => [...r, { mode: 'route', days: [0, 1, 2, 3, 4], startMin: 480, endMin: 1080, maxParcels: 2 }])}>{t('قاعدة', 'Rule')}</Button>}>
          <Week rules={rules} />
          <ul className="mt-6 grid gap-5">{rules.map((r, i) => (
            <li key={i} className="grid gap-3 border-t-2 border-grout pt-4">
              <Choice label={t('النظام', 'Mode')} value={r.mode} onChange={(mode) => set(i, { mode })} options={(['route', 'on_demand', 'full_time'] as const).map((m) => [m, modeLabel(m, l)] as const)} />
              <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('الأيام', 'Days')}>{days.map((d, k) => <button key={d} type="button" aria-pressed={r.days.includes(k)} onClick={() => set(i, { days: r.days.includes(k) ? r.days.filter((x) => x !== k) : [...r.days, k] })} className={`min-h-10 rounded-md border-2 px-2.5 text-sm ${r.days.includes(k) ? 'border-ink bg-ink text-bg' : 'border-grout'}`}>{d}</button>)}</div>
              <div className="grid grid-cols-3 gap-3"><Field label={t('من', 'From')}>{(q) => <input {...q} type="time" value={toText(r.startMin)} onChange={(e) => set(i, { startMin: toMin(e.target.value) })} />}</Field><Field label={t('إلى', 'Until')}>{(q) => <input {...q} type="time" value={toText(r.endMin)} onChange={(e) => set(i, { endMin: toMin(e.target.value) })} />}</Field><Field label={t('أقصى طرود', 'Most parcels')}>{(q) => <input {...q} type="number" min={1} max={15} value={r.maxParcels} onChange={(e) => set(i, { maxParcels: Number(e.target.value) })} />}</Field></div>
              <Button tone="quiet" icon="close" className="justify-self-start" onClick={() => setRules((x) => x.filter((_, k) => k !== i))}>{t('شيل القاعدة', 'Remove the rule')}</Button>
            </li>))}</ul>
          <Button className="mt-5" busy={save.isPending} disabled={rules.some((r) => r.days.length === 0)} onClick={() => save.mutate()}>{t('احفظ', 'Save')}</Button>
        </Panel>
        <div className="grid gap-6">
          <Panel title={t('فاضي دلوقتي؟', 'Free right now?')} line="sky">
            {live ? <div className="grid gap-3"><p>{t(`إنت متاح لحد ${time(p!.onDemandUntil!, l)} جنب ${name(p!.onDemandPointId)}.`, `You are available until ${time(p!.onDemandUntil!, l)} near ${name(p!.onDemandPointId)}.`)}</p><Button tone="line" busy={demand.isPending} onClick={() => demand.mutate(false)}>{t('كفاية كده', 'Stop now')}</Button></div>
              : <div className="grid gap-4"><p>{t('هنعرض عليك شغل قريب من النقطة اللي تختارها. مابنتتبعش مكانك.', 'We offer jobs near the point you choose. We do not track where you are.')}</p><label className="grid gap-1.5"><span className="font-semibold">{t('جنب فين؟', 'Near where?')}</span><select className={inputClass} value={near || items[0]?.id} onChange={(e) => setNear(e.target.value)}>{items.map((x) => <option key={x.id} value={x.id}>{name(x.id)}</option>)}</select></label><Choice label={t('لمدة', 'For')} value={hours} onChange={setHours} options={[[1, t('ساعة', '1 hour')], [2, t('ساعتين', '2 hours')], [4, t('٤ ساعات', '4 hours')]]} /><Button icon="play" busy={demand.isPending} onClick={() => demand.mutate(true)}>{t('أنا متاح', 'I am available')}</Button></div>}
          </Panel>
          <Panel title={t('الإشعارات', 'Notifications')}><div className="grid grid-cols-2 gap-3"><Field label={t('هدوء من', 'Quiet from')}>{(q) => <input {...q} type="time" value={toText(quiet.a)} onChange={(e) => setQuiet({ ...quiet, a: toMin(e.target.value) })} />}</Field><Field label={t('لحد', 'Until')}>{(q) => <input {...q} type="time" value={toText(quiet.b)} onChange={(e) => setQuiet({ ...quiet, b: toMin(e.target.value) })} />}</Field><Field className="col-span-2" label={t('أقصى عدد في اليوم', 'Most in one day')}>{(q) => <input {...q} type="number" min={0} max={20} value={quiet.n} onChange={(e) => setQuiet({ ...quiet, n: Number(e.target.value) })} />}</Field></div><Button className="mt-4" tone="line" busy={save.isPending} onClick={() => save.mutate()}>{t('احفظ', 'Save')}</Button></Panel>
        </div>
      </div>
    </>
  );
}
function Week({ rules }: { rules: Rule[] }) {
  const { l, t } = useT();
  return <div className="grid gap-1" role="img" aria-label={t('رسم لأسبوعك حسب القواعد', 'Your week according to these rules')}>{weekdays(l).map((d, i) => <div key={d} className="grid grid-cols-[4.5rem_1fr] items-center gap-2 text-sm"><span className="text-ink-muted">{d}</span><span className="relative h-6 rounded-sm bg-bg">{rules.filter((r) => r.days.includes(i) && r.endMin > r.startMin).map((r, k) => <span key={k} className={`absolute inset-y-0 rounded-sm ${colour[r.mode]}`} style={{ insetInlineStart: `${(r.startMin / 1440) * 100}%`, width: `${((r.endMin - r.startMin) / 1440) * 100}%` }} />)}</span></div>)}<p className="mt-2 flex flex-wrap gap-4 text-sm">{(['route', 'on_demand', 'full_time'] as const).map((m) => <span key={m} className="inline-flex items-center gap-2"><span className={`h-2.5 w-6 rounded-full ${colour[m]}`} />{modeLabel(m, l)}</span>)}<Icon name="clock" className="ms-auto text-ink-muted" /></p></div>;
}
