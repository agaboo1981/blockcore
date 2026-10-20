# BlockCore

An openly speculative specification and interface study for a chain with sixteen
execution lanes per shard, a scheduler that catches the one state collision in each
batch, and a replay that preserves the serial state root.

**Live at [blockcore.vercel.app](https://blockcore.vercel.app)**

> **There is no network here.** No validator runs, no endpoint is hosted, no token was
> issued and no account exists. Every figure on the site is a design figure, computed in
> the browser from the constants the specification fixes. The pages say so themselves.

---

## Screens

| Route | File | What it covers |
| --- | --- | --- |
| `/` | `index.html` | The scheduler, the throughput model, the collision in three calls, the shard map |
| `/docs.html` | `docs.html` | Execution reference: batch, lanes, collision, replay, finality, constants |
| `/developers.html` | `developers.html` | The described API surface and a local node scaffold |
| `/explorer.html` | `explorer.html` | A demo ledger: blocks, one transaction in full, shard occupancy |
| `/governance.html` | `governance.html` | Proposals, quorum and a 48 hour timelock |
| `/status.html` | `status.html` | The health report the specification calls for |
| `/terms.html` | `terms.html` | What the study is, and what it is not |
| `/privacy.html` | `privacy.html` | What the site loads, what it does not collect, and the photo credits |
| `/404.html` | `404.html` | The route table, and a path no shard owns |

## Quick start

Requires Node 20.19 or newer (Node 22.12+ recommended) and npm.

```bash
git clone https://github.com/agaboo1981/blockcore.git
cd blockcore
npm install
npm run dev
```

| Script | Does |
| --- | --- |
| `npm run dev` | Vite dev server with hot reload |
| `npm run build` | Refreshes partials and SEO files, then builds to `dist/` |
| `npm run preview` | Serves the built output |
| `npm run partials` | Re-injects `partials/header.html` and `partials/footer.html` into every page |
| `npm run seo` | Regenerates `robots.txt` and `sitemap.xml` |

`prebuild` runs `partials` and `seo` for you, so `npm run build` is always enough.

## Project structure

```
├── *.html                    nine screens, each assembled from the shared shell
├── css/
│   ├── tokens.css            colour, type scale, spacing. One ground, one ink, one accent
│   ├── base.css              reset, shell, motion helpers, photographs, code
│   ├── site.css              the landing page only
│   └── pages.css             the shared sub-page system
├── js/
│   ├── shell.js              reveals, drawer, copy buttons, active nav, docs rail
│   └── scheduler.js          lane board, throughput model, shard map (landing only)
├── partials/                 header and footer, injected at build time
├── scripts/
│   ├── build-partials.cjs    replaces the blocks between @partial markers
│   └── generate-seo-files.cjs  robots.txt and sitemap.xml
├── assets/
│   ├── fonts/                General Sans, self-hosted, subset to 400/500/700
│   └── photos/               eight photographs plus credits.json
└── vite.config.js            one input per screen
```

## How it fits together

**One shell, nine screens.** The header and footer live in `partials/` and are injected
between `<!-- @partial:header -->` markers by a zero-dependency script that runs on
`prebuild`. Editing the partial and rebuilding updates every page, so the pages cannot
drift apart.

**One stylesheet order.** `tokens.css` → `base.css` → `site.css` or `pages.css` on every
page. There are no component frameworks, no utility classes and no CSS-in-JS. Colour is
five tokens, type is five `clamp()` steps, and nothing on any screen uses a value that
is not in `tokens.css`.

**The figures are computed, not printed.** `js/scheduler.js` holds the model the landing
page reads from: a batch of 2,000 transactions, 16 lanes per shard, 8 shards, 400 ms of
ordering consensus. Move the load slider and the throughput, the collision count and the
finality figure are recalculated and the arithmetic is printed on the page.

**No third party is loaded.** Fonts are self-hosted, icons are inline SVG, there is no
analytics package, no tag manager and no CDN. Every request a visitor makes goes to the
host that served the HTML.

**Copy is plain.** No claim on the site is a claim about a running system. Where the old
build asserted an audit, a token or a live RPC endpoint, the page now names the absence.

## Configuration

| Variable | Used by | Default |
| --- | --- | --- |
| `SITE_URL` | `npm run seo` | `https://blockcore.vercel.app` |
| `SITEMAP_LASTMOD` | `npm run seo` | today, `YYYY-MM-DD` |

```powershell
$env:SITE_URL = "https://example.com"
npm run build
```

## Credits

Eight photographs from Wikimedia Commons, converted to greyscale and resized, each
credited in its caption and listed in full on `privacy.html`. Author, licence and source
URL for every one are recorded in [`assets/photos/credits.json`](assets/photos/credits.json).

Type is [General Sans](https://www.fontshare.com/fonts/general-sans) by Indian Type
Foundry, self-hosted.

## Licence

The code (HTML, CSS, JavaScript and the Node scripts) is MIT. See [LICENSE](LICENSE).
The written specification, the editorial copy and the interface design are published to
be read, and all rights are reserved. The photographs keep their own licences.
