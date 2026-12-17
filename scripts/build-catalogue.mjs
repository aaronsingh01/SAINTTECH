// Builds data/catalogue.json from the CMS content files in /content.
// Runs on every Netlify deploy (see netlify.toml); no dependencies needed.
// Only products that are visible and not discontinued reach the public file.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const AVAILABILITY = ['On request', 'Available', 'Unavailable', 'Discontinued'];
const SLUG = /^[a-z0-9][a-z0-9-]{0,80}$/;

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const readDir = (dir) =>
  readdirSync(join(ROOT, dir))
    .filter((f) => f.endsWith('.json'))
    .map((f) => ({ id: basename(f, '.json'), ...readJson(join(ROOT, dir, f)) }));

// Plain text only, trimmed and length-capped. The site renders everything with textContent.
const text = (v, max = 160) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) : '');
const list = (v, max = 20) => (Array.isArray(v) ? v.map((x) => text(x, 60)).filter(Boolean).slice(0, max) : []);
// Photo paths from the editor. File names may contain spaces, brackets etc. (e.g. "Dell Laptop (2).webp"),
// so only the folder, the extension and a few unsafe characters are checked.
const rejected = [];
const image = (v) => {
  let s = typeof v === 'string' ? v : v && typeof v === 'object' ? Object.values(v).find((x) => typeof x === 'string') || '' : '';
  s = s.trim().replace(/^https?:\/\/[^/]+/i, ''); // full URL → site path
  if (s && !s.startsWith('/')) s = '/' + s;
  try { s = decodeURI(s); } catch { /* keep as is */ }
  const ok = s.length <= 300 && /^\/assets\/(uploads|img)\/[^\\<>"'`\u0000-\u001f]+\.(webp|jpe?g|png|avif|gif)$/i.test(s) && !s.includes('..');
  if (s && !ok) rejected.push(s);
  return ok ? s : '';
};
const hex = (v) => (/^#[0-9a-f]{6}$/i.test(text(v)) ? text(v) : '#8a918c');
const availability = (v) => (AVAILABILITY.includes(v) ? v : 'On request');
const isPublic = (item) => item.visible === true && availability(item.availability) !== 'Discontinued' && SLUG.test(item.id);

const tax = readJson(join(ROOT, 'content/settings/taxonomies.json'));
const names = (arr) => (Array.isArray(arr) ? arr.map((x) => text(x?.name, 60)).filter(Boolean) : []);
const brands = names(tax.brands);
const categories = names(tax.categories);
const conditions = (tax.conditions || []).map((c) => ({ name: text(c?.name, 40), note: text(c?.note, 60) })).filter((c) => c.name);
const phoneBrands = (tax.brands || []).filter((b) => b?.phones).map((b) => text(b.name, 60));

const products = readDir('content/products').filter(isPublic).map((p) => ({
  id: p.id,
  kind: 'product',
  name: text(p.name, 120),
  brand: text(p.brand, 60),
  category: categories.includes(p.category) ? p.category : 'Other Technology',
  processor: text(p.processor, 80),
  ram: text(p.ram, 40),
  storage: text(p.storage, 40),
  display: text(p.display, 80),
  os: text(p.operating_system, 60),
  notes: text(p.notes, 200),
  condition: text(p.condition, 40),
  availability: availability(p.availability),
  description: text(p.description, 1200),
  enquiryNote: text(p.enquiry_note, 200),
  images: (Array.isArray(p.images) ? p.images : []).map(image).filter(Boolean).slice(0, 6),
}));

const phones = readDir('content/phones').filter(isPublic).map((p) => ({
  id: p.id,
  brand: text(p.brand, 60),
  model: text(p.model, 120),
  storage: list(p.storage),
  colours: (Array.isArray(p.colours) ? p.colours : [])
    .map((c) => ({ name: text(c?.name, 40), hex: hex(c?.hex) }))
    .filter((c) => c.name)
    .slice(0, 20),
  ram: list(p.ram),
  conditions: list(p.conditions).filter((c) => conditions.some((k) => k.name === c)),
  availability: availability(p.availability),
  description: text(p.description, 1200),
  image: image(p.image),
}));

// Phones also appear in the catalogue grid, linking through to the configurator.
for (const ph of phones) {
  products.push({
    id: ph.id, kind: 'phone', name: ph.model, brand: ph.brand, category: 'Smartphones',
    processor: '', ram: ph.ram.join(' / '), storage: ph.storage.join(' / '), display: '', os: '',
    notes: ph.colours.length ? ph.colours.map((c) => c.name).join(', ') : '', condition: '',
    availability: ph.availability, description: ph.description, enquiryNote: '', images: ph.image ? [ph.image] : [],
  });
}

const order = (a, b) => categories.indexOf(a.category) - categories.indexOf(b.category) || `${a.brand} ${a.name}`.localeCompare(`${b.brand} ${b.name}`);
products.sort(order);

mkdirSync(join(ROOT, 'data'), { recursive: true });
writeFileSync(
  join(ROOT, 'data/catalogue.json'),
  JSON.stringify({ brands, phoneBrands, categories, conditions, products, phones }, null, 1),
);
console.log(`catalogue.json: ${products.length} products, ${phones.length} phone models`);
for (const r of rejected) console.warn(`Skipped photo (unsupported path or file type): ${r}`);
