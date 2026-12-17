// Homepage catalogue: categories, search, filters, product details and WhatsApp enquiries.
// Data comes from /data/catalogue.json, built from the admin content on each deploy.
// Everything from the data is inserted with textContent, never as HTML.
(() => {
  const $ = (id) => document.getElementById(id);
  const grid = $('shop-grid');
  if (!grid) return;

  const url = (p) => encodeURI(p);
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...kids.filter(Boolean));
    return n;
  };

  const ICONS = {
    Laptops: 'M4 5h16v10H4zM2 19h20M9 15l-1 4M15 15l1 4',
    Smartphones: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2',
    Tablets: 'M5 2h14a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM11 19h2',
    Audio: 'M6 9a6 6 0 0 1 12 0v6M6 15v-3h3v6H6zM18 15v-3h-3v6h3z',
    Accessories: 'M7 7V5a5 5 0 0 1 10 0v2M5 7h14l-1 14H6z',
    'Computer Components': 'M3 8h18v8H3zM6 8V5M10 8V5M14 8V5M18 8V5M6 16v3M18 16v3',
  };
  const icon = (cat) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', ICONS[cat] || 'M12 3v18M3 12h18');
    svg.append(p);
    return svg;
  };

  // Filter keys derived from the spec text, so new products slot in without extra admin fields.
  const cpuFamily = (s) => {
    if (!s) return '';
    let m = s.match(/Core\s+Ultra\s+(\d)/i);
    if (m) return `Intel Core Ultra ${m[1]}`;
    if ((m = s.match(/Core\s+(i\d)/i))) return `Intel Core ${m[1].toLowerCase()}`;
    if ((m = s.match(/Ryzen\s+(\d)/i))) return `AMD Ryzen ${m[1]}`;
    if ((m = s.match(/Apple\s+(M\d)/i) || s.match(/^(M\d)\b/))) return `Apple ${m[1]}`;
    return s;
  };
  const size = (s) => ((s || '').match(/(\d+(?:\.\d+)?)\s*(GB|TB)/i) || []).slice(1, 3).join('').toUpperCase();
  const screen = (s) => {
    const m = (s || '').match(/(\d{2}(?:\.\d)?)\s*(?:"|”|-?inch)/i);
    return m ? `${m[1]}"` : '';
  };
  const sizeOrder = (v) => parseFloat(v) * (/TB/.test(v) ? 1024 : 1);

  const FACETS = [
    { key: 'brand', label: 'Brand', get: (p) => p.brand },
    { key: 'cpu', label: 'Processor', get: (p) => cpuFamily(p.processor) },
    { key: 'ram', label: 'RAM', get: (p) => size(p.ram), sort: (a, b) => sizeOrder(a) - sizeOrder(b) },
    { key: 'storage', label: 'Storage', get: (p) => size(p.storage), sort: (a, b) => sizeOrder(a) - sizeOrder(b) },
    { key: 'screen', label: 'Screen size', get: (p) => screen(p.display), sort: (a, b) => parseFloat(a) - parseFloat(b) },
    { key: 'condition', label: 'Condition', get: (p) => p.condition },
    { key: 'availability', label: 'Availability', get: (p) => (p.availability === 'On request' ? 'Ask for availability' : p.availability) },
  ];

  const state = { cat: 'All', q: '', f: {} };
  let data = { products: [], categories: [] };

  const summary = (p) =>
    p.kind === 'phone'
      ? [p.storage, p.ram && `${p.ram} RAM`].filter(Boolean).join(' · ') || 'Choose storage, colour and condition'
      : [p.processor, p.ram, p.storage, p.display].filter(Boolean).join(' · ') || p.notes || '';

  const specRows = (p) =>
    [
      ['Processor', p.processor], ['RAM', p.ram], ['Storage', p.storage], ['Display', p.display],
      ['Operating system', p.os], [p.kind === 'phone' ? 'Colours' : 'Notes', p.notes], ['Condition', p.condition],
    ].filter(([, v]) => v);

  const enquiry = (p) =>
    SAINT.wa(
      SAINT.productMessage(
        [['Brand', p.brand], ['Model', p.name], ['Category', p.category], ...specRows(p).filter(([k]) => k !== 'Notes' && k !== 'Colours')],
        p.enquiryNote,
      ),
    );

  const configLink = (p) => `/phones/?model=${encodeURIComponent(p.id)}`;
  const badge = (p) => {
    const label = p.availability === 'On request' ? 'Ask for availability' : p.availability;
    return el('span', { class: `badge badge-${p.availability.toLowerCase().replace(/\s+/g, '-')}`, text: label });
  };

  function matches(p) {
    if (state.cat !== 'All' && !state.cat.split('|').includes(p.category)) return false;
    for (const f of FACETS) if (state.f[f.key] && f.get(p) !== state.f[f.key]) return false;
    if (!state.q) return true;
    const hay = [p.brand, p.name, p.category, p.processor, p.ram, p.storage, p.display, p.notes, p.condition].join(' ').toLowerCase();
    return state.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
  }

  function renderTabs() {
    const counts = Object.fromEntries(data.categories.map((c) => [c, data.products.filter((p) => p.category === c).length]));
    $('shop-tabs').replaceChildren(
      ...['All', ...data.categories].map((c) =>
        el('button', {
          type: 'button', class: 'chip-btn', 'aria-pressed': String(state.cat === c),
          text: c === 'All' ? `All (${data.products.length})` : `${c} (${counts[c]})`,
          onclick: () => { state.cat = c; state.f = {}; render(); },
        }),
      ),
    );
  }

  function renderFacets() {
    const pool = data.products.filter((p) => state.cat === 'All' || state.cat.split('|').includes(p.category));
    const groups = FACETS.map((f) => {
      const values = [...new Set(pool.map(f.get).filter(Boolean))].sort(f.sort || ((a, b) => a.localeCompare(b)));
      if (values.length < 2 && !state.f[f.key]) return null; // a filter with one option filters nothing
      return el('fieldset', { class: 'facet' },
        el('legend', { text: f.label }),
        el('div', { class: 'facet-opts' }, ...values.map((v) =>
          el('button', {
            type: 'button', class: 'chip-btn small', 'aria-pressed': String(state.f[f.key] === v), text: v,
            onclick: () => { state.f[f.key] = state.f[f.key] === v ? '' : v; render(); },
          }))),
      );
    }).filter(Boolean);
    $('shop-facets').replaceChildren(...(groups.length ? groups : [el('p', { class: 'facet-empty', text: 'Filters appear here as more products are added.' })]));
  }

  function card(p) {
    const media = p.images[0]
      ? el('img', { src: url(p.images[0]), alt: `${p.brand} ${p.name}`, loading: 'lazy', width: 400, height: 300 })
      : el('span', { class: 'card-icon' }, icon(p.category));
    return el('li', { class: 'card' },
      el('button', { type: 'button', class: 'card-main', 'aria-label': `${p.brand} ${p.name}: view details`, onclick: () => openProduct(p.id) },
        el('span', { class: 'card-media' }, media),
        el('span', { class: 'card-meta' }, el('span', { class: 'card-brand', text: p.brand || p.category }), badge(p)),
        el('span', { class: 'card-name', text: p.name }),
        el('span', { class: 'card-sum', text: summary(p) }),
      ),
      el('div', { class: 'card-actions' },
        p.kind === 'phone'
          ? el('a', { class: 'btn btn-ghost', href: configLink(p), text: 'Configure' })
          : el('button', { type: 'button', class: 'btn btn-ghost', text: 'Details', onclick: () => openProduct(p.id) }),
        SAINT.hasWhatsApp && el('a', { class: 'btn btn-lime', href: enquiry(p), target: '_blank', rel: 'noopener', text: 'WhatsApp', 'aria-label': `Enquire about ${p.brand} ${p.name} on WhatsApp` }),
      ),
    );
  }

  function render() {
    renderTabs();
    renderFacets();
    const list = data.products.filter(matches);
    $('shop-count').textContent = list.length
      ? `${list.length} product${list.length === 1 ? '' : 's'} · prices on request`
      : 'No products match yet.';
    grid.replaceChildren(...list.map(card));
    if (!list.length) {
      grid.append(el('li', { class: 'shop-empty' },
        el('p', { text: state.cat !== 'All' && !data.products.some((p) => state.cat.split('|').includes(p.category))
          ? `We're adding ${state.cat.toLowerCase()} soon. Tell us what you need and we'll source it.`
          : 'Try clearing a filter, or tell us what you need and we\'ll source it.' }),
        SAINT.hasWhatsApp && el('a', { class: 'btn btn-lime', 'data-wa': '', href: SAINT.wa(`Hi SAINT TECH, I'm looking for: ${state.q || state.cat}`), target: '_blank', rel: 'noopener', text: 'Ask on WhatsApp' }),
      ));
    }
    $('shop-clear').hidden = !state.q && !Object.values(state.f).some(Boolean);
  }

  // Product details in a dialog; ?product=<id> makes them shareable.
  const dialog = $('product-dialog');
  function openProduct(id, push = true) {
    const p = data.products.find((x) => x.id === id);
    if (!p) return;
    $('pd-brand').textContent = [p.brand, p.category].filter(Boolean).join(' · ');
    $('pd-name').textContent = p.name;
    $('pd-badges').replaceChildren(badge(p), el('span', { class: 'badge', text: 'Price on request' }));
    $('pd-desc').textContent = p.description;
    $('pd-desc').hidden = !p.description;
    $('pd-specs').replaceChildren(...specRows(p).flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })]));
    $('pd-media').replaceChildren(
      p.images.length ? el('img', { src: url(p.images[0]), alt: `${p.brand} ${p.name}` }) : el('span', { class: 'card-icon big' }, icon(p.category)),
      ...(p.images.length > 1 ? [el('div', { class: 'pd-thumbs' }, ...p.images.map((src) => el('button', {
        type: 'button', class: 'pd-thumb', 'aria-label': 'Show photo',
        onclick: () => { $('pd-media').querySelector('img').src = url(src); },
      }, el('img', { src: url(src), alt: '', loading: 'lazy' }))))] : []),
    );
    const wa = $('pd-wa');
    wa.hidden = !SAINT.hasWhatsApp;
    wa.href = enquiry(p);
    $('pd-config').hidden = p.kind !== 'phone';
    $('pd-config').href = configLink(p);
    const related = data.products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 3);
    $('pd-related').replaceChildren(...(related.length ? [
      el('p', { class: 'pd-related-title', text: 'Related products' }),
      ...related.map((r) => el('button', { type: 'button', class: 'pd-rel', onclick: () => openProduct(r.id) },
        el('b', { text: `${r.brand} ${r.name}`.trim() }), el('span', { text: summary(r) }))),
    ] : []));
    if (push) history.replaceState(null, '', `?product=${encodeURIComponent(id)}#shop`);
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('.pd').scrollTop = 0;
  }
  const closeProduct = () => { dialog.close(); };
  $('pd-close').addEventListener('click', closeProduct);
  dialog.addEventListener('click', (e) => { if (e.target === dialog) closeProduct(); });
  dialog.addEventListener('close', () => history.replaceState(null, '', `${location.pathname}#shop`));

  let qTimer;
  $('shop-q').addEventListener('input', (e) => {
    clearTimeout(qTimer);
    qTimer = setTimeout(() => { state.q = e.target.value.trim().slice(0, 60); render(); }, 120);
  });
  $('shop-clear').addEventListener('click', () => { state.q = ''; state.f = {}; $('shop-q').value = ''; render(); });
  document.querySelectorAll('.shop-cat[data-cat]').forEach((a) => a.addEventListener('click', () => {
    const cats = a.dataset.cat.split('|').filter((c) => data.categories.includes(c));
    state.cat = cats.length ? cats.join('|') : 'All';
    state.f = {};
    render();
  }));

  fetch('/data/catalogue.json', { cache: 'no-cache' })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((json) => {
      data = { products: json.products || [], categories: json.categories || [] };
      render();
      const id = new URLSearchParams(location.search).get('product');
      if (id) openProduct(id, false);
    })
    .catch(() => {
      $('shop-count').textContent = 'The product list could not load. Please refresh, or ask us on WhatsApp.';
    });
})();
