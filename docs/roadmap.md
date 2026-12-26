# Studio: what is built, what is not, what it needs

State on 26 December 2026, branch `studio-pro`, page `/en/studio/pro` and `/ar/studio/pro`. Research and sources are in [benchmark.md](benchmark.md).

- **Done**: in the studio and tested. **Part**: works, with the limit written beside it. **Missing**: not built. **Outside**: needs a service, licence or data that WOODO does not have yet.
- Nothing the studio prints is ready for production until the workshop has confirmed its rules. The papers say so themselves.
- Prices start empty. No market price, stock or delivery time is made up.

## 1. The studio before and now

1 excellent, keep. 2 works, needs improvement. 3 looks weak. 4 technically incomplete. 5 missing. 6 broken.

| Feature | At the start (Studio one) | Now |
| --- | --- | --- |
| Saving, undo, share link | 1 | 1, with versions, compare, stages and recovery |
| English, Arabic, right to left | 1 | 1 |
| Furniture built from real boards | 1 | 1, now also inset, face-frame, partial overlay, angled and rounded units |
| Room plan and walls | 2 | 1 |
| Placing and snapping | 2 | 1, with fit to wall, ceiling, cabinet and corner |
| Kitchens | 4: loose pieces | 1: whole layouts, worktops with cut-outs, appliances that build their own cabinet |
| Wardrobe insides | 4 | 1: 21 insides, each bay its own |
| Appliances and electrical parts | 3 and 5 | 2: detailed but generic models. Exact brands need licensed models |
| Light in furniture | 5 | 1: lights the picture and reaches the cost |
| Pictures | 3 | 2: bounced light and soft shadows in the browser, and ray traced pictures (Presentation Render) worked out on the visitor's own graphics card. See `graphics.md` |
| Library | 3: too small | 1: over 2,001 different products, counted by their build and not by colour or size ([library-manifest.json](library-manifest.json)), own products, bulk import |
| Cut list and sheets | 2 | 1: labels, leftovers, seven aims, layouts by hand |
| Joints and drilling | 5 | 1 for board furniture. Mortise, dovetail and rabbet joints missing |
| Cost and price | 2 | 1: every line explained. Waits for real prices |
| Typed commands | 5 | 2: fixed rules, not a language model |
| Presentation and film | 4 | 1 |
| Speed | 6: stopped answering in full rooms | 2: usable without a graphics card, smooth with one is expected but not measured here |
| Accounts, online saving, permissions | 5 | 5: decided to leave for the customer version |

## 2. Requirement checklist

### Library

| Requirement | State | Notes |
| --- | --- | --- |
| Large library of different pieces | Done | The numbers by category, and how each product differs from the others, are in the manifest. It is made by `scripts/library.mjs`, which builds every product and refuses copies |
| Kitchen units: base, wall, tall, corner, angled, sink, hob, oven tower, larder, island, peninsula, bar, open, rounded ends, glass, lift-up, wine, bins, inner drawers, inserts, fillers, panels, plinths, worktops | Done | |
| Wardrobes: hinged, sliding, walk-in, open, glass, metal frame, corner, L and U shaped, to the ceiling, children, island, shoes, built in | Done | |
| Folding wardrobe doors | Part | The folding hinge is in the library. A wardrobe that opens that way is not built |
| Wardrobe insides: rails, lift rail, shelves, drawers, jewellery trays, shoes, trousers, ties and belts, laundry, baskets, bags, safe, dressing counter, pull-out mirror, ironing board | Done | Turning shoe rack and a folding table are missing |
| Living, bedroom, dining, office, hall, bathroom, children, shop, reception | Done | |
| Doors, windows, columns, beams, skirting, cornices, partitions, glass partition, straight stairs, fireplace | Done | Also spiral stairs, wall niches, arches, sliding, pocket and folding doors |
| Large and small appliances | Part | Typical sizes, no brand. Openings from maker sheets where we found one, and marked "no maker has confirmed it" where not |
| Sockets, switches, chargers, cable parts, drivers, boards, sensors, water, drain and gas points | Done | |
| Hardware: hinges, runners, lifts, handles, corner fittings, feet, hangers, joints, locks | Part | Counted, drilled and priced for each piece. Drawn in a plain form, not as separate library pieces |
| Maker product families (Blum, Hettich, Häfele, Grass, Salice, Titus, GTV) | Outside | Needs their data or permission. Maker, brand and article number can be typed into the price list |
| Product numbers, maker, proof of sizes, search in two languages, filters, favourites, lately used, lists, hiding | Done | Also by price, once prices are filled in, by style, material and size |
| Own products, copies, bulk list in and out, own GLB models | Done | Kept in this browser. GLB up to 40 MB |
| Draft, checked and published products, documents, stock online | Outside | Needs a database and sign-in |

### Materials

| Requirement | State | Notes |
| --- | --- | --- |
| 147 materials: 40 solid woods, 38 boards, metals, glass, stone, fabrics, leather | Done | Wood, stone and cloth cut from photographs at true scale, grain along the board, end grain, four cuts |
| HDF, OSB, fire-retardant, moisture-resistant, marine, veneered and laminate boards | Done | Weights and stiffness are typical book values |
| 11 finishes, any paint colour, own material from a photo | Done | |
| Put on one part, a piece, all alike, the choice, the whole project; copy and paste a look; compare; exchange everywhere | Done | One look for a whole board. Two faces of the same board cannot differ |
| Drag a material onto a piece | Done | Onto one kind of part, a wall, a door or the floor |
| Real supplier boards and codes | Outside | Photos and codes from the supplier |

### Light

| Requirement | State | Notes |
| --- | --- | --- |
| Strips, channels, covers, spots, tracks, panels, drivers, dimmers, sensors | Done | 10 strips, five whites or any colour, brightness, own circuits |
| One press: under shelves, inside, up the sides, on the rail, over drawers, under and above cabinets, plinth, behind panels | Done | |
| Light falls on what is near; door switch follows the doors | Done | Eight lines light the picture at once, nearest first |
| Metres, channels, ends, drivers from the load, cost | Done | Typical figures. The driver keeps a reserve you can set |
| Cable routes drawn along the wall | Missing | Drivers, junction boxes and cable channels can be placed |
| Checked by an electrician | Outside | The studio says so |

### Pictures and camera

| Requirement | State | Notes |
| --- | --- | --- |
| Real materials, soft and contact shadows, bounced light, reflections, light haze, exposure, white balance, lens opening | Done | |
| 11 skies, sun from the window side, evening, photo studio backgrounds | Done | |
| Qualities: Fast Preview, Balanced, High Quality, Photorealistic, Automatic; Presentation Render for saved pictures | Done | Photo mode and Presentation Render use the finest |
| Ray tracing | Done for a view that stands still and for saved pictures | Moving pictures are drawn the ordinary way. Noise is removed by a filter of our own, not by AI |
| Orbit, walk, plan, sides, true isometric, flat view, cube, saved views, lens, section cut, take apart, only this piece, six ways of drawing | Done | |
| Composition guides and safe margin | Done | |
| Pictures up to 4K, no background, catalogue angles, film round a piece and through a room | Done | Film works in Chrome, Edge and Safari |
| View from a headset, augmented reality | Missing | |

### Editing and fitting

| Requirement | State | Notes |
| --- | --- | --- |
| Move, turn, resize, type sizes with sums, groups, mirror, align, spread, lock, hide, copy, replace | Done | Millimetres, centimetres, metres and inches |
| Every board can be chosen and changed; formulas between sizes; sawing; break apart | Done | |
| Snap to walls, floor, ceiling, neighbours, worktops, cabinet openings | Done | |
| Corner units chosen by fit; neighbours move along; worktops follow | Done | Square corners only. Others are refused with the reason |
| Appliance onto a cabinet: fits, needs a change, or refused with the reason | Done | |
| Kitchen planner: straight, two walls, L, U, peninsula, island | Done | G shape is missing |
| Checks with a fix to press: overlaps, doors, drawers, windows, paths, reach, shelf sag, hood distance | Done | |
| Rooms: 80 kinds, any outline drawn wall by wall, own height, thickness and finish for each wall, columns, recesses, floor levels, sloped, pitched and lowered ceilings, several rooms in one project | Done | A curved wall has to be drawn as short straight ones. A plan can be traced from a picture; PDF plans and a 3D view of all rooms at once are missing |
| Automatic rooms, 18 styles, three alternatives, trial before keeping | Done | |
| Typed commands, English and Arabic | Part | Fixed rules, 16 kinds of steps. It says when it does not understand. The place to join an AI service is in `assist.ts` |
| Shortcuts, command search, how-to answers, simple, designer and workshop modes | Done | |

### Workshop

| Requirement | State | Notes |
| --- | --- | --- |
| Cut list with names, numbers, cut and finished sizes, grain, banding | Done | Bought goods never enter it |
| Sheets: saw cut, trim, grain, leftovers, seven aims, longer search, moving by hand, cuts in order | Done | Straight saw cuts. Free-shape nesting is missing |
| Joints: dowel, cam, confirmat, screw, pocket hole, biscuit, groove | Done | Mortise, dovetail, rabbet and Domino are missing |
| Holes, hinge cups, runner holes, grooves | Done | From editable rules. The fitting maker's drawing decides |
| Drawings with three views, parts, assembly steps, labels with code, quality checks | Done | |
| Overlay, inset, face frame, partial overlay; cut and rounded boards | Done | Curved doors are missing |
| Buying list with stock, packs, smallest order, alternatives, one order for each supplier | Done | |
| Release only after rules and prices are complete; a later change is noticed | Done | |
| Machine code | Outside | Needs the machine names and a test cut. DXF, SVG and drilling lists are there |

### Cost and price

| Requirement | State | Notes |
| --- | --- | --- |
| Price list with date, supplier, brand, code, pack, earlier prices; table in and out | Done | Empty until filled |
| Material, hardware, light, finishing, hours, machines, packing, delivery, fitting, overheads, rework | Done | Machine and hour are never paid twice; tested |
| Whole sheets, shared sheets or only what is used | Done | |
| Margin, markup, discount, fees, VAT, lowest price, six kinds of customer, second currency | Done | You type the exchange rate |
| Cost by piece and by kind, cause of each change, savings to try, version compare | Done | |
| Quotation without costs | Done | |
| Costs hidden from customers | Outside | This version is for the owner only. The customer version comes later and must keep costs off the page altogether |

### Projects and presentation

| Requirement | State | Notes |
| --- | --- | --- |
| Many projects, autosave, versions, compare, stages, customer details, notes, export and import | Done | Kept in this browser |
| Workshop note for one piece or board, printed on its drawing | Done | Never travels in a link |
| Presentation, tour, evening, options side by side, material board, specification sheets, PDF by printing | Done | |
| Share link | Done | Whoever has it can open a copy. No costs, notes or customer details inside |
| Comments, approval by name, roles, permissions | Outside | Needs accounts |

## 3. How it is built

One list of items is the only truth. The picture, the cut list, the light, the checks and the cost are all worked out from it, and none of them keeps its own copy.

| Layer | Files in `src/components/pro/` |
| --- | --- |
| Project, undo, saving, links | `project.ts`, `spaces.ts`, `store.ts`, `saving.ts`, `versions.ts`, `share.ts`, `pack.ts` |
| Models from settings | `kit.ts`, `furniture.ts`, `families.ts`, `cabinetry.ts`, `bays.ts`, `joinery.ts`, `goods.ts`, `props.ts`, `more.ts`, `moulds.ts`, `solid.ts`, `made.ts`, and `library/`: products written as short texts, one file for each family |
| Catalogue and own models | `catalogue.ts`, `taxonomy.ts`, `facts.ts`, `models.ts`, `mend.ts`, `library/tally.ts` (written by `scripts/library.mjs`) |
| Materials, shapes and drawing | `materials.ts`, `scans.ts`, `skin.ts`, `wood.ts`, `patterns.ts`, `shapes.ts`, `stage.ts`, `views.ts`, `camera.ts`, `rays.ts`, `trace.ts`, `lens.ts`, `tone.ts`, `modes.ts`, `section.ts`, `film.ts` |
| Light | `moods.ts`, `lights.ts`, `glow.ts`, `cast.ts` |
| Rooms and fitting | `room.ts`, `rooms.ts`, `ceiling.ts`, `roomcheck.ts`, `planfile.ts`, `homes.ts`, `shell.ts`, `fit.ts`, `fitting.ts`, `rules.ts`, `kitchen.ts`, `robes.ts`, `tops.ts`, `appliances.ts` |
| Bathroom | `bath.ts`, `bathroom.ts`, `bathkit.ts`, `sanitary.ts`, `vanity.ts`, `bathlook.ts`, `bathlight.ts`, `bathcheck.ts` |
| Corner corrector | `corners.ts` |
| Automatic design and commands | `auto.ts`, `planner.ts`, `layouts.ts`, `styles.ts`, `demos.ts`, `assist.ts`, `arrange.ts` |
| Workshop | `making.ts`, `workshop.ts`, `nest.ts`, `files.ts`, `release.ts` |
| Money | `pricelist.ts`, `costing.ts`, `roomcost.ts`, `pricing.ts`, `money.ts`, `buying.ts` |
| Screens | the `.tsx` files, joined in `Workspace.tsx` |

- A new product is one line in `more.ts`; the bought or imported ones need no code at all.
- Saved files are checked when they are read. Old projects open at the same size, and damaged parts are dropped, not trusted.
- A change rebuilds only the piece it concerns. Shapes and materials are shared between pieces, and what the camera does not see is not drawn.
- Not used, because nothing measured asked for it yet: web workers, instancing. Wood, stone and cloth are photographs: they are loaded when a design uses them, and the 4K ones only for a Presentation Render of a design with few materials.

## 4. Quality report

The run of the present version, with what was asked for and what showed it, is in `acceptance.md`. The rows below were measured on 25 December 2026, on an earlier version, and have not been repeated. The picture has become 16 to 33% heavier to draw since then, because of the better light and materials.

| Test | Result |
| --- | --- |
| Printed papers measured in the real PDF, English and Arabic | A 53.3 mm line prints as 53.3 to 53.4 mm. No page is shrunk |
| DXF files read by a separate program (ezdxf) | 0 errors |
| Label codes read back from pictures | 20 of 21 |
| Cost of 51 boards, 1,200 boards | 34 ms, 269 ms the first time |
| Bedroom example, one picture while moving, without a graphics card | 1,120 ms before, 447 ms now |
| Turning the bedroom with the full page open, three runs | 333, 350 and 383 ms a picture. The slowest single picture took 667 to 2,150 ms, so it still stutters without a graphics card |
| Kitchen example, the same | 603 ms before, 230 ms now |
| Accessibility of the workshop panels (axe) | Clean, except the hidden faces of the view cube |

The last checks found two faults, both fixed: a cut list wider than the paper made the browser shrink every page, so drawings were not at the scale written on them; and a turned door was drawn unturned. Workshop papers printed before this version should be printed again.

### The twelve acceptance tests (`tests/accept.cjs`)

| | Test | Result |
| --- | --- | --- |
| 1 | Create a cabinet | Pass |
| 2 | Change its dimensions | Pass |
| 3 | Walnut, oak, paint | Pass |
| 4 | Set up its hardware | Pass |
| 5 | Light in a wardrobe: place, cover, colour, driver, switch | Pass |
| 6 | A complete bedroom | Pass |
| 7 | Take it apart to see how it is made | Pass |
| 8 | Cut list, buying list, drawings | Pass |
| 9 | The quotation follows the typed prices | Pass, with test prices |
| 10 | Save and open again | Pass |
| 11 | Picture and presentation | Pass |
| 12 | A full room stays usable | Pass. It answers, but is not smooth without a graphics card |

### What each file is good for

| File | Use |
| --- | --- |
| Workshop drawings, labels, cut list (CSV, Excel), sheets and boards (SVG, DXF), orders | Workshop, **only after** the workshop has confirmed rules and one trial piece has been made |
| Quotation, specification sheets, material board | Customer |
| Project file, price list, product list | Keeping and moving your data |
| GLB, OBJ | Showing in other 3D programs. Not for cutting |
| PNG, JPG, WebP, film | Pictures only |

STEP, FBX, USDZ and machine code are not offered.

### Not tested

- Safari, Firefox, a real phone or tablet, a computer with a graphics card.
- A saw, a CNC machine or a real cabinet made from these papers.
- Supplier prices, because there are none yet.
- Making the papers with a printer: only the PDF was measured.

## 5. What it needs from outside

1. **Real prices** in the price list, with date and supplier.
2. **The workshop's rules**: joints, hinge limits, hole distances, times. Confirm or change each one.
3. **Accounts and a database**, then the separate customer version without costs.
4. **Machine names** and a test cut, before any machine code.
5. **Photos and codes** of the boards WOODO buys, and photos of real WOODO furniture.
6. **Permission or data** from makers of hardware and appliances for exact models.
7. **Paid services**, only if wanted: a drawing service for visitors whose device is too slow for Presentation Render, an AI service for free text.
8. **A licensed electrician** for any fitted light before it is installed.

## 6. Limits to remember

- Projects, prices and own products live in one browser. Clearing it deletes them, so export a project file and the price list now and then.
- Every cost is an estimate until prices and rules are confirmed.
- Drawn wood is not a photograph of a board. Colours differ from screen to screen.
- Weights, stiffness and shelf sag use typical book values.
