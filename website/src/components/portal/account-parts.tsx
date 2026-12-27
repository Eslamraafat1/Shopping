'use client';
import { useState } from 'react';
import { Button, Failed, Field, Loading, Panel } from '@/components/ui/kit';
import { api } from '@/lib/api';
import { leave } from '@/lib/leave';
import { useT } from '@/lib/t';
import { useAction, useApi } from '@/lib/use-api';
import type { NotificationPrefs } from '@/server/people';
import { PageHead } from './shell';

export const toText = (m: number): string => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const toMin = (v: string): number => Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5));

/** Quiet hours belong to a person, whatever they do here. */
export function NotificationSettings() {
  const { t } = useT(), q = useApi<NotificationPrefs>('/me/notification-preferences');
  return <Panel title={t('الإشعارات', 'Notifications')}>{q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : !q.data ? <Loading rows={2} /> : <QuietForm key={q.dataUpdatedAt} start={q.data} />}</Panel>;
}
function QuietForm({ start }: { start: NotificationPrefs }) {
  const { t } = useT(), [v, set] = useState(start);
  const save = useAction(() => api('PUT', '/me/notification-preferences', v), t('اتحفظ', 'Saved'));
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="grid gap-4">
      <p>{t('في وقت الهدوء مابنرنّش على موبايلك. كل حاجة بتستناك جوه الحساب.', 'In quiet hours your phone stays silent. Everything still waits for you in your account.')}</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('هدوء من', 'Quiet from')}>{(p) => <input {...p} type="time" required value={toText(v.quietStartMin)} onChange={(e) => { if (e.target.value) set({ ...v, quietStartMin: toMin(e.target.value) }); }} />}</Field>
        <Field label={t('لحد', 'Until')}>{(p) => <input {...p} type="time" required value={toText(v.quietEndMin)} onChange={(e) => { if (e.target.value) set({ ...v, quietEndMin: toMin(e.target.value) }); }} />}</Field>
        <Field className="col-span-2" label={t('أقصى عدد في اليوم', 'Most in one day')} hint={v.quietStartMin === v.quietEndMin ? t('الوقتين زي بعض، يعني مفيش وقت هدوء.', 'Both times are the same, so there are no quiet hours.') : undefined}>{(p) => <input {...p} type="number" required min={0} max={20} value={v.dailyNotificationLimit} onChange={(e) => set({ ...v, dailyNotificationLimit: Number(e.target.value) })} />}</Field>
      </div>
      <Button type="submit" tone="line" className="justify-self-start" busy={save.isPending}>{t('احفظ', 'Save')}</Button>
    </form>
  );
}
/** The same way out for everyone. The server refuses while something is open and says what. */
export function DeleteAccount({ first }: { first: string }) {
  const { l, t } = useT(), [word, setWord] = useState('');
  const gone = useAction(() => api('DELETE', '/me', { confirm: 'DELETE' }), undefined, () => leave(`/${l}`));
  return (
    <Panel title={t('امسح حسابي', 'Delete my account')} line="bad">
      <p>{t('بنمسح بياناتك وبنقفل حسابك فورًا. سجلات الفلوس بتفضل من غير اسمك عشان الحسابات.', 'Your data goes and your account closes at once. Money records stay, without your name, for the accounts.')} {first} <a className="underline" href={`/${l}/delete-account`}>{t('التفاصيل', 'Details')}</a></p>
      <form onSubmit={(e) => { e.preventDefault(); gone.mutate(); }} className="mt-4 flex flex-wrap items-end gap-3">
        <Field className="flex-1" label={t('اكتب DELETE للتأكيد', 'Type DELETE to confirm')}>{(p) => <input {...p} dir="ltr" value={word} onChange={(e) => setWord(e.target.value)} required autoComplete="off" />}</Field>
        <Button type="submit" tone="bad" busy={gone.isPending} disabled={word !== 'DELETE'}>{t('امسح نهائي', 'Delete for good')}</Button>
      </form>
    </Panel>
  );
}
export function PointAccount() {
  const { t } = useT();
  return <><PageHead title={t('حسابي', 'My account')} /><div className="grid items-start gap-6 lg:grid-cols-2"><NotificationSettings /><DeleteAccount first={t('محلك لازم يتقفل كنقطة استلام الأول: كلّم الدعم، نفضّي الرف ونحاسبك، وبعدها امسح.', 'Your shop has to close as a partner point first: ask support, we clear the shelf and settle with you, then you can delete.')} /></div></>;
}
