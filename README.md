# WOODO website

Bilingual (English / Arabic, RTL) brand site for WOODO, built with Next.js 16 (App Router), Tailwind CSS 4 and static generation. Hosted on Vercel.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000 (redirects to /en)
npm run build && npm start
```

Smoke test (Playwright, against a running server):

```bash
BASE_URL=http://localhost:3000 node tests/smoke.cjs
node --test tests/*.test.ts                      # sizes, cut lists, sheet layouts, joints, costs, light, kitchens, rooms, files
node tests/accept.cjs http://localhost:3000      # the twelve acceptance tests of the studio
node tests/kitchen.cjs http://localhost:3000     # and studio, pro, library, edit, make: used like a person would; add a part name to run one part
```

## Where things live

| What | File |
| --- | --- |
| Phone, WhatsApp, email, socials | `src/lib/site.ts` |
| Products, categories, projects (both languages) | `src/content/catalog.ts` |
| Navigation and shared UI text | `src/lib/i18n.ts` |
| Colours and fonts | `src/app/globals.css`, `src/app/fonts.ts` |
| Design studio: sizes and limits / 3D drawing | `src/components/studio/model.ts` / `engine.ts` |
| WOODO Studio, `/en/studio/pro` | `src/components/pro/` (see below) |
| Saved list (kept in the browser) | `src/lib/list.ts` |
| Page copy | `src/app/[lang]/**/page.tsx` |
| Images | `public/images/` |

### Add a product
Add an entry to `products` in `src/content/catalog.ts` and put its photo in `public/images/`. Set `price` (EGP) and `dimensions` when known; until then the site shows "Price on request". Pages, sitemap and SEO data update automatically.

## Placeholders to replace before launch
- All photography is AI-generated (Figma) and labelled as such in the footer.
- Products and projects are a sample collection; projects are marked "Concept project".
- Phone, WhatsApp and email in `src/lib/site.ts` are temporary.
- Founder story on the About page.
- Social links (empty until accounts exist).
- `NEXT_PUBLIC_SITE_URL` once the domain is bought.

## Inquiries
Custom-order, contact and consultation forms, the design studio and the saved list all open WhatsApp with a pre-written message (the forms also offer email). Nothing is stored on a server yet; a Supabase table for inquiries and reference-image uploads is the planned next step.

## WOODO Studio
`/en/studio/pro` and `/ar/studio/pro`: customers furnish a room or design one piece, then ask for a price on WhatsApp. Not linked from the website yet and hidden from search engines. Projects are saved in the browser that made them; a share link carries the whole design in its address. "Workshop tools" in the More menu shows cut lists, sheet layouts, the price list and costing. Prices stay in that browser and appear in no link or drawing; only "Save as Excel table" in the Price list writes them to a file.

**Owner version.** Workshop tools are on by default (`pro` in `store.ts`) because only the owner uses this version. Before customers get the studio, a separate version without costs has to be made.

| What | File (in `src/components/pro/`) |
| --- | --- |
| Which file does what, layer by layer | list in `docs/roadmap.md`, section 3 |
| A new product: one line | `more.ts` |
| Materials, styles | `materials.ts`, `styles.ts` |
| Appliances: openings and their data sheets | `appliances.ts` |
| Workshop rules and their starting values | `making.ts` |
| Screen and commands | `Workspace.tsx` |

After changing a model, material or style, redraw its pictures: `node scripts/studio-pictures.cjs [name]`. All lengths are millimetres. Weights, stiffness and shelf-sag warnings use typical published figures, not test results.

Research, sources and the comparison with other programs: `docs/benchmark.md`. What is built, what is missing, what needs an outside service, and the test report: `docs/roadmap.md`. Nothing the studio prints is confirmed for production.

### Desktop program
The same studio as a program for Mac and Windows: `desktop/`. It contains the owner version **with costs**, so do not hand it to customers.

- **Build all three zips:** `npm ci && npm ci --prefix desktop`, then `node desktop/build.cjs`. They land in `desktop/dist` (not in git). On Linux this also needs `zip`, `wine` with its 32-bit part, and [`rcodesign`](https://github.com/indygreg/apple-platform-rs) to seal the Mac program.
- **Test it:** `node tests/desktop.cjs`.
- **How it works:** `DESKTOP=1 next build` writes the studio as plain files, `main.cjs` shows them at the fixed address `woodo://studio`. Changing that address or `productName` would hide the projects already saved.
- **Where work is kept:** Windows `%APPDATA%\WOODO Studio`, Mac `~/Library/Application Support/WOODO Studio`. Installing a newer version keeps it.
- **No paid certificate:** both systems warn the first time it is opened. Removing the warning needs an Apple Developer membership and a Windows signing certificate. It does not update itself.

### Saved versions
- **Studio one**: commit `c654e1ccdc387ab2a80de3a55804da4f8e5c3658` on `studio-pro` (24 December 2026). To look at it again: `git checkout c654e1c`.

## Design rules
- Plaster, walnut and oak come from the hero photograph. Chalk blue (`--color-chalk`) is only for measurements, focus, selection and the saved list.
- Square corners, no pills, no numbered labels, no decorative italics. The one signature is the dovetail joint button (`.jb`).
- Motion explains the furniture (opening arch, boards assembling) and always has a reduced-motion version.
- Never invent reviews, awards, statistics, finished projects, sizes or prices.

## Releasing
Pushing to `main` deploys the live site. Work on a branch, share its Vercel preview, and merge only after the owner approves it.
