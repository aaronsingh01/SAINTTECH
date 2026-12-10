// Shared by every page: WhatsApp links built from CONTACT (contact.js) and the mobile menu.
const SAINT = (() => {
  const number = (typeof CONTACT !== 'undefined' ? CONTACT.whatsapp : '').replace(/\D/g, '');
  const wa = (text) => (number ? `https://wa.me/${number}${text ? '?text=' + encodeURIComponent(text) : ''}` : '');

  // Brief format: greeting, one "Label: value" line per filled-in field, then the closing request.
  const productMessage = (fields, extra) =>
    [
      'Hi SAINT TECH, I am interested in the following product:',
      ...fields.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`),
      ...(extra ? [extra] : []),
      'Please provide pricing and availability.',
    ].join('\n');

  if (number) {
    for (const a of document.querySelectorAll('[data-wa]')) {
      a.href = wa('Hi SAINT TECH, I would like to enquire about a product.');
      a.target = '_blank';
      a.rel = 'noopener';
    }
  }

  const nav = document.querySelector('.nav');
  const toggle = nav && nav.querySelector('.nav-toggle');
  if (toggle) {
    const set = (open) => {
      nav.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    toggle.addEventListener('click', () => set(!nav.classList.contains('open')));
    nav.querySelectorAll('ul a').forEach((a) => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', (e) => e.key === 'Escape' && set(false));
  }

  return { wa, productMessage, hasWhatsApp: Boolean(number) };
})();
