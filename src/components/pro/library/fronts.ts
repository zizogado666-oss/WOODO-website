import type { Looks } from "../kit.ts";
import type { Row } from "../more.ts";
import { LIVE } from "./tables.ts";
import { crafted, laid, oil, paint, raw, WALL, type Line } from "./say.ts";

/* Doors for cabinets and wardrobes on their own, wooden frames, tops, and the furniture that was still missing beside them. */
const n = (v: number) => Math.round(v * 10) / 10;
const white: Looks = { front: paint("#e9e5db"), body: paint("#e9e5db"), accent: paint("#cfc8b8") }, oak: Looks = { front: oil("oak-euro"), body: oil("oak-euro"), top: oil("oak-euro"), leg: oil("oak-euro"), accent: oil("walnut"), metal: raw("steel") }, nut: Looks = { front: oil("walnut"), body: oil("walnut"), top: oil("walnut"), leg: oil("walnut"), accent: oil("ebony"), metal: raw("brass"), glass: raw("glass") }, sage: Looks = { front: paint("#7c8a76"), body: paint("#7c8a76"), accent: paint("#5e6b59") }, dark: Looks = { front: raw("alu-black"), body: raw("alu-black"), glass: raw("glass-smoke"), metal: raw("alu-black") };

/* ---------- Loose doors, y from the foot ---------- */
type Fill = (x: number, y: number, w: number, h: number) => string;
const box = (role: string, d: number, z = 0, shape = "box"): Fill => (x, y, w, h) => `${role}@${n(x)},${n(y)},${z}/${n(w)},${n(h)},${d}! ${shape}`;
const flat = box("fp", 9, -2), bead = (x: number, y: number, w: number, h: number) => `av@${n(x)},${n(y + h / 2 - 5)},4/${n(w)},10!,8! soft k3|av@${n(x)},${n(y - h / 2 + 5)},4/${n(w)},10!,8! soft k3|av@${n(x - w / 2 + 5)},${n(y)},4/10!,${n(h - 20)},8! soft k3|av@${n(x + w / 2 - 5)},${n(y)},4/10!,${n(h - 20)},8! soft k3`;
const field: Fill = (x, y, w, h) => `${flat(x, y, w, h)}|fv@${n(x)},${n(y)},5/${n(w - 44)},${n(h - 44)},8! soft k4`;
const framed = (W: number, H: number, T: number, st: number, fill: Fill | Fill[], rows: number[] = [], cols: number[] = [], bar = st * 0.8) => {
  const cw = W - 2 * st, ch = H - 2 * st, ys = [0, ...rows, 1], xs = [0, ...cols, 1], out = [`fo@${n(W / 2 - st / 2)},${H / 2},0/${st}!,${H},${T}! box ~x`, `fr@0,${st / 2},0/${cw},${st}!,${T}! box`, `fr@0,${H - st / 2},0/${cw},${st}!,${T}! box`]; let q = 0;
  for (const c of cols) out.push(`fo@${n(-cw / 2 + c * cw)},${H / 2},0/${n(bar)}!,${ch},${T}! box`); for (const r of rows) for (let i = 0; i < xs.length - 1; i++) { const a = -cw / 2 + xs[i] * cw + (i ? bar / 2 : 0), b = -cw / 2 + xs[i + 1] * cw - (i < cols.length ? bar / 2 : 0); out.push(`fr@${n((a + b) / 2)},${n(st + r * ch)},0/${n(b - a)},${n(bar)}!,${T}! box`); }
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const x0 = -cw / 2 + xs[i] * cw + (i ? bar / 2 : 0), x1 = -cw / 2 + xs[i + 1] * cw - (i < cols.length ? bar / 2 : 0), y0 = st + ys[j] * ch + (j ? bar / 2 : 0), y1 = st + ys[j + 1] * ch - (j < rows.length ? bar / 2 : 0); out.push((Array.isArray(fill) ? fill[Math.min(q, fill.length - 1)] : fill)((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0)); q++; }
  return `${W},${H},${T}|${out.join("|")}`;
};
const slab = (W: number, H: number, more: string, T = 20) => `${W},${H},${T}|fp@0,${H / 2},${more ? -2 : 0}/${W},${H},${more ? T - 4 : T}! box${more ? `|${more}` : ""}`;
const [W, H] = [500, 700], glass = box("gp", 4), pane = (shape: string) => box("gp", 5, 0, shape), cane = box("ip", 5), pick = (text: string) => text;
const doors: Line[] = [
  ["fd-slab", "Flat cabinet door", "ضلفة مسطحة", slab(W, H, ""), oak],
  ["fd-shaker", "Shaker door", "ضلفة شيكر", framed(W, H, 20, 65, flat), sage],
  ["fd-slimsh", "Slim shaker door", "ضلفة شيكر بإطار رفيع", framed(W, H, 20, 22, flat), white],
  ["fd-bead", "Beaded shaker door", "ضلفة شيكر بحلية", framed(W, H, 20, 65, (x, y, w, h) => `${flat(x, y, w, h)}|${bead(x, y, w, h)}`), white],
  ["fd-raised", "Raised panel door", "ضلفة بحشوة بارزة", framed(W, H, 22, 70, field), nut],
  ["fd-two", "Door with two fields", "ضلفة بحشوتين", framed(W, H, 20, 60, flat, [0.6]), sage],
  ["fd-four", "Door with four fields", "ضلفة بأربع حشوات", framed(W, H, 20, 52, flat, [0.5], [0.5]), white],
  ["fd-arch", "Arched panel door", "ضلفة بحشوة مقوسة", `${W},${H},22|fo@218,350,0/64!,700,22! box ~x|fr@0,32,0/372,64!,22! box|fr@0,628,0/372,144,22! prof a2 0,0 0,100 100,100 100,0 ~74,62,26,62,0,0|fp@0,362,-2/372,604,9! box`, nut],
  ["fd-vee", "Tongue and groove door", "ضلفة بألواح طولية", framed(W, H, 22, 60, (x, y, w, h) => `fl@${n(x)},${n(y)},-2/${n(w / 5 - 3)},${n(h)},10! soft k2 +5:${n(w / 5)},0,0`), white],
  ["fd-reed", "Reeded door", "ضلفة مضلعة بارزة", `${W},${H},24|fp@0,350,-4/500,700,16! box|fl@0,350,8/22,700,8! cyl +20:25,0,0`, oak],
  ["fd-flute", "Fluted door", "ضلفة بمجارٍ طولية", `${W},${H},22|fp@0,350,0/${W},${H},22! relief flutes 14 1 6`, nut],
  ["fd-slats", "Slatted door", "ضلفة شرائح", `${W},${H},26|fp@0,350,-7/500,700,12! box|fl@0,350,6/20!,700,14! soft k2 +13:38,0,0`, oak],
  ["fd-level", "Door of level battens", "ضلفة شرائح أفقية", `${W},${H},26|fp@0,350,-7/500,700,12! box|fl@0,350,6/500,28!,14! soft k2 +16:0,43.5,0`, nut],
  ["fd-louvre", "Louvred door", "ضلفة شيش", framed(W, H, 24, 58, (x, y, w, h) => `fl@${n(x)},${n(y)},0/${n(w)},34!,6! soft k3 ^38,0,0 +20:0,${n(h / 20)},0`), white],
  ["fd-herring", "Herringbone door", "ضلفة عظمة السمكة", `${W},${H},24|fp@0,350,-5/500,700,14! box|${laid(W, H, "fl", 7, 10, Array.from({ length: 22 }, (_, i) => [[-125, i * 74 - 420, 47, 360, -45], [125, i * 74 - 420, 47, 360, 45]] as [number, number, number, number, number][]).flat())}`, oak],
  ["fd-diamond", "Door with diamond cushions", "ضلفة معينات بارزة", `${W},${H},22|fp@0,350,0/${W},${H},22! relief diamond 6 8 7`, sage],
  ["fd-wave", "Door with carved waves", "ضلفة أمواج محفورة", `${W},${H},24|fp@0,350,0/${W},${H},24! relief wave 7 1 9`, white],
  ["fd-scallop", "Hollow-fluted door", "ضلفة تجويفات عريضة", `${W},${H},24|fp@0,350,0/${W},${H},24! relief flutes 7 1 10`, nut],
  ["fd-groove", "Door with a cut-in grip", "ضلفة بمقبض محفور", pick(`${W},${H},20|fp@0,330,0/500,660,20! box|fp@0,680,-6/500,40!,8! box|fr@0,694,4/500,12!,12! soft k3`), dark],
  ["fd-square", "Door with a framed square", "ضلفة بمربع غائر", `${W},${H},22|fp@0,350,-3/500,700,16! box|av@0,640,7/420,14!,8! soft k3|av@0,60,7/420,14!,8! soft k3|av@203,350,7/14!,566,8! soft k3 ~x|av@0,560,7/260,14!,8! soft k3|av@0,140,7/260,14!,8! soft k3|av@123,350,7/14!,406,8! soft k3 ~x`, sage],
  ["fd-inlay", "Door with brass lines", "ضلفة بخطوط نحاس", slab(W, H, `ml@-90,350,7/6!,700,4! box|ml@-60,350,7/6!,700,4! box|ml@0,250,7.5/500,6!,4! box`), nut],
  ["fd-glass", "Glazed door in a wooden frame", "ضلفة زجاج بإطار خشب", framed(W, H, 20, 60, glass), { ...oak, glass: raw("glass") }],
  ["fd-panes", "Glazed door with small panes", "ضلفة زجاج مربعات", framed(W, H, 20, 52, glass, [1 / 3, 2 / 3], [0.5], 18), { ...white, glass: raw("glass") }],
  ["fd-alu", "Metal frame door with smoked glass", "ضلفة إطار معدن وزجاج مدخن", framed(W, H, 20, 18, glass), dark],
  ["fd-fluted", "Door with fluted glass", "ضلفة زجاج مضلع", framed(W, H, 20, 40, pane("reed")), { ...nut, glass: raw("glass-flute") }],
  ["fd-cane", "Cane door", "ضلفة خيزران", framed(W, H, 20, 48, cane), { ...oak, inner: raw("cane") }],
  ["fd-star", "Star lattice door", "ضلفة مشربية", framed(W, H, 22, 56, (x, y, w, h) => `fp@${n(x)},${n(y)},0/${n(w)},${n(h)},12! strut star 4 6 12`), nut],
  ["fd-mesh", "Door with a brass grille", "ضلفة بشبك نحاس", framed(W, H, 20, 56, (x, y, w, h) => `mp@${n(x)},${n(y)},0/${n(w)},${n(h)},4! strut x 9 12 5`), { ...sage, metal: raw("brass") }],
  ["fd-curved", "Curved end door", "ضلفة مقوسة", `450,700,120|fp@0,350,0/450,700,20! bend k-100`, white],
  ["fd-upholst", "Padded leather door", "ضلفة مبطنة جلد", `${W},${H},34|fp@0,350,-8/500,700,18! box|sp@0,87.5,6/250,175,22! soft k10 +2:250,0,0|sp@0,262.5,6/250,175,22! soft k10 +2:250,0,0|sp@0,437.5,6/250,175,22! soft k10 +2:250,0,0|sp@0,612.5,6/250,175,22! soft k10 +2:250,0,0`, { ...nut, soft: raw("leather") }],
  ["fd-drawer", "Shaker drawer front", "واجهة درج شيكر", framed(600, 180, 20, 48, flat), sage],
  ["fd-drawerp", "Drawer front with a scooped grip", "واجهة درج بمقبض مقوس", `600,180,20|fp@0,90,0/600,180,20! prof a2 0,0 100,0 100,100 68,100 ~62,100,60,72,50,72 ~40,72,38,100,32,100 0,100`, oak],
];
const [RW, RH] = [600, 2300], tall: Line[] = [
  ["wd-plain", "Wardrobe door with a full-height pull", "ضلفة دولاب بمقبض كامل", `${RW},${RH},40|fp@0,1150,-9/600,2300,22! box|mh@270,1150,11/20!,2100,18! box`, { ...white, metal: raw("brass") }],
  ["wd-panel3", "Wardrobe door with three fields", "ضلفة دولاب بثلاث حشوات", framed(RW, RH, 22, 80, field, [0.22, 0.78]), nut],
  ["wd-mirror", "Wardrobe door with a mirror", "ضلفة دولاب بمرآة", framed(RW, RH, 24, 60, glass), { ...oak, glass: raw("mirror") }],
  ["wd-slide", "Sliding wardrobe door, level bands", "ضلفة جرار بأشرطة", framed(900, RH, 36, 30, [box("fp", 16), glass, box("fp", 16)], [0.36, 0.64], [], 30), { ...oak, glass: raw("glass-bronze"), front: oil("oak-euro") }],
  ["wd-grid", "Sliding door, steel and fluted glass", "ضلفة جرار حديد وزجاج مضلع", framed(900, RH, 34, 34, glass, [0.25, 0.5, 0.75], [], 22), { ...dark, glass: raw("glass-flute") }],
  ["wd-shoji", "Sliding paper-screen door", "ضلفة جرار ياباني", framed(900, RH, 32, 46, (x, y, w, h) => `sp@${n(x)},${n(y)},-4/${n(w)},${n(h)},4! box|fl@${n(x)},${n(y)},3/12!,${n(h)},12! box +3:${n(w / 4)},0,0|fl@${n(x)},${n(y)},3/${n(w)},12!,10! box +7:0,${n(h / 8)},0`), { ...oak, soft: raw("linen", "#f3ecdc") }],
  ["wd-barn", "Rolling door with a diagonal brace", "ضلفة جرار بدعامة مائلة", `900,${RH},42|fl@0,1150,-10/146,2300,22! soft k2 +6:150,0,0|fr@0,110,11/896,140!,20! soft k2|fr@0,2190,11/896,140!,20! soft k2|fr@0,1150,11/896,140!,20! soft k2|fx@0,630,11/130!,1150,20! soft k2 ^0,0,-39`, oak],
  ["wd-oval", "Wardrobe door with an oval field", "ضلفة دولاب بحلية بيضاوية", `${RW},${RH},26|fp@0,1150,-3/600,2300,20! box|av@0,1160,9/460,2060,8! ring 14 a2`, sage],
];

/* ---------- Wooden frames for openings, y from the floor ---------- */
const casing = (w: number, h: number, d: number, more: string) => `${w},${h},${d}|bo@${w / 2 - 22},${(h - 44) / 2},0/44!,${h - 44},${d}! soft k2 ~x|br@0,${h - 22},0/${w},44!,${d}! soft k2|${more}`;
const frames: Line[] = [
  ["op-plain", "Plain opening frame", "إطار فتحة بسيط", casing(1000, 2150, 160, "bf@0,2164,0/1040,28!,184! soft k3"), oak],
  ["op-class", "Classic door surround with a cornice", "إطار باب كلاسيك بكرنيش", casing(1100, 2300, 140, "bv@478,1080,82/104!,2160,24! relief flutes 4 1 6 ~x|bv@478,90,90/120!,180,34! soft k4 ~x|bv@0,2214,82/1100,110!,26! soft k4|bv@0,2316,92/1180,60!,64! soft k8"), white],
  ["op-glaz", "Fixed glazed screen with a transom", "إطار ثابت بزجاج وشراعة", casing(1600, 2400, 100, "br@0,2010,0/1512,40!,90! soft k2|bo@0,985,0/40!,1970,90! soft k2|gp@-388,985,0/736,1930,6! box|gp@388,985,0/736,1930,6! box|gp@0,2193,0/1512,326,6! box|br@0,20,0/1512,40!,90! soft k2"), { ...nut }],
  ["op-round", "Opening with round shoulders", "فتحة بأكتاف دائرية", "1100,2250,180|bo@528,950,0/44!,1900,180! soft k2 ~x|bf@0,2075,0/1100,350,180! prof a2 0,0 4,0 4,30 ~4,87,22,87 78,87 ~96,87,96,30 96,0 100,0 100,30 ~100,100,80,100 20,100 ~0,100,0,30", oak],
  ["op-shelf", "Opening framed by shelves", "فتحة محاطة بأرفف", casing(1700, 2300, 260, "bo@478,1128,0/36!,2256,260! soft k2 ~x|be@662,1128,0/332,24!,250 soft k2 +5:0,380,0 ~x"), white],
  ["op-window", "Window frame with a sill and glazing bars", "إطار شباك بجلسة وسؤاسات", "1300,1300,120|bo@622,670,0/56!,1260,90! soft k2 ~x|br@0,1272,0/1188,56!,90! soft k2|br@0,68,0/1188,56!,90! soft k2|bs@0,20,10/1300,40!,140! soft k5|bo@0,670,0/50!,1148,80! soft k2|br@309.5,830,0/569,26!,40! soft k2 ~x|gp@0,670,0/1188,1148,6! box", white, WALL(900)],
  ["op-circle", "Round window frame", "إطار شباك دائري", "900,900,110|bf@0,450,0/900,900,110! ring 60 a2|gp@0,450,0/820,820,6! cyl a2|bo@0,450,0/24!,790,30! soft k2|br@0,450,0/790,24!,30! soft k2", nut, WALL(1200)],
];

/* ---------- Tops ---------- */
const stone = (m: string): Looks => ({ top: raw(m), body: raw(m) });
const tops: Line[] = [
  ["wt-water", "Worktop with a waterfall end", "سطح بشلال جانبي", "2400,900,620|tt@0,880,0/2400,40!,620 soft k2|tp@1180,430,0/40!,860,620 soft k2", stone("quartz-vein")],
  ["wt-marine", "Worktop with a raised drip edge", "سطح بحافة مانعة للانسكاب", "2400,50,620|tt@0,17,0/2400,34,620 soft k2|tv@0,38,300/2400,24,20! soft k6|tv@0,38,-300/2400,24,20! soft k6|tv@1190,38,0/20!,24,580 soft k6 ~x", stone("sintered-light"), { on: "top" }],
  ["wt-ogee", "Worktop with an ogee edge", "سطح بحافة كلاسيك", "2400,44,640|tt@0,22,0/2400,44!,640 loft r1 0:98.4! 30:98.6 52:99.3 66:99.9! 72:99.6! 100:100!", stone("marble-green"), { on: "top" }],
  ["wt-splash", "Worktop with a full splashback", "سطح مع ظهر كامل", "2400,620,620|tt@0,15,0/2400,30!,620 soft k2|tk@0,325,-300/2400,590,20! box|te@0,560,-235/2400,20!,110! soft k2", stone("sintered"), { on: "top" }],
  ["wt-block", "Butcher block worktop", "سطح خشب مقطع", "2000,60,650|tl@0,30,0/98,60,650 soft k1 +20:100,0,0", { top: oil("oak-block"), body: oil("oak-block") }, { on: "top" }],
  ["wt-corner", "L-shaped worktop", "سطح ركن على شكل L", "1800,140,1800|tt@0,20,-590/1800,40,620 soft k2|tt@-590,20,310/620,40,1180 soft k2|tv@0,90,-890/1800,100,20! soft k2|tv@-890,90,10/20!,100,1780 soft k2", stone("granite"), { on: "top" }],
];
const washtops: Line[] = [
  ["bt-slab", "Thick stone washtop on brackets", "سطح حوض حجري على كوابيل", "1400,160,500|tt@0,120,0/1400,80!,500 soft k3|mb@440,60,0/30!,40!,460 box ~x|mb@440,30,-235/30!,60!,30! box ~x", { ...stone("travertine"), metal: raw("steel") }, WALL(720)],
  ["bt-apron", "Washtop with an apron and towel bar", "سطح بوزرة وماسورة مناشف", "1200,200,500|tt@0,185,0/1200,30,500 soft k3|tf@0,95,240/1200,150,20! soft k2|tf@590,95,0/20!,150,460 soft k2 ~x|mr@0,110,280/900,16!,16! cyl|mb@440,110,264/12!,12!,32! cyl a2 ~x", { ...stone("marble"), metal: raw("brass") }, WALL(690)],
  ["bt-live", "Natural-edge washtop", "سطح حوض بحافة طبيعية", `1300,60,480|tt@0,30,0/1300,60!,480 ${LIVE}`, { top: oil("walnut"), body: oil("walnut") }, WALL(760)],
  ["bt-shelfs", "Washtop with a slatted shelf below", "سطح حوض برف شرائح", "1200,360,480|tt@0,340,0/1200,40!,480 soft k4|bl@0,20,0/1120,24!,52! soft k3 +7:0,0,66|bp@580,170,0/24!,300,440 soft k3 ~x", oak, WALL(480)],
];

/* ---------- Dressing tables, meeting tables, TV panels, display cabinets ---------- */
const dressing: Line[] = [
  ["dr-round", "Dressing table with a round mirror", "تسريحة بمرآة دائرية", "1100,1450,450|tt@0,740,0/1100,24!,450 soft k6|bi@538,670,0/18!,116,440 soft k3 ~x|bk@0,670,-212/1058,116,16! box|fw@-265,670,214/520,110,18! soft k3|fw@265,670,214/520,110,18! soft k3|mk@-265,670,230/22!,22!,16! cyl a2|mk@265,670,230/22!,22!,16! cyl a2|lg@510,306,190/36!,612,36! taper k0.6 ~xz|gp@0,1120,-196/620,620,8! cyl a2|mf@0,1120,-196/640,640,16! ring 9 a2|mo@0,790,-196/30!,80!,20! box", { ...nut, glass: raw("mirror") }],
  ["dr-triple", "Dressing table with a triple mirror", "تسريحة بثلاث مرايا", "1300,1500,480|tt@0,745,0/1300,30!,480 soft k5|bi@470,365,0/320,730,440 soft k3 ~x|fw@470,610,226/296,200,18! soft k3 ~x|fw@470,390,226/296,200,18! soft k3 ~x|fw@470,150,226/296,240,18! soft k3 ~x|fw@0,684,226/600,92,18! soft k3|gp@0,1130,-200/560,700,8! box|mf@0,1130,-206/584,724,12! soft k3|gp@430,1130,-120/300,640,8! box ^0,-32,0 ~x|mf@430,1130,-126/320,660,10! soft k3 ^0,-32,0 ~x", { ...white, top: paint("#e9e5db"), glass: raw("mirror"), metal: raw("brass") }],
  ["dr-lift", "Dressing table with a lift-up mirror lid", "تسريحة بغطاء مرآة", "1000,1150,480|lg@456,315,196/40!,630,40! soft k4 ~xz|bi@490,690,0/20!,120,480 soft k3 ~x|bp@0,690,230/960,120,20! soft k3|bk@0,690,-230/960,120,20! soft k3|be@0,640,0/960,16!,440 box|bi@-160,690,0/12!,90,440 box|bi@160,690,0/12!,90,440 box|td@0,945,-226/320,390,20! soft k3|gp@0,945,-213/280,350,6! box|tt@-325,759,0/310,18!,480 soft k3|tt@325,759,0/310,18!,480 soft k3", { ...oak, glass: raw("mirror") }],
  ["dr-hung", "Hanging dressing shelf with a drawer", "تسريحة معلقة بدرج", "1000,180,400|tt@0,168,0/1000,24!,400 soft k10|be@0,12,0/1000,24!,400 soft k10|bi@488,90,-6/24!,132,388 soft k3 ~x|fw@0,90,186/940,126,18! soft k3|mh@0,140,198/200,10!,14! soft k4|bk@0,90,-192/952,132,12! box", { ...nut, metal: raw("brass") }, WALL(620)],
  ["dr-class", "Classic dressing table with curved legs", "تسريحة كلاسيك بأرجل منحنية", "1200,1600,480|tt@0,755,0/1200,26!,480 loft r8 0:96! 40:97.4 60:99.4! 70:98.8! 100:100!|bf@0,680,0/1080,120,400 soft k6|fw@-355,680,202/330,92,16! soft k5|fw@0,690,202/340,70,16! soft k5|fw@355,680,202/330,92,16! soft k5|lg@510,310,170/52!,620,52! loft r20 0:46! 6:62 16:40,40,10,10 55:58,58,-6,-6 84:92 100:100! ~xz|gp@0,1190,-190/600,800,8! cyl a2|tf@0,1190,-194/640,840,24! ring 40 a2", { ...white, top: paint("#e9e5db"), leg: paint("#e9e5db"), glass: raw("mirror"), metal: raw("brass") }],
];
const meeting: Line[] = [
  ["mt-boat", "Boardroom table on two plinths", "طاولة مجلس إدارة على قاعدتين", "3600,750,1300|tt@0,730,0/3600,40!,1300 prof a1 3,22 ~30,0,70,0,97,22 ~100,50,97,78 ~70,100,30,100,3,78 ~0,50,3,22|lq@1050,355,0/700,710,460 loft r30 0:100! 100:100! ~x|mv@1050,20,0/712,40!,472 loft r30 0:100! 100:100! ~x|ae@0,751,0/900,3!,160! soft k1", { ...nut, accent: raw("alu-black") }],
  ["mt-ring", "Ring-shaped meeting table", "طاولة اجتماعات حلقية", "3000,740,3000|tt@0,722,1139.7/1500,36!,720.6 prof a1 0,72.1 ~50,131,100,72.1 80,0 ~50,36.1,20,0 *6|lp@0,352,1160/30!,704,460 soft k3 *6:30", oak],
  ["mt-tri", "Three-sided team table", "طاولة مثلثة للفرق", "1800,740,1600|tt@0,724,0/1800,32!,1600 prof a1 7,18 ~0,0,16,0 84,0 ~100,0,93,18 58,93 ~50,106,42,93|mg@0,354,-330/60!,708,60! cyl *3|mq@0,6,-330/320,12!,320 cyl a1 *3", { ...oak, metal: raw("steel") }],
  ["mt-high", "Standing meeting table with a foot rail", "طاولة اجتماع عالية بمسند قدم", "2400,1050,800|tt@0,1028,0/2400,44!,800 soft k4|lp@1120,503,0/60!,1006,700 soft k4 ~x|mr@0,220,260/2180,30!,30! cyl ~z|lx@0,900,0/2180,120!,30! soft k3", { ...oak }],
  ["mt-flip", "Folding training table on wheels", "طاولة تدريب قابلة للطي بعجل", "1600,740,700|tt@0,727,0/1600,26!,700 soft k8|mg@640,390,0/50!,640,34! soft k6 ~x|mq@640,75,0/50!,34!,640 soft k6 ~x|mr@0,660,0/1240,40!,30! soft k6|ma@640,31,290/26!,62!,62! cyl a0 ~xz", { top: raw("laminate-grey"), metal: raw("alu") }],
];
const media: Line[] = [
  ["tp-slat", "TV wall panel of upright slats with a shelf", "لوح تلفزيون شرائح برف", "2400,1500,280|bk@0,750,-126/2400,1500,18! box|fl@0,850,-104/28!,1300,26! soft k2 +44:54,0,0|be@0,110,0/2400,40!,280 soft k4", { ...oak, body: paint("#2c2a28"), accent: oil("oak-euro") }, WALL(300)],
  ["tp-stone", "Stone TV panel with lit edges", "لوح تلفزيون رخام بإضاءة", "2000,1300,90|bk@0,650,-30/1800,1160,30! box|tp@0,650,20/2000,1300,20! soft k2|a@0,1236,-8/1800,8!,14! box $600,60|a@0,64,-8/1800,8!,14! box $600,60", { ...nut, top: raw("marble-dark") }, WALL(500)],
  ["tp-frame", "TV framed like a picture", "إطار تلفزيون كلوحة", "1560,960,70|gp@0,480,-4/1440,830,30! box|bf@0,930,0/1560,60!,70! soft k6|bf@0,30,0/1560,60!,70! soft k6|bf@750,480,0/60!,840,70! soft k6 ~x", { ...nut, glass: raw("glass-black") }, WALL(850)],
  ["tp-swivel", "Swivelling TV panel on a pole", "لوح تلفزيون دوار على عمود", "1300,1700,420|mo@0,850,0/60!,1700,60! cyl|mq@0,12,0/420,24!,420 cyl a1|bp@0,1150,44/1300,780,30! soft k6|be@0,640,119/700,24!,176 soft k4", { ...nut, metal: raw("steel") }],
  ["tp-asym", "TV panel with side shelves", "لوح تلفزيون بأرفف جانبية", "2800,1700,320|bk@-300,900,-140/2000,1400,24! box|be@-156,170,0/2288,50!,320 soft k3|bi@1000,850,-30/24!,1700,260 soft k2|bi@1388,850,-30/24!,1700,260 soft k2|be@1194,850,-30/364,22!,250 box +5:0,410,0|bk@1194,850,-156/388,1700,8! box", { ...nut, accent: oil("walnut") }, WALL(250)],
];
const display: Line[] = [
  ["ds-tower", "Round glass display tower", "فاترينة زجاج دائرية", "450,1800,450|bq@0,60,0/450,120,450 cyl a1|tt@0,1780,0/450,40!,450 cyl a1|gp@0,940,0/430,1640,430 loft o 0:100! 100:100!|ge@0,900,0/400,8!,400 cyl a1 +3:0,400,0|mo@0,308,0/14!,376,14! cyl|mo@0,700,0/14!,392,14! cyl|mo@0,1100,0/14!,392,14! cyl|mo@0,1532,0/14!,456,14! cyl", { ...nut, metal: raw("brass") }],
  ["ds-vitrine", "Table showcase", "طاولة عرض بغطاء زجاج", "1100,900,600|lg@510,390,260/50!,780,50! taper k0.6 ~xz|bf@0,720,0/1060,120,560 soft k4|tt@0,786,0/1100,14!,600 soft k3|gp@0,843,296/1090,100,6! box ~z|gp@542,843,0/6!,100,586 box ~x|gd@0,896,0/1096,8!,598 box", { ...nut }],
  ["ds-corner", "Five-sided corner display cabinet", "فاترينة ركنية خماسية", "800,2000,800|bq@0,60,0/800,120,800 prof a1 0,0 100,0 100,45 45,100 0,100|tt@0,1980,0/800,40!,800 prof a1 0,0 100,0 100,45 45,100 0,100|ge@0,1020,0/760,8!,760 prof a1 0,0 100,0 100,45 45,100 0,100 +3:0,450,0|bk@0,1040,-392/800,1840,14! box|bk@-392,1040,0/14!,1840,770 box|gd@180,1040,180/600,1810,8! box ^0,45,0|gp@394,1040,-215/8!,1840,350 box|gp@-215,1040,394/350,1840,8! box", { ...nut }],
  ["ds-ladder", "Open display stand of staggered boxes", "ستاند عرض بصناديق متدرجة", "1000,1800,320|bi@-300,240,0/400,480,320 frame k20|bi@170,320,0/540,640,300 frame k20|bi@-250,740,0/500,520,300 frame k20|bi@230,900,0/460,520,320 frame k20|bi@-180,1250,0/440,500,320 frame k20|bi@240,1420,0/420,520,300 frame k20|bi@-220,1650,0/360,300,300 frame k20", { ...oak }],
];
export const fronts: Row[] = [...crafted("front-door", "wall", white, {}, [...doors, ...tall]), ...crafted("door-frame", "wall", oak, {}, frames), ...crafted("worktops", "kitchen", oak, {}, tops), ...crafted("bath-top", "bath", oak, {}, washtops), ...crafted("dressing-table", "bedroom", oak, {}, dressing), ...crafted("meeting-table", "office", oak, {}, meeting), ...crafted("tv-wall", "living", oak, {}, media), ...crafted("display-cabinet", "living", oak, {}, display)];
