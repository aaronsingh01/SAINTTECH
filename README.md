# SAINT Tech website

Static site on Netlify. Concept A ("Showroom") of the 2026 enhancement brief: the existing site with a product shop, a smartphone configurator, WhatsApp enquiries and a product editor at `/admin/`.

## Going live (one-time setup)

1. **Push this folder to the GitHub repo** (replacing the old files). Keep the folder structure as it is.
2. **Link Netlify to the repo.** Netlify → the SAINT Tech site → Site configuration → Build & deploy → Link repository. The settings come from `netlify.toml` (build command `node scripts/build-catalogue.mjs`, publish directory `.`). From then on, every push and every save in the editor redeploys the site. Drag-and-drop deploys are no longer needed.
3. **Set the repo name** in `admin/config.yml` → `backend.repo` (e.g. `DevDarnell/sainttech`), and the branch if it isn't `main`.
4. **Enable editor sign-in.** Create a GitHub OAuth app (GitHub → Settings → Developer settings → OAuth Apps → New):
   - Homepage URL: `https://sainttech.co.za`
   - Authorization callback URL: `https://api.netlify.com/auth/done`

   Then add the Client ID and Secret in Netlify → Project configuration → Security → OAuth → Install provider → GitHub.
5. **Give Aaron access.** He needs a free GitHub account, added to the repo as a collaborator with write access. He then signs in at `https://sainttech.co.za/admin/`.
6. **Quote form emails.** These are unchanged: Netlify → Forms → Submission notifications → `aaron@sainttech.co.za`.

## Editing products (for SAINT Tech)

Open `/admin/` and sign in with GitHub.

- **Products:** laptops, audio, accessories and components. Each configuration is a separate product, e.g. Latitude 5420 Core i5 and Latitude 5420 Core i7.
- **Phone models:** models for the configurator. List the storage sizes, colours (with a swatch colour), RAM sizes and the conditions you offer. Leave RAM empty for iPhones; the configurator skips any step that has no options.
- **Brands, categories & conditions:** the lists the other screens choose from. Tick "Show in the phone configurator" on phone brands.
- **Show on website / Availability:** untick "Show on website" to hide a product. Products set to Discontinued are removed from the site.
- **Needs review / What still needs checking:** internal flags, never shown on the website. Use the "Needs review" filter to see what still needs checking.
- **Photos:** upload in the Photos field. Uploads are converted to WebP and resized automatically.

Saving commits to GitHub. Netlify rebuilds and the change is live within about a minute.

**Prices are not stored anywhere in this repo.** The site shows "price on request", and customers ask on WhatsApp. If the repo is public, its content files are public too, so keep internal notes free of prices, serial numbers and service tags.

## How it works

| Path | Purpose |
|---|---|
| `index.html` | Homepage. The original sections, plus the shop (`#shop`), a new nav and a mobile menu |
| `phones/index.html` | Smartphone configurator (`/phones/`, deep link `?model=<id>`) |
| `assets/css/site.css` | The original page styles, moved out of `index.html` unchanged |
| `assets/css/shop.css` | Shop, product details, configurator and mobile menu styles |
| `assets/js/contact.js` | WhatsApp number and email, used by every page (single place to edit) |
| `assets/js/site.js` | WhatsApp link and message builder, mobile menu |
| `assets/js/shop.js` | Catalogue: categories, search, filters, product details (`?product=<id>`), related products |
| `assets/js/phones.js` | Configurator steps and WhatsApp message |
| `assets/img/` | The original photos and logos, extracted from the old inline images |
| `assets/uploads/` | Product photos uploaded in the editor |
| `content/` | Editor data: `products/`, `phones/`, `settings/taxonomies.json` |
| `scripts/build-catalogue.mjs` | Builds `data/catalogue.json` from `content/` on deploy, with validation, length caps and image path checks; leaves out hidden and discontinued items |
| `admin/` | Sveltia CMS (a maintained, drop-in successor to Decap/Netlify CMS) |

Filters appear automatically once at least two different values exist. For example, Condition and Availability filters show up as soon as products have different conditions or stock statuses set in the editor.

## Brief: delivery notes

**Implemented:** product catalogue with categories, search, filters (brand, category, processor, RAM, storage, screen size, condition, availability), product details, related products, WhatsApp enquiry on every product with the full configuration, a smartphone configurator showing only the options each model has, a product editor (products, variants as separate entries, brands, categories, conditions, colours and storage, images, availability, show/hide), a mobile menu, image files instead of inline images (the homepage HTML went from 325 KB to about 22 KB), `robots.txt`, `sitemap.xml` and security headers.

**Unchanged:** every original section and its copy, the email quote form (Netlify Forms) and its "Send on WhatsApp" button, the Privacy and Terms pages, and the existing URLs and anchors.

**Data:** no database. Products live as JSON files in `content/`. Nothing from the old site was deleted.

**Hidden until verified** (in the editor, with notes):
- Dell Pro 16 Plus
- Dell 13 Pro Plus
- ASUS ZenBook 14 (display and other specs)
- MacBook Neo
- HP laptop
- AirPods Pro 3
- Kingston RAM

**Shown, but details to confirm:**
- Latitude 5300 screen size
- Latitude 5420 Core i7 processor generation
- DDR4/DDR5 RAM brand
- iPhone 18 Pro, 18 Pro Max and iPhone Duo colours. Until colours are added, the enquiry asks which colours are available.

**Not listed yet:** Samsung, Xiaomi and Huawei phone models. They appear in the configurator as "no models listed yet" until they're added in the editor. Tablets and Other Technology have no products yet.

**For every product:** stock status and condition are set to "On request" and blank. Nothing from the historical stock list is assumed to be available now.

