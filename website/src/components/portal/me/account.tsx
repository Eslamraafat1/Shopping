'use client';
import { useState } from 'react';
import { Button, Failed, Field, FilePick, Loading, Panel, Tag } from '@/components/ui/kit';
import { api, fileToBase64 } from '@/lib/api';
import { statusLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, useApi } from '@/lib/use-api';
import { DeleteAccount } from '../account-parts';
import { PageHead } from '../shell';
import type { Home } from './types';

const kinds = ['national_id_front', 'national_id_back', 'selfie'] as const;
export function Account() {
  const { l, t } = useT(), h = useApi<Home>('/me/commuter'), [code, setCode] = useState('');
  const up = useAction(async ({ kind, file }: { kind: string; file: File }) => api('PUT', '/me/commuter/documents', { kind, image: await fileToBase64(file) }), t('وصلت، ومتشفّرة', 'Received and encrypted'));
  const join = useAction(() => api<{ company: string }>('POST', '/network/join', { code }), (r) => t(`طلبك وصل ${r.company}`, `Your request reached ${r.company}`), () => setCode(''));
  if (h.error) return <Failed error={h.error} />;
  if (!h.data) return <Loading />;
  const names = { national_id_front: t('وش البطاقة', 'ID, front'), national_id_back: t('ضهر البطاقة', 'ID, back'), selfie: t('صورة ليك دلوقتي', 'A photo of you now') };
  return (
    <>
      <PageHead title={t('حسابي', 'My account')}><Tag tone={h.data.status === 'verified' ? 'ok' : 'warn'}>{statusLabel(h.data.status, l)}</Tag></PageHead>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title={t('التوثيق', 'Verification')} line="mango"><p className="mb-4">{t('الصور متشفّرة، والمراجع بس بيشوفها، وكل مرة بيفتحها بتتسجل، وبتتمسح بعد ٩٠ يوم بالكتير.', 'Photos are encrypted, only a reviewer can open them, every view is recorded, and they are deleted after 90 days at the latest.')}</p>{h.data.status === 'verified' && h.data.documents.length === 0 ? <p className="font-semibold">{t('راجعنا بياناتك وصورك اتمسحت. مش محتاج تعمل حاجة.', 'You are verified and your photos have been removed. Nothing more to do.')}</p> : null}<ul className="grid gap-4">{(h.data.status === 'verified' && h.data.documents.length === 0 ? [] : kinds).map((k) => { const d = h.data.documents.find((x) => x.kind === k); return <li key={k}><Field label={names[k]} hint={d ? statusLabel(d.status, l) : undefined}>{(p) => <FilePick {...p} accept="image/*" capture={k === 'selfie' ? 'user' : 'environment'} disabled={up.isPending || d?.status === 'accepted'} onFile={(file) => { if (file) up.mutate({ kind: k, file }); }} />}</Field></li>; })}</ul></Panel>
        <div className="grid gap-6">
          <Panel title={t('شبكة شركة خاصة', 'A company’s private network')}><form onSubmit={(e) => { e.preventDefault(); join.mutate(); }} className="flex flex-wrap items-end gap-3"><Field className="flex-1" label={t('كود الدعوة', 'Invitation code')}>{(p) => <input {...p} dir="ltr" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} minLength={6} maxLength={20} required />}</Field><Button type="submit" busy={join.isPending}>{t('انضم', 'Join')}</Button></form></Panel>
          <DeleteAccount first={t('سلّم الطرود والكاش اللي معاك الأول، واسحب رصيدك كله، حتى لو أقل من ١٠ جنيه.', 'First hand over any parcel or cash you hold and take out your whole balance, even if it is under EGP 10.')} />
        </div>
      </div>
    </>
  );
}
