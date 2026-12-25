# Studio graphics: what was wrong, what changed, what is left

Branch `studio-pro`, December 2026. Everything here was built and looked at on a computer **without a graphics card**. Nothing was measured on a real phone, a real graphics card, a Mac or a Windows PC.

## 1. What was wrong, and why

Found by drawing nine fixed scenes with the old studio (`scripts/studio-benchmark.cjs`) and looking at every one.

| # | What could be seen | Cause |
| --- | --- | --- |
| 1 | Wood looked printed: flat, orange, the same on every part | Grain was made up by a formula. No photographs, no pores, no roughness, growth rings at twice their real size |
| 2 | Black gloss was a flat hole, white gloss was grey | There was nothing for polished surfaces to reflect: one dim, empty room was used for everything |
| 3 | Brass and steel looked like painted plastic | Same cause, and one even roughness with no brushing |
| 4 | Glass could hardly be seen | No edge thickness, and reflections did not grow towards the edge of sight |
| 5 | LED strips were thin white lines with round blobs of light | Each strip was a few point lights, with no profile and no diffuser |
| 6 | Furniture floated on an empty beige field with a grid stronger than the piece | One flat main light, weak contact shadow, no backdrop |
| 7 | Edges were razor sharp | One 1.2 mm chamfer, and none on profiles |
| 8 | Handles were simple bars; no hinges, runners or shelf pins | Never modelled. 36 products had parts touching nothing |
| 9 | Rooms were orange and burnt out, with painted blobs outside the window | One small reflection picture taken without furniture; no measured exposure; no view |
| 10 | Pictures of products were cropped badly | One fixed corner view for a pendant lamp and for a wardrobe |
| 11 | The saved picture was no better than the screen | It was the screen, drawn larger |

## 2. What good pictures do

Read before building. We took principles, not looks.

- **Furniture photographers** use one large soft light about 45° to the side and a little above, a weak one opposite, a separate light for the background, and a longer lens so that upright edges stay upright ([Fine Woodworking](https://www.finewoodworking.com/2024/07/29/furniture-photography-my-approach), [B&H on strip softboxes](https://www.bhphotovideo.com/explora/photography/tips-and-solutions/strip-softboxes)). Used in: the five light sets and the photo angles.
- **Corona and V-Ray users** build varnished wood as a satin base with relief and a separate, smoother clear coat over it ([Chaos on the Physical Material](https://blog.chaos.com/behind-the-scenes-the-physical-material?hsLang=en), [Arroway Textures](https://www.arroway-textures.ch/?p=90147)). Used in: every wood finish.
- **LED makers** ask for at least 120 LEDs a metre, or COB strips, behind an opal cover for a line without dots ([Halemeier ChannelLine G](https://www.ostermann.eu/en_GB/product/lighting-profile-halemeier-channelline-g-aluminium)); the result also depends on the depth of the profile ([Ultra LEDs](https://www.ultraleds.co.uk/ideas-and-advice/buyer-guides/led-profiles)). Used in: strips drawn as a profile with an opal cover that glows evenly and throws light along its whole length.
- **Tone mapping**: the Khronos Neutral curve keeps the colour of a product true, but is hard on highlights; AgX rolls highlights off softly, but changes colours a little ([model-viewer comparison](https://modelviewer.dev/examples/tone-mapping), [three.js forum](https://discourse.threejs.org/t/tone-mapping-overview/75204)). We use Neutral for the middle tones and AgX for the highlights. Worked out for oak under twice the normal light, ACES keeps 50% of its colour and turns the hue by 11°, AgX keeps 62% and turns it by 7°, Neutral 95% and 0°, ours 84% and 4°. For painted sage and for walnut ours keeps all of the colour. ACES was left out for that reason.
- **Path tracing in a browser** is possible on ordinary graphics cards when it is spread over many small steps ([three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer)). We wrote our own, because ours must share the studio's wood, lights and rooms exactly.

## 3. What was built, in order of effect

1. **Photographed materials.** 50 materials scanned by Poly Haven and ambientCG, all CC0 (free for any use), at their measured size, with colour, roughness and relief. The grain is turned the right way on every part, every part is cut from its own place, joins are hidden, fronts of one piece match like veneer leaves. Bare sheet edges show their core. (`scans`, `skin.ts`)
2. **A ray tracer for finished pictures**, called Studio Render. It follows light through glass, off polished surfaces and out of LED covers, for as many passes as asked, then removes the noise that is left. It runs in the background: progress, finish early, stop, and the design can be changed meanwhile. (`trace.ts`, `Render.tsx`)
3. **A live view built from many exposures.** When the view stands still, it keeps adding pictures with each light moved to another point of its face. Shadows become soft with distance, reflections and bounced light settle, and edges become smooth. (`stage.ts`, `lens.ts`, `rays.ts`)
4. **Five light sets that really move the lights**: Premium furniture photography, Luxury interior, Bright daylight, Modern showroom, Cinematic presentation. Each has its own softboxes, colours of light, backdrop and exposure, and a matching mood for rooms. Four single lights for testing a finish. (`modes.ts`)
5. **Real geometry**: rounded edges on every part, bar, knob, shell and profile handles with posts and screws, hinges with cup, arm and plate, drawer runners, shelf pins, adjustable feet, aluminium door frames with gaskets, LED profiles with covers. (`fittings.ts`, `shapes.ts`)
6. **Photo mode**: nine places to stand that are worked out from the piece itself, lenses from 18 to 135 mm, distance, height, sharpness and what is sharp, exposure, warmth, contrast, frame sizes up to 4K, composition lines. (`camera.ts`, `Camera.tsx`)
7. **Qualities**: Draft, Balanced, High, Ultra and Automatic for the live view; Draft, High, Ultra and Studio Render for saved pictures.
8. **Library check**: every product is measured for loose parts, holes, wrong faces, missing surfaces and weight. A person then approves or rejects it, and rejected products leave the library. (`inspect.ts`, `LibraryCheck.tsx`)
9. **New pictures of every product, material, style, room and light set**, all drawn from the studio's own models. (`scripts/studio-pictures.cjs`)

The nine scenes are drawn with `node scripts/studio-benchmark.cjs <folder>`; the same file draws them with the old and the new studio.
