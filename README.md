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
node --test tests/model.test.ts tests/pro.test.ts   # measurements, cut lists, sheet layouts, costs
node --test tests/fitting.test.ts tests/prices.test.ts tests/rooms.test.ts   # kitchens, corners, appliances, price list, rooms
node tests/kitchen.cjs http://localhost:3000        # kitchens, corners, wardrobes and prices, used like a person would
node tests/pro.cjs http://localhost:3000            # studio workshop tools, used like a person would (add edit, make, money or reach to run one part)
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
| Library pieces and how each one is built | `furniture.ts`, `kit.ts`, `props.ts`, `shapes.ts` |
| Materials, styles | `materials.ts`, `wood.ts`, `styles.ts` |
| Rooms, openings, walls | `room.ts`, `shell.ts`, `Plan.tsx`, `Openings.tsx`, `Wizard.tsx` |
| Fitting, clearances, advice | `fit.ts`, `rules.ts` (kitchen rules) |
| Cabinets, worktops, joints | `cabinetry.ts`, `tops.ts`, `joinery.ts` |
| Appliances: openings and their data sheets | `appliances.ts` |
| What fits into what, corner units | `fitting.ts` |
| Kitchen planner, wardrobes and dressing rooms | `kitchen.ts`, `robes.ts` |
| Their screens | `Smart.tsx` |
| Price list | `pricelist.ts`, `PriceList.tsx` |
| Automatic designs | `auto.ts`, `Ideas.tsx` |
| Camera choices | `views.ts` |
| 3D view and progressive rendering | `stage.ts`, `View.tsx` |
| Projects, undo, saving, share link | `project.ts`, `store.ts`, `share.ts` |
| Price request, printed summary | `Quote.tsx` |
| Cut list, sheets, costs, drawings | `workshop.ts`, `Dock.tsx` |
| Screen and commands | `Workspace.tsx` |

After changing a model, material or style, redraw its pictures: `node scripts/studio-pictures.cjs [name]`. All lengths are millimetres. Weights, stiffness and shelf-sag warnings use typical published figures, not test results.

Research and sources: `docs/benchmark.md`. Nothing the studio prints is confirmed for production.

Not built: diagonal corner units and corners that are not 90°, labels, leftover stock, hinges by door weight, AI assistant, accounts and cloud saving, augmented reality, real prices and stock, payments, server rendering, DXF and STEP files.

### Saved versions
- **Studio one**: commit `c654e1ccdc387ab2a80de3a55804da4f8e5c3658` on `studio-pro` (24 December 2026). To look at it again: `git checkout c654e1c`.

## Design rules
- Plaster, walnut and oak come from the hero photograph. Chalk blue (`--color-chalk`) is only for measurements, focus, selection and the saved list.
- Square corners, no pills, no numbered labels, no decorative italics. The one signature is the dovetail joint button (`.jb`).
- Motion explains the furniture (opening arch, boards assembling) and always has a reduced-motion version.
- Never invent reviews, awards, statistics, finished projects, sizes or prices.

## Releasing
Pushing to `main` deploys the live site. Work on a branch, share its Vercel preview, and merge only after the owner approves it.
