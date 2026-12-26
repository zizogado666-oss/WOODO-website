# Studio: acceptance

What was asked for, where to find it, what showed that it works, and what is still weak. Everything was tried on the finished build in Chromium on a computer **without a graphics card**, on 26 December 2026.

To run it again: `node --test tests/*.test.ts` for the rules and sums, and with the site running `node tests/<file>.cjs http://localhost:3000 <part>` for the steps a person takes. The name in the last column says which one.

## Graphics

| Asked for | Where | What showed it |
| --- | --- | --- |
| Realistic materials | 147 materials in the Add tab, "Materials and finishes". Each has colour, roughness, relief and metal, and all of these can be changed on one surface without changing the others | `light surface`, `materials` |
| Realistic wood | 40 solid woods and 38 boards. Photographed wood at true scale, end grain on cut ends, grain direction per board, no two boards alike | `materials`; before and after in `graphics.md` |
| Better lighting | 12 kinds of light that lay out real lamps in the room. Every lamp can be moved, aimed, dimmed, coloured and removed | `photo light`, `light` |
| Shadows and reflections | Live view: soft shadows, contact shadows, mirrors. Finished picture: rays with several bounces, glass and lit strips | Compared by eye, pictures in `graphics.md` |
| Ways of drawing | Fast preview, high quality, photorealistic, presentation render. Also materials only, plain grey, lines, wireframe, X-ray | `photo render`, `photo camera` |
| Detailed models | Rounded edges, hinges, runners, handles, joints. No part of any product hangs in the air | `library` |
| Speed | Only what changed is rebuilt. Far things are drawn simpler. The picture gets coarser while it moves | `accept large`, see "Speed" |

## Library

| Asked for | Where | What showed it |
| --- | --- | --- |
| At least 2,001 different products | **2,513** products are offered. Taking out size and colour, **2,380** have a drawing of their own. Counting everything that a setting could turn into another as one, **2,180** are left | `library`, list in `library-manifest.json` |
| Categories | 20 categories, 149 kinds | `library browse` |
| Search and filters | Words in both languages, other names for the same thing, style, width, material, who makes it, maker's sizes, price | `library find`, `library browse`, `cost library` |
| Pictures | One for each of the 2,513, drawn by the studio from the model itself | `library`; every picture was looked at |
| Variants | Size, material, fronts, handles and inside are settings of one product and are not counted as products | `edit`, `pro edit` |
| Drag and drop | Out of the library into the picture; a material onto a wall, floor, ceiling or one part | `library browse`, `library wear` |
| Own models | GLB files at their real size. The studio asks first whether you may use the model. OBJ, STL and FBX have to be saved as GLB in another program first | `library model`, `corners mesh` |

How the count is made: `scripts/library.mjs` builds every product, draws it from three sides, takes size and colour out, and compares all of them. A product that fails to build, has no name in one language or no kind stops the script. The number in the program is read from its result and cannot be typed.

## Bathroom

| Asked for | Where | What showed it |
| --- | --- | --- |
| Whole bathrooms | 17 kinds, from guest toilet to spa and wheelchair bathroom, each laid out for its own size | `bath`; 408 layouts in many sizes without a mistake that stops one |
| Fixtures | 154: toilets, basins, baths, showers, taps, glass, heated rails, accessories | `library` |
| Cabinets | 49: vanities, double vanities, mirror cabinets, tall units, shelves, tops. Made pieces reach the cut list and the cost | `bath`, `cost` |
| Tiles | 27 formats, 12 patterns, joints, niches, a tiled part of any wall. Pieces are counted | `bath skin`, `light` |
| Light | Layers for ceiling, mirror, shower, niche and night, each dimmed alone | `bath light` |
| Help with the layout | Checks room to use each fixture, doors, wet walls, sockets near water, turning circle. Every figure can be changed | `bath check`, `bath` |
| Pictures | A view for every fixture, 13 looks | `bath plan` |

The clearances are published design guidance, not the building rules of any country. Three figures could not be confirmed and say so: the height of grab rails, the space to move across from a wheelchair, the height of a basin for a wheelchair.

## Rooms

| Asked for | Where | What showed it |
| --- | --- | --- |
| Start screen | Blank room, gallery, whole homes, drawing, plan import, earlier projects with copy, rename and delete | `rooms start` |
| Kinds of room and designs | 80 kinds, at least three ready designs each, and each in any of 22 styles; 7 whole homes | `rooms start`, `homes` |
| Own measures | Any wall, height, thickness, in mm, cm, m or feet and inches | `rooms plan`, `rooms` |
| Drawing | Wall by wall, by hand or by typed length and angle | `rooms draw` |
| Any shape | 12 ready shapes and any closed outline with straight walls | `shape`, `rooms draw` |
| Each wall on its own | Length, height, thickness, finish, own tiles | `shape`, `rooms plan` |
| Doors and windows | 15 kinds, never outside their wall, never one over the other | `shape`, `rooms` |
| Floor and ceiling | Finishes and areas of floor, pitched, lowered and coffered ceilings | `shape` |
| Plan and 3D together | A change in one is in the other at once | `rooms plan` |
| Plan as a base | DXF at true size; a photo or scan with two clicks and one length | `rooms import` |
| Several rooms | Own list, plan of the home, own steps to undo, one cut list for one room or for all | `rooms spaces`, `spaces` |

## Corner corrector

| Asked for | What showed it |
| --- | --- |
| Finds gaps, steps, overlaps, tilt, doubles, boards that float | `corners` |
| Brings corners together, butt either way or mitre | `corners fix` |
| Edges: bevel, round, step and own measures, seen in 3D first | `corners edges` |
| Knows joints: a gap that is meant is left alone and named | `corners` |
| Nothing changes before a yes; before and after side by side; the report can be saved | `corners fix` |
| One undo brings all of it back | `corners fix`, `corners watch` |
| Loose boards, library pieces, several pieces side by side, models brought in | `corners`, `corners mesh` |

It keeps sizes. If one would change, it says so beforehand.

## Final room cost

| Asked for | Where | What showed it |
| --- | --- | --- |
| Button that is always in sight | Top bar, on the phone too. Apart from the settings | `cost total`, `cost phone` |
| Whole room and each object | Report by object, by kind, by stage. Both add up to the same total | `cost`, `cost total` |
| Price list | Every material, fitting, light and bought thing, with supplier, date, currency, pack | `kitchen prices`, `cost library` |
| Work, waste, overheads, profit, VAT | Settings, "Cost calculation". The formula itself can be changed | `cost`, `cost money` |
| EGP and other currencies | EGP to begin with. Your own rate | `cost money` |
| Files | PDF, Excel, CSV | `cost total` |
| Old quotations | Keep the prices of their day | `cost keep` |

**No price is built in.** A missing one is named, and the total says that it is not complete.

## The seven tests that were asked for

| Test | What was done | Result |
| --- | --- | --- |
| Graphics | A kitchen and a bathroom with walnut, stone, steel, brass, glass, lit strips and sunlight, drawn as finished pictures and looked at closely | Pass after repairs. See "What the pictures showed" |
| Library | Every product built, drawn and compared; search, categories, filters, pictures, dragging and own models used by hand in the browser | Pass |
| Bathroom | Vanity, mirror, basin, toilet, shower, glass, lights, wall and floor tiles in one room; all 17 kinds laid out and checked | Pass |
| Drawing a room | Rectangle, L-shape of 5.2 by 3 m, a room with slanting walls; doors, windows, plan and 3D | Pass, to the millimetre |
| Corners | Boards moved, tilted, doubled and pushed into each other on purpose | Pass. Sizes and materials stay |
| Cost | Sheet, waste, solid wood, work, overheads, profit and VAT worked out by hand and compared | Pass |
| Speed | 165 different things in a hall of 16 by 12 m | Pass, with a remark. See below |

## Speed

Measured without a graphics card, where the processor has to draw everything. A normal computer should be much faster; that was **not measured**.

| In the large hall | |
| --- | --- |
| Opening the project | between 12 and 34 s; 53 s while three other tests were running |
| One picture while turning | 783 ms |
| Choosing a thing | 3.6 s |
| Final room cost | 3.1 s |
| Memory | 462 MB |

It answers and does not freeze. It is not smooth on a computer like this one.

## What the pictures showed

![Kitchen with one stone slab, walnut, glass, steel and lit strips](graphics/10-kitchen.jpg)

![Bathroom with marble, brass, glass and a lit ceiling edge](graphics/11-bathroom.jpg)

Quality "High Quality", 1920 by 1080, straight from the studio. Looking at them, and at the 240 pictures of the room gallery, brought out faults that no automatic test had seen. All are repaired:

- **The largest one:** wood and stone were smeared on many large surfaces, in the moving view as fine dashes and in the finished picture as a blur. The number that says which part of the photograph a piece shows wavered in its last digit, and each row of dots took another part. The number is now rounded first. Every surface shows its real grain and veins.
- Stone had a joint wherever the photograph of it ended, so a worktop looked tiled. A slab is now 1.6 by 3.2 m and lies in the middle of the piece.
- In a picture from above, ceiling spots hung in the air as grey discs. They are left out when the ceiling is.
- Shelves in the pantry, the shops, the cafés and the dressing rooms held books, and a living room shelf held folded clothes. They now hold what the room is for.
- 26 gallery pictures of small rooms showed mostly wall. They are drawn from a better place.
- After typing a number and pressing Enter, a slow computer pulled the cursor back into the field when another one had already been clicked.
- The last column of the cost table was cut off on a window 1440 wide.

## Numbers of this run

| | |
| --- | --- |
| Rules and sums | 265 of 265 pass |
| Steps in the browser, all run again after the last repair | 67 parts with more than 700 checks. 64 passed at once with four parts running side by side. The other three passed when run again: the two that measure speed on their own, the comparison of two materials four times out of four |
| Mac and Windows programs | Not built for this version yet. They follow once the preview is approved |

## Known limits

- Never tried on a real Mac, Windows computer, phone, or with a graphics card. Safari and Firefox were not tried.
- A real supplier price list has never been in it. All sums were checked with test prices.
- Nothing has been built in a workshop from these papers yet.
- Curved walls are drawn as short straight ones.
- A plan can be brought in as DXF or as a picture, not as PDF. The picture is not kept in the project.
- A home with several rooms is seen room by room in 3D, together only on the plan.
- Deep surface relief is painted by light, not cut into the shape.
- In the finished picture: glass display doors in bronze look dark, oak is a little pale in strong light, and few passes leave faint light patches.
- The small pictures of products without stone were drawn before the last repair. Their wood grain is a little softer than in the studio itself.
- Some white products are hard to see on the light background of their picture.
