'use client';
import { useEffect, useRef, useState } from 'react';
import { Button, inputClass } from '@/components/ui/kit';
import { useT } from '@/lib/t';

type Detector = { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
/** The camera where the browser can read codes, and typing everywhere. A tracking link in a QR gives its code. */
export function Scanner({ onValue, busy = false }: { onValue: (v: string) => void; busy?: boolean }) {
  const { t } = useT(), [on, setOn] = useState(false), [text, setText] = useState(''), [problem, setProblem] = useState(''), video = useRef<HTMLVideoElement>(null), found = useRef(onValue);
  useEffect(() => { found.current = onValue; });
  useEffect(() => {
    if (!on) return;
    let stream: MediaStream | undefined, timer: ReturnType<typeof setInterval> | undefined, stopped = false;
    const Make = (window as unknown as { BarcodeDetector: new (o: object) => Detector }).BarcodeDetector;
    void navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(async (s) => {
      stream = s; if (stopped || !video.current) { s.getTracks().forEach((x) => x.stop()); return; }
      video.current.srcObject = s; await video.current.play();
      const detector = new Make({ formats: ['qr_code', 'code_128'] });
      timer = setInterval(() => { if (video.current) void detector.detect(video.current).then(([c]) => { if (c) { setOn(false); found.current(c.rawValue.split('/').pop()!); } }).catch(() => undefined); }, 250);
    }).catch(() => { setOn(false); setProblem(t('الكاميرا مش متاحة. اكتب الكود.', 'The camera is not available. Type the code.')); });
    return () => { stopped = true; clearInterval(timer); stream?.getTracks().forEach((x) => x.stop()); };
  }, [on, t]);
  const start = (): void => { if ('BarcodeDetector' in window) { setProblem(''); setOn(true); } else setProblem(t('المتصفح ده مابيقراش الأكواد. اكتب الكود تحت البوليصة.', 'This browser cannot read codes. Type the code printed on the label.')); };
  return (
    <div className="grid gap-4">
      {on ? <video ref={video} muted playsInline className="aspect-video w-full rounded-md bg-black object-cover" /> : null}
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) onValue(text.trim()); }} className="flex flex-wrap items-end gap-3">
        <label className="min-w-48 flex-1"><span className="mb-1.5 block font-semibold">{t('كود البوليصة أو رقم الختم', 'Label code or seal number')}</span><input autoFocus dir="ltr" value={text} onChange={(e) => setText(e.target.value)} className={`${inputClass} font-mono text-xl uppercase`} autoComplete="off" /></label>
        <Button type="submit" icon="search" busy={busy}>{t('هات الطرد', 'Find it')}</Button><Button tone="line" icon="camera" onClick={() => (on ? setOn(false) : start())}>{on ? t('اقفل الكاميرا', 'Stop') : t('الكاميرا', 'Camera')}</Button>
      </form>
      {problem ? <p role="status" className="text-warn">{problem}</p> : null}
    </div>
  );
}
