// Smartphone configurator: brand → model → storage → colour → RAM → condition, then WhatsApp.
// Steps a model has no options for are skipped (e.g. no RAM step for iPhone).
(() => {
  const $ = (id) => document.getElementById(id);
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'style') n.style.cssText = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...kids.filter(Boolean));
    return n;
  };

  const LABEL = { brand: 'Brand', model: 'Model', storage: 'Storage', colour: 'Colour', ram: 'RAM', condition: 'Condition' };
  const state = { brand: '', model: '', storage: '', colour: '', ram: '', condition: '', open: 'brand' };
  let phones = [], brands = [], conditionNotes = {};

  const modelOf = () => phones.find((p) => p.id === state.model);

  function steps() {
    const m = modelOf();
    const list = ['brand', 'model'];
    if (m) {
      if (m.storage.length) list.push('storage');
      if (m.colours.length) list.push('colour');
      if (m.ram.length) list.push('ram');
      if (m.conditions.length) list.push('condition');
    }
    return list;
  }

  function options(step) {
    const m = modelOf();
    switch (step) {
      case 'brand':
        return brands.map((b) => {
          const n = phones.filter((p) => p.brand === b).length;
          return { value: b, sub: n ? `${n} model${n === 1 ? '' : 's'}` : 'No models listed yet', disabled: !n };
        });
      case 'model':
        return phones.filter((p) => p.brand === state.brand).map((p) => ({ value: p.id, label: p.model, sub: p.storage.join(' / ') }));
      case 'storage': return m.storage.map((v) => ({ value: v }));
      case 'colour': return m.colours.map((c) => ({ value: c.name, hex: c.hex }));
      case 'ram': return m.ram.map((v) => ({ value: v }));
      case 'condition': return m.conditions.map((v) => ({ value: v, sub: conditionNotes[v] || '' }));
      default: return [];
    }
  }

  // Picking a model resets its options; single-option steps fill themselves in.
  function choose(step, value) {
    state[step] = value;
    if (step === 'brand') Object.assign(state, { model: '', storage: '', colour: '', ram: '' });
    if (step === 'model') {
      const m = modelOf();
      Object.assign(state, {
        storage: m.storage.length === 1 ? m.storage[0] : '',
        colour: m.colours.length === 1 ? m.colours[0].name : '',
        ram: m.ram.length === 1 ? m.ram[0] : '',
        condition: m.conditions.includes(state.condition) ? state.condition : '',
      });
    }
    const list = steps();
    state.open = list.find((s) => !state[s]) || '';
    render();
  }

  function display(step) {
    if (step === 'model') return modelOf()?.model || '';
    return state[step];
  }

  function message() {
    const m = modelOf();
    const colour = m && !m.colours.length ? 'please let me know which colours are available' : state.colour;
    return SAINT.productMessage([['Brand', state.brand], ['Model', m?.model], ['Storage', state.storage], ['Colour', colour], ['RAM', state.ram], ['Condition', state.condition]]);
  }

  function render() {
    const list = steps();
    const box = $('cfg-steps');
    box.replaceChildren(...list.map((step, i) => {
      const open = state.open === step;
      const opts = open ? options(step) : [];
      return el('section', { class: `cfg-step${open ? ' is-open' : ''}${state[step] ? ' is-done' : ''}`, 'aria-label': LABEL[step] },
        el('button', { type: 'button', class: 'cfg-step-head', 'aria-expanded': String(open), onclick: () => { state.open = open ? '' : step; render(); } },
          el('span', { class: 'cfg-num', text: String(i + 1) }),
          el('span', { class: 'cfg-title', text: LABEL[step] }),
          el('span', { class: 'cfg-chosen', text: display(step) }),
        ),
        open && el('div', { class: 'cfg-opts', role: 'group', 'aria-label': `Choose ${LABEL[step].toLowerCase()}` },
          ...opts.map((o) => el('button', {
            type: 'button', class: 'cfg-opt', 'aria-pressed': String(state[step] === o.value), disabled: o.disabled,
            onclick: () => choose(step, o.value),
          },
          o.hex && el('span', { class: 'swatch', style: `background:${o.hex}` }),
          el('span', {}, el('b', { text: o.label || o.value }), o.sub && el('small', { text: o.sub })))),
        ),
        open && step === 'brand' && brands.some((b) => !phones.some((p) => p.brand === b)) &&
          el('p', { class: 'cfg-note', text: 'Looking for a model that isn\'t listed? Ask us on WhatsApp and we\'ll source it.' }),
      );
    }));

    const m = modelOf();
    $('cfg-rows').replaceChildren(...list.map((step) => el('div', { class: 'cfg-row' },
      el('dt', { text: LABEL[step] }),
      el('dd', { text: display(step) || '—' }),
      el('button', { type: 'button', class: 'link-btn', text: 'Edit', 'aria-label': `Edit ${LABEL[step].toLowerCase()}`, onclick: () => { state.open = step; render(); $('cfg-steps').scrollIntoView({ behavior: 'smooth', block: 'start' }); } }),
    )));
    const colour = m?.colours.find((c) => c.name === state.colour);
    const ph = $('cfg-phone');
    ph.classList.toggle('has-photo', Boolean(m?.image));
    ph.style.background = m?.image ? `center / contain no-repeat url("${encodeURI(m.image)}"), #0f1511` : colour ? colour.hex : '';
    const ready = Boolean(m) && list.every((s) => state[s]);
    $('cfg-wa').hidden = !ready || !SAINT.hasWhatsApp;
    $('cfg-wa').href = ready ? SAINT.wa(message()) : '#';
    $('cfg-hint').textContent = !m ? 'Choose a brand and model to start.' : ready ? 'Your selection goes into the WhatsApp message below.' : 'Complete the remaining steps to enquire.';
    $('cfg-msg').textContent = m ? message() : '';
    $('cfg-msg').hidden = !m;
    if (m) history.replaceState(null, '', `?model=${encodeURIComponent(m.id)}`);
  }

  // Footer contact links, same as the homepage.
  const contact = $('contact');
  if (contact && typeof CONTACT !== 'undefined') {
    const links = [
      CONTACT.email && el('a', { href: `mailto:${CONTACT.email}`, text: CONTACT.email }),
      SAINT.hasWhatsApp && el('a', { href: `tel:+${CONTACT.whatsapp.replace(/\D/g, '')}`, text: CONTACT.display }),
      SAINT.hasWhatsApp && el('a', { href: SAINT.wa('Hi SAINT Tech, '), target: '_blank', rel: 'noopener', text: 'WhatsApp' }),
    ].filter(Boolean);
    contact.replaceChildren(...links);
    contact.hidden = !links.length;
  }
  $('year').textContent = new Date().getFullYear();

  fetch('/data/catalogue.json', { cache: 'no-cache' })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((json) => {
      phones = json.phones || [];
      brands = json.phoneBrands?.length ? json.phoneBrands : [...new Set(phones.map((p) => p.brand))];
      conditionNotes = Object.fromEntries((json.conditions || []).map((c) => [c.name, c.note]));
      const pre = phones.find((p) => p.id === new URLSearchParams(location.search).get('model'));
      if (pre) { state.brand = pre.brand; choose('model', pre.id); } else render();
    })
    .catch(() => {
      $('cfg-steps').replaceChildren(el('p', { class: 'cfg-note', text: 'The phone list could not load. Please refresh, or ask us on WhatsApp.' }));
    });
})();
