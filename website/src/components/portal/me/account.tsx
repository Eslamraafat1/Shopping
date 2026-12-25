'use client';
import { useState } from 'react';
import { Button, Failed, Field, FilePick, Loading, Panel, Tag } from '@/components/ui/kit';
import { api, fileToBase64 } from '@/lib/api';
import { statusLabel } from '@/lib/labels';
import { leave } from '@/lib/leave';
import { useT } from '@/lib/t';
import { useAction, useApi } from '@/lib/use-api';
import { PageHead } from '../shell';
import type { Home } from './types';

const kinds = ['national_id_front', 'national_id_back', 'selfie'] as const;
export function Account() {
  const { l, t } = useT(), h = useApi<Home>('/me/commuter'), [word, setWord] = useState(''), [code, setCode] = useState('');
  const up = useAction(async ({ kind, file }: { kind: string; file: File }) => api('PUT', '/me/commuter/documents', { kind, image: await fileToBase64(file) }), t('وصلت، ومتشفّرة', 'Received and encrypted'));
  const join = useAction(() => api<{ company: string }>('POST', '/network/join', { code }), (r) => t(`طلبك وصل ${r.company}`, `Your request reached ${r.company}`), () => setCode(''));
  const gone = useAction(() => api('DELETE', '/me', { confirm: 'DELETE' }), undefined, () => leave(`/${l}`));
  if (h.error) return <Failed error={h.error} />;
  if (!h.data) return <Loading />;
  const names = { national_id_front: t('وش البطاقة', 'ID, front'), national_id_back: t('ضهر البطاقة', 'ID, back'), selfie: t('صورة ليك دلوقتي', 'A photo of you now') };
  return (
    <>
      <PageHead title={t('حسابي', 'My account')}><Tag tone={h.data.status === 'verified' ? 'ok' : 'warn'}>{statusLabel(h.data.status, l)}</Tag></PageHead>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title={t('التوثيق', 'Verification')} line="mango"><p className="mb-4">{t('الصور متشفّرة، والمراجع بس بيشوفها، وكل مرة بيفتحها بتتسجل، وبتتمسح بعد مدة.', 'Photos are encrypted, only a reviewer can open them, every view is recorded, and they are deleted after a set time.')}</p>{h.data.status === 'verified' && h.data.documents.length === 0 ? <p className="font-semibold">{t('راجعنا بياناتك وصورك اتمسحت. مش محتاج تعمل حاجة.', 'You are verified and your photos have been removed. Nothing more to do.')}</p> : null}<ul className="grid gap-4">{(h.data.status === 'verified' && h.data.documents.length === 0 ? [] : kinds).map((k) => { const d = h.data.documents.find((x) => x.kind === k); return <li key={k}><Field label={names[k]} hint={d ? statusLabel(d.status, l) : undefined}>{(p) => <FilePick {...p} accept="image/*" capture={k === 'selfie' ? 'user' : 'environment'} disabled={up.isPending || d?.status === 'accepted'} onFile={(file) => { if (file) up.mutate({ kind: k, file }); }} />}</Field></li>; })}</ul></Panel>
        <div className="grid gap-6">
          <Panel title={t('شبكة شركة خاصة', 'A company’s private network')}><form onSubmit={(e) => { e.preventDefault(); join.mutate(); }} className="flex flex-wrap items-end gap-3"><Field className="flex-1" label={t('كود الدعوة', 'Invitation code')}>{(p) => <input {...p} dir="ltr" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} minLength={6} maxLength={20} required />}</Field><Button type="submit" busy={join.isPending}>{t('انضم', 'Join')}</Button></form></Panel>
          <Panel title={t('امسح حسابي', 'Delete my account')} line="bad"><p>{t('بنمسح بياناتك ومشاويرك وصور بطاقتك فورًا. سجلات الفلوس بتفضل من غير اسمك عشان الحسابات. لو معاك طرد أو كاش، خلّصهم الأول.', 'Your data, trips and ID photos are removed at once. Money records stay without your name for the accounts. Finish any parcel or cash you hold first.')}</p><form onSubmit={(e) => { e.preventDefault(); gone.mutate(); }} className="mt-4 flex flex-wrap items-end gap-3"><Field className="flex-1" label={t('اكتب DELETE للتأكيد', 'Type DELETE to confirm')}>{(p) => <input {...p} dir="ltr" value={word} onChange={(e) => setWord(e.target.value)} required />}</Field><Button type="submit" tone="bad" busy={gone.isPending} disabled={word !== 'DELETE'}>{t('امسح نهائي', 'Delete for good')}</Button></form></Panel>
        </div>
      </div>
    </>
  );
}
