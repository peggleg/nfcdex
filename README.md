# NFCdex

**Tap a tag. Meet a dinosaur.** A kid-friendly field guide for NFC-tagged chibi models, living at [nfcdex.com](https://nfcdex.com).

Each NFCdex model has an NFC tag in its base that opens its dinosaur's page, for example `https://nfcdex.com/dinos/t-rex/`. Every page has quick facts, stories, a real-world picture and a timeline. Dinosaurs are **Collection 01**; new collections get their own section without changing the URL scheme.

## What's here

- 35 pages under `/dinos/<slug>/` (35 prehistoric animals). The classic and feathered Velociraptor models are two products that share one page: both tags point to `/dinos/velociraptor/`.
- A searchable, filterable collection page at `/dinos/` (diet + time period filters, "Surprise me!").
- A home page explaining how the NFC tap works, a 404 page and a full picture-credits page at `/credits/`.
- Static JSON for future mobile apps: `/api/dinos.json` and `/api/dinos/<slug>.json` (CORS-enabled).
- PWA basics: web manifest, icons and theme colour.

## Tech

- [Astro](https://astro.build) 7 (static output, zero client framework; one tiny inline script for the filters).
- Plain CSS design system (`src/styles/global.css`).
- Self-hosted fonts via Fontsource (Fredoka + Nunito).
- Local images optimised by Astro to responsive WebP; reference pictures in `src/assets/refs/`.

## Develop

Requires **Node 22.23.4 or newer** (Astro 7 requires it). `.node-version` pins `22` for Cloudflare Pages.

```sh
npm install
npm run dev       # local dev server
npm run build     # static build in dist/
npm run preview   # preview the production build
npm run check     # validate content, credits, images and sources
npm test          # data tests (node:test)
```

## Project map

```
src/
  assets/
    models/<slug>.png      # chibi model renders (transparent 800×800)
    refs/<slug>.webp       # openly licensed Wikimedia Commons pictures
  components/              # Header, Footer, Logo, DinoCard
  data/
    dinos.json             # every entry: name, facts, intro, wow facts, sources...
    sections.json          # collection registry ("dinos" today)
    references.json        # picture credits: title, author, licence, source URL
    eras.json              # timeline eras (Devonian → Paleocene)
    colors.json            # tint palette derived from each model render
    model-map.json         # source manifest copy (number ↔ slug ↔ render file)
  layouts/BaseLayout.astro # head/meta/OG tags, header, footer
  lib/content.ts           # typed data access + helpers + API shape
  lib/images.ts            # asset lookup by slug
  pages/
    index.astro            # home
    [section]/index.astro  # /dinos/ collection + filters
    [section]/[slug].astro # /dinos/t-rex/ detail page
    credits.astro          # /credits/
    404.astro              # fun 404 page
    api/                   # /api/dinos.json + /api/dinos/<slug>.json
    sitemap.xml.ts         # /sitemap.xml
  styles/global.css
public/                    # favicon, app icons, og-image, _headers, _redirects, robots.txt
scripts/validate-data.mjs  # `npm run check`
tests/data.test.mjs        # `npm test`
```

## Adding a new model

1. Pick a permanent, lowercase, kebab-case **slug** (it goes on the NFC tag, so never change it afterwards; use Cloudflare redirects if a page ever moves).
2. Add `src/assets/models/<slug>.png` (square transparent render preferred) and an openly licensed `src/assets/refs/<slug>.webp`.
3. Add the entry to `src/data/dinos.json` (copy an existing one; every field is required by `npm run check`).
4. Add the picture credit to `src/data/references.json` and a colour entry to `src/data/colors.json`.
5. Add a line to `src/data/model-map.json` if you keep that manifest in sync.
6. Run `npm run check && npm test && npm run build`.

The page, collection card, credits entry, sitemap URL and JSON endpoints are all generated automatically.

If a second model is the same animal (like the classic and feathered Velociraptor), do not add a second entry. Keep one entry and add an optional `extraModel` object with the second render's file key, label and alt text. The detail page shows both renders and both models link to the same URL.

## Adding a new collection (not dinosaurs)

The site is section-driven. A new collection (e.g. animals, robots, vehicles) is mostly data:

1. Add an entry to `src/data/sections.json` (slug, title, collection label, headline, blurb, emoji).
2. Add entries with `"section": "<new-slug>"` to `src/data/dinos.json` (or split data per section later if it gets big) and add their images/credits as above.
3. The routes `/new-section/` and `/new-section/<slug>/`, the home page section and the API `/api/new-section.json` are generated from the same data. Currently the home page only lists featured dinos; add a card/CTA for the new section in `src/pages/index.astro`.
4. `Footer`, `Header` and the API field names (`dinos.json`, `wowFacts`) are deliberately simple for now; rename in `src/lib/content.ts` + endpoints if a more generic shape is needed.

## Pictures & credits

- **Chibi model renders:** © NFCdex (our own renders).
- **Real-world pictures:** openly licensed artworks from Wikimedia Commons (only public domain / CC0 / CC BY / CC BY-SA, never NC or ND). Each file's title, author, licence, licence URL and source page live in `src/data/references.json`. Credits are shown on every dino page and collected at `/credits/`.
- Facts cite their sources on each page (Natural History Museum Dino Directory, Smithsonian Ocean, Wikipedia).

## Deploy to Cloudflare Pages

The repo is designed for a Git-connected [Cloudflare Pages](https://pages.cloudflare.com) project:

| Setting | Value |
| --- | --- |
| Framework preset | Astro (or None) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Production branch | `main` |
| Node version | `22` (also pinned in `.node-version`; Astro 7 needs ≥ 22.23.4) |

Then:

1. In the Pages project, go to **Custom domains** and add `nfcdex.com` (and `www.nfcdex.com` if you want the www address to exist). Cloudflare creates the DNS records automatically because the domain is a zone on the same account.
2. Redirect `www` to the apex with a zone-level Redirect Rule (**Rules > Redirect Rules > Create rule**): hostname equals `www.nfcdex.com` → 301 to `https://nfcdex.com`, keeping path and query. Pages `_redirects` cannot do domain-level redirects, which is why this lives in the zone.
3. Enable **Always Use HTTPS** (and optionally HSTS / DNSSEC in the Cloudflare dashboard).
4. That's it. `public/_headers` sets basic security headers, immutable caching for `/_astro/*`, a 30-day browser cache for `/images/*`, and CORS plus a one-hour browser cache with `stale-while-revalidate` for `/api/*`. HTML keeps the platform default (`max-age=0, must-revalidate`) so deploys show up immediately. To make the static JSON endpoints serve as CDN cache hits at the zone edge, add a Cloudflare Cache Rule for `/api/*`: Eligible for cache, Edge TTL override 1 hour, Browser TTL respect origin, and ignore query string in the cache key. No Worker or Pages Function runs for any of these requests, so they do not use Workers request quota.

Tag URLs to write: `https://nfcdex.com/dinos/<slug>/` (with trailing slash). Write tags only once the production URL is live.

## Notes for a future mobile app

- Data: `GET https://nfcdex.com/api/dinos.json` (index) and `GET https://nfcdex.com/api/dinos/<slug>.json` (detail, including both image URLs and the reference picture credit). CORS is open.
- Images: `https://nfcdex.com/images/models/<slug>.webp` and `https://nfcdex.com/images/references/<slug>.webp`.
- Deep links: canonical URLs are `https://nfcdex.com/dinos/<slug>/`, ready for Universal Links / App Links.
- Visual tokens live in `src/styles/global.css` (`:root` variables) and per-entry tints in `src/data/colors.json`.
