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
node --test tests/model.test.ts   # design studio measurements
```

## Where things live

| What | File |
| --- | --- |
| Phone, WhatsApp, email, socials | `src/lib/site.ts` |
| Products, categories, projects (both languages) | `src/content/catalog.ts` |
| Navigation and shared UI text | `src/lib/i18n.ts` |
| Colours and fonts | `src/app/globals.css`, `src/app/fonts.ts` |
| Design studio: sizes and limits / 3D drawing | `src/components/studio/model.ts` / `engine.ts` |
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

## Design rules
- Plaster, walnut and oak come from the hero photograph. Chalk blue (`--color-chalk`) is only for measurements, focus, selection and the saved list.
- Square corners, no pills, no numbered labels, no decorative italics. The one signature is the dovetail joint button (`.jb`).
- Motion explains the furniture (opening arch, boards assembling) and always has a reduced-motion version.
- Never invent reviews, awards, statistics, finished projects, sizes or prices.

## Releasing
Pushing to `main` deploys the live site. Work on a branch, share its Vercel preview, and merge only after the owner approves it.
