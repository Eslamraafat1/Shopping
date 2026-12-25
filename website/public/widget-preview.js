const q = new URLSearchParams(location.search), box = document.createElement('div'), script = document.createElement('script');
box.dataset.belmarraFrom = q.get('from') ?? ''; box.dataset.lang = q.get('lang') ?? 'ar'; box.dataset.color = q.get('color') ?? '';
script.src = '/widget.js'; document.body.append(box, script);
