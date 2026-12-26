# Studio upgrade: audit and design

Started 26 December 2026 from commit `243ce16` (version 1.1.0). This page says what the studio already did, what it did not, how each gap is being closed, and what is still open. A row is marked done only after its check has run.

## What exists and must keep working

| Part | Where | Keep |
|---|---|---|
| Parametric furniture: 41 makers, 342 products, real boards with grain and edging | `furniture.ts`, `kit.ts`, `families.ts`, `goods.ts`, `props.ts`, `cabinetry.ts` | Every product number and every saved size |
| Materials: 138, cut from photographs at true scale, own materials from a picture | `materials.ts`, `skin.ts`, `scans.ts`, `wood.ts` | Material names in saved projects |
| Live view with building exposures, ray traced picture with noise removal | `stage.ts`, `lens.ts`, `rays.ts`, `trace.ts` | Pictures of saved views |
| Room with walls, doors, windows, light | `room.ts`, `shell.ts`, `Plan.tsx`, `Wizard.tsx` | Rooms in saved projects |
| Fitting, clearances, kitchen and corner designers, checks with fixes | `fit.ts`, `fitting.ts`, `auto.ts`, `kitchen.ts`, `workshop.ts` | All rules |
| Cut list, sheet layouts, drilling, buying, costs, dated price list, quotations | `making.ts`, `nest.ts`, `costing.ts`, `pricelist.ts`, `pack.ts` | Every price the owner typed |
| Projects, versions, catalogue, backup in the browser; Mac and Windows programs | `store.ts`, `catalogue.ts`, `desktop/` | All storage keys |
| Two languages, keyboard, phone layout, undo and redo | everywhere | Yes |

## Gaps, and how each is closed

| Asked for | State at the start | Design | Result |
|---|---|---|---|
| Ten kinds of light | Eleven skies, but indoor sets looked alike because rooms had no light of their own | `moods.ts`: each kind sets the sky and lays out real ceiling lights in the room. Lights are part of the room, can be moved, aimed, dimmed and removed | Done. Twelve. `light`, `photo light` |
| Material properties | Species, colour, finish, cut | `Look.adj`: roughness, relief, metal, polish, clearness, pattern size, turn, variation. Read by both ways of drawing | Done. `light`, `photo surface` |
| Four qualities | Four, under other names | Fast preview, high quality, photorealistic, presentation render | Done. `photo render` |
| Start screen | Two cards and examples | Full start screen: projects with picture, size, date, search, sort, copy, rename, delete; gallery of rooms; guided steps | Done. `rooms start` |
| Rooms | One room, one wall height, four shapes | Per-wall settings, any outline, columns and recesses, ceilings, floor levels, more openings, several rooms in one project. Old projects open as a project with one room | Done. `shape`, `spaces`, `rooms spaces` |
| Drawing | Drag a ready shape | Draw wall by wall with typed length and angle, snaps, plan picture underneath | Done. `rooms draw`, `rooms import` |
| Corner corrector | None | `corners.ts` finds bad corners on boards, pieces and brought models; shows them; applies only after a yes; one step of undo | Done. `corners` in both kinds of test |
| Bathroom | A toilet, a tub, a screen and a cabinet | Own designer: layouts, fixtures made from numbers, tiles by wall, clearances, views, styles | Done. `bath` in both kinds of test |
| Library of 2,001 | 342 | More makers with real differences of build, one validated list, no renamed copies | Done. 2,513 offered, 2,180 by the strictest count |
| Final room cost and settings | Costs live in a workshop panel | A button on the main screen with a full report, and a settings screen that holds the price list, labour, waste, profit and exports | Done. `cost` in both kinds of test |

## Decisions

- **One model of a design.** Everything new extends `Room`, `Item` and `Look` with optional fields. A project saved by an older version opens unchanged, and a test proves it.
- **No invented numbers.** A missing price is named, never guessed. A size nobody confirmed says so.
- **Change only with a yes.** Corrections, layouts and fixes go through the existing try-out bar: keep, go back, compare.
- **Counting products.** Two products count as two only if their build differs: another maker, another arrangement of parts, or another type of thing. A colour or a size alone is a variant of the same product.

What each check showed, with the figures and what is still weak, is in `acceptance.md`.
