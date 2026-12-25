// "Arrives today?" for a shop's own page. Reads open facts only, sets no cookie and stores nothing.
(() => {
  const home = new URL(document.currentScript.src).origin;
  const words = {
    ar: { ask: 'هتستلم من فين؟', choose: 'اختار أقرب نقطة ليك', wait: 'بنشوف المشاوير…', same: 'يوصلك النهارده', later: 'مش هيلحق النهارده. ممكن يوصل', none: 'مفيش مشوار نوعدك بيه دلوقتي. البائع هيأكدلك الميعاد.', before: 'قبل', fail: 'مقدرناش نحسبها دلوقتي.' },
    en: { ask: 'Where will you collect it?', choose: 'Choose your nearest point', wait: 'Checking trips…', same: 'Arrives today', later: 'It will not make it today. It can arrive', none: 'No trip we can promise right now. The shop will confirm a time.', before: 'before', fail: 'We could not work it out just now.' },
  };
  const get = (path) => fetch(`${home}/api/v1${path}`, { credentials: 'omit' }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
  let points;
  for (const box of document.querySelectorAll('[data-belmarra-from]:not([data-ready])')) {
    box.dataset.ready = '';
    const lang = box.dataset.lang === 'en' ? 'en' : 'ar', w = words[lang], color = /^#[0-9a-f]{6}$/i.test(box.dataset.color ?? '') ? box.dataset.color : '#6A1B52';
    const root = box.attachShadow({ mode: 'open' });
    const el = (tag, text, css) => { const e = document.createElement(tag); if (text) e.textContent = text; if (css) e.style.cssText = css; return e; };
    const card = el('div', '', `direction:${lang === 'ar' ? 'rtl' : 'ltr'};font:16px/1.6 system-ui,sans-serif;color:#2B0F25;background:#fff;border:2px solid #d5dedb;border-inline-start:8px solid ${color};border-radius:6px;padding:14px 16px`);
    const label = el('label', w.ask, 'display:grid;gap:6px;font-weight:600'), select = el('select', '', 'font:inherit;min-height:44px;border:2px solid #d5dedb;border-radius:6px;padding:4px 8px;background:#fff;color:inherit');
    const out = el('p', '', 'margin:10px 0 0;font-weight:700;min-height:1.6em'); out.setAttribute('role', 'status');
    label.append(select); card.append(label, out); root.append(card); select.append(new Option(w.choose, ''));
    points ??= get('/points');
    points.then(({ items }) => { for (const p of items) if (p.id !== box.dataset.belmarraFrom) select.append(new Option(lang === 'ar' ? p.nameAr : p.nameEn, p.id)); }).catch(() => { out.textContent = w.fail; });
    const promise = (to, days) => {
      const d = new Date(Date.now() + 7_200_000), end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + days, 19, 30));
      return end <= Date.now() ? Promise.resolve({ kind: 'none' }) : get(`/promise?${new URLSearchParams({ from: box.dataset.belmarraFrom, to, deadline: end.toISOString() })}`);
    };
    select.addEventListener('change', async () => {
      const to = select.value; out.style.color = ''; out.textContent = to ? w.wait : '';
      if (!to) return;
      try {
        let p = await promise(to, 0);
        if (p.kind !== 'same_day') p = await promise(to, 3);
        if (select.value !== to) return;
        const at = p.arrivesBy && new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit', ...(p.kind === 'same_day' ? {} : { weekday: 'long' }) }).format(new Date(p.arrivesBy));
        out.textContent = p.kind === 'none' ? w.none : `${p.kind === 'same_day' ? w.same : w.later} ${w.before} ${at}`;
        if (p.kind === 'same_day') out.style.color = '#1D6B3C';
      } catch { out.textContent = w.fail; }
    });
  }
})();
