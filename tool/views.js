// Optional, read-only view of the demo's result. Keep the original DOM and copy action intact.
(() => {
  const byId = (id) => document.getElementById(id);
  const target = byId('rows') || byId('list') || byId('results');
  const title = '地域の代表点';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.style.cssText =
    'margin:12px 0;max-width:100%;width:auto;min-height:44px';
  const card = document.createElement('div');
  card.style.cssText = 'width:100%;max-width:360px;margin:0 auto 16px';
  card.id = 'summary-card';
  card.setAttribute('aria-live', 'polite');
  toggle.id = 'toggle-summary';
  toggle.setAttribute('aria-controls', card.id);
  target.before(toggle, card);
  let active = false;
  const clean = (v) =>
    String(v ?? '')
      .trim()
      .replace(/\s+/g, ' ');
  function rows() {
    if (byId('balance'))
      return [[byId('result').textContent, byId('summary').textContent]];
    return Array.from(target.children)
      .slice(0, 3)
      .map((row) => {
        const b = row.querySelector('b');
        const strong = row.querySelector('strong');
        const details = row.querySelector('small,span');
        const info = [strong?.textContent, details?.textContent]
          .filter(Boolean)
          .join('   ·   ');
        return [b?.textContent || row.textContent, info];
      });
  }
  function clip(text, limit) {
    let units = 0,
      res = '';
    for (const ch of text) {
      units += ch.charCodeAt(0) < 128 ? 1 : 2;
      if (units > limit) return res + '…';
      res += ch;
    }
    return res;
  }
  function refresh() {
    const lines = rows()
      .map((pair) => pair.map(clean))
      .filter(([a]) => a);
    const on = active && lines.length > 0;
    toggle.hidden = !lines.length;
    toggle.textContent = on ? '通常表示に戻す' : 'スマホ幅の要約を見る';
    toggle.setAttribute('aria-pressed', String(on));
    target.hidden = on;
    card.hidden = !on;
    if (!on) {
      card.replaceChildren();
      return;
    }
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const height = 50 + lines.length * 60;
    svg.setAttribute('viewBox', '0 0 360 ' + height);
    svg.setAttribute('width', '100%');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', title + '。' + lines.flat().join('、'));
    function add(tag, attrs, text) {
      const item = document.createElementNS(ns, tag);
      for (const [key, value] of Object.entries(attrs))
        item.setAttribute(key, value);
      if (text !== undefined) item.textContent = text;
      svg.append(item);
    }
    function label(x, y, text, fill, size = 13) {
      add(
        'text',
        {
          x,
          y,
          fill,
          'font-family': 'system-ui, sans-serif',
          'font-weight': 600,
          'font-size': size,
        },
        text
      );
    }
    add('rect', { width: 360, height, rx: 13, fill: '#113840' });
    label(16, 26, title, '#94e2ce');
    label(255, 26, target.children.length > 3 ? '先頭3件' : '要約', '#b8d2da');
    lines.forEach(([name, detail], i) => {
      const y = 40 + 60 * i;
      add('path', { d: 'M16 ' + y + ' H344', stroke: '#365b61' });
      label(16, y + 29, '0' + (i + 1), '#e9c07f');
      label(48, y + (detail ? 23 : 32), clip(name, 31), '#ffffff', 16);
      if (detail) label(48, y + 44, clip(detail, 37), '#c4dee2');
    });
    card.replaceChildren(svg);
  }
  toggle.addEventListener('click', () => {
    active = !active;
    refresh();
  });
  const observer = new MutationObserver(refresh);
  for (const el of [target, byId('summary')])
    if (el)
      observer.observe(el, {
        childList: true,
        subtree: true,
        characterData: true,
      });
  refresh();
})();
