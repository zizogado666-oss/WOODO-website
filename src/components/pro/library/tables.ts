import type { Looks } from "../kit.ts";
import type { Row } from "../more.ts";
import { feet, type Feet } from "./feet.ts";
import { crafted, oil, paint, raw, type Line } from "./say.ts";

/* Tables: a top, what carries it, and what lies between the two. */
const n = (v: number) => Math.round(v * 10) / 10;
export const LIVE = "prof a1 0,6 ~8,2,18,6 ~30,11,42,5 ~54,-1,66,5 ~80,10,90,3 100,7 100,94 ~88,100,78,94 ~64,88,52,96 ~38,103,26,95 ~12,89,0,95";
const BOAT = "prof a1 3,8 ~50,-8,97,8 ~103,50,97,92 ~50,108,3,92 ~-3,50,3,8", GUITAR = "prof a1 0,30 ~4,0,30,2 ~50,4,64,14 ~84,24,96,6 100,40 ~100,100,72,98 ~50,97,36,88 ~14,74,4,90 0,60", KIDNEY = "prof a1 2,40 ~4,2,30,1 ~50,0,72,3 ~100,8,98,50 ~98,100,72,98 ~56,95,50,80 ~40,60,28,84 ~4,92,2,40";
/** The top: an outline and how its edge is worked. */
function top(kind: string, w: number, h: number, d: number, T: number): string {
  const FIX = T > 100 ? "" : "!", [out, edge = "flat"] = kind.split("/"), half = out === "m" ? 2 : 1, at = `0,${n(h - T / 2)},${half > 1 ? n(-d / 2) : 0}/${n(w)},${T}${FIX},${n(d * half)}`, named: Record<string, string> = { boat: BOAT, live: LIVE, guitar: GUITAR, kidney: KIDNEY };
  if (named[out]) return `|tt@${at} ${named[out]}`;
  if (edge === "knife") return `|tt@${at} loft ${out} 0:88! 52:99.6! 60:100! 100:100!`;
  if (edge === "bull") return `|tt@${at} loft ${out} 0:96.6! 10:98.4 30:99.7 50:100 70:99.7 90:98.4 100:96.6!`;
  if (edge === "ogee") return `|tt@${at} loft ${out} 0:95! 30:95.4 52:97.6 66:99.6! 70:98.8! 100:100!`;
  if (edge === "tray") return `|tt@${at} loft ${out} 0:94! 40:100! 100:100! 100:97.4! 46:96.6! 44:0!`;
  if (edge === "dish") return `|tt@${at} loft ${out} 0:90! 60:99 100:100! 100:98.6! 64:92 46:0!`;
  if (edge === "glass") return `|gt@${at} loft ${out} 0:99.4! 8:100! 92:100! 100:99.4!`;
  if (edge === "stone") return `|tt@0,${n(h - T / 2)},0/${n(w)},${T}${FIX},${n(d)} loft ${out} 0:98! 14:99.4 50:100 86:99.4 100:98!`;
  if (edge === "drop") return `|tt@${at} loft ${out} 0:100! 100:100! 100:98! 96:97.6!|tf@0,${n(h - T - 30)},0/${n(w * 0.96)},60!,${n(d * 0.96)} loft ${out} 0:100! 100:100! 100:96! 0:96!`;
  if (edge === "leaf") return `|tt@${n(w / 4 + 126)},${n(h - T / 2)},0/${n(w / 2 - 252)},${T}${FIX},${n(d)} soft k4 ~x|tt@0,${n(h - T / 2)},0/500,${T}${FIX},${n(d)} soft k4`;
  if (edge === "plank") return `|tl@0,${n(h - T / 2)},0/${n(w - 180)},${T}${FIX},${n(d / 6 - 2)} soft k2 +6:0,0,${n(d / 6)}|te@${n(w / 2 - 45)},${n(h - T / 2)},0/88!,${T}${FIX},${n(d)} soft k2 ~x`;
  if (edge === "slat") return `|tl@0,${n(h - T / 2)},0/${n(w)},${T}${FIX},${n(d / 9 - 14)} soft k4 +9:0,0,${n(d / 9)}|tr@${n(w * 0.36)},${n(h - T - 14)},0/50!,28!,${n(d - 60)} soft k3 ~x`;
  if (edge === "frame") return `|tf@0,${n(h - T / 2)},${n(d / 2 - 35)}/${n(w)},${T}${FIX},70! soft k3 ~z|tf@${n(w / 2 - 35)},${n(h - T / 2)},0/70!,${T}${FIX},${n(d - 140)} soft k3 ~x|gt@0,${n(h - T / 2 + 2)},0/${n(w - 140)},${n(T * 0.4)}!,${n(d - 140)} box`;
  if (edge === "two") return `|tt@0,${n(h - T / 2)},${n(-d * 0.25)}/${n(w)},${T}${FIX},${n(d / 2 - 4)} loft ${out} 0:99! 5:100! 95:100! 100:99!|tt@0,${n(h - T / 2)},${n(d * 0.25)}/${n(w)},${T}${FIX},${n(d / 2 - 4)} loft ${out} 0:99! 5:100! 95:100! 100:99!`;
  if (edge === "water") return `|tt@${at} soft k3|tp@${n(w / 2 - T / 2)},${n((h - T) / 2)},0/${T}!,${n(h - T)},${n(d)} soft k3 ~x`;
  if (edge === "drum") return `|tt@${at} loft w${Math.round((Math.PI * w) / 40)},4 0:98! 100:98!|tt@0,${n(h + 9)},0/${n(w)},18!,${n(d)} loft ${out} 0:99! 20:100! 80:100! 100:99!`;
  return `|tt@${at} loft ${out} 0:99.2! 5:100! 95:100! 100:99.2!`;
}
/** Rails under the top that hold the legs together. */
const apron = (w: number, d: number, h: number, a: number, by: number, t: number, drawers = 0): string => { const X = w / 2 - by - t / 2, Z = d / 2 - by - t / 2; return `|lr@0,${n(h - a / 2)},${n(-Z)}/${n(2 * X - t)},${a}!,20! soft k2${drawers ? "" : " ~z"}|lr@${n(X)},${n(h - a / 2)},0/20!,${a}!,${n(2 * Z - t)} soft k2 ~x${drawers ? Array.from({ length: drawers }, (_, i) => { const W = (2 * X - t) / drawers, x = -X + t / 2 + W * (i + 0.5); return `|fw@${n(x)},${n(h - a / 2)},${n(Z)}/${n(W - 6)},${a - 6}!,20! soft k3|mh@${n(x)},${n(h - a / 2)},${n(Z + 22)}/24!,24!,24! turn a2 60,0! 60,30 100,62 80,100! 0,100`; }).join("") : ""}`; };
type T = [id: string, en: string, ar: string, w: number, h: number, d: number, top: string, thick: number, feet: Feet | "", t: number, by: number, more?: { a?: number; dr?: number; add?: string; looks?: Looks }];
const lines = (of: T[]): Line[] => of.map(([id, en, ar, w, h, d, tp, T, f, t, by, m = {}]) => { const H = h - T; return [id, en, ar, `${w},${h},${d}${f ? feet[f](w, d, H, t, by) : ""}${m.a ? apron(w, d, H, m.a, by, t, m.dr) : ""}${T < 1 ? "" : top(tp, w, h, d, T)}${m.add ? `|${m.add}` : ""}`, m.looks]; });
const W = (m: string, metal = "steel"): Looks => ({ body: oil(m), top: oil(m), leg: oil(m), front: oil(m), metal: raw(metal), glass: raw("glass") });
const oak = W("oak-euro"), nut = W("walnut"), ash = W("ash"), dark: Looks = { ...W("oak-euro"), leg: { m: "oak-euro", f: "paint", c: "#24211f" }, top: { m: "oak-euro", f: "paint", c: "#24211f" } }, stone = (m: string, leg = oil("walnut"), metal = "brass"): Looks => ({ ...W("walnut", metal), top: { m, f: "raw" }, leg }), white: Looks = { ...W("oak-euro"), leg: paint("#efece4"), top: paint("#efece4") };

const PICNIC = "lg@620,360,0/44!,900,90! soft k4 ^38,0,0 ~x|lg@574,360,0/44!,900,90! soft k4 ^-38,0,0 ~x|lx@620,366,0/44!,90!,1470 soft k4 ~x|tl@0,430,600/1800,38!,130! soft k4 ~z|tl@0,430,735/1800,38!,120! soft k4 ~z", BOXES = "bi@500,186,0/24!,372,560 box ~x|bi@0,186,0/24!,372,560 box|be@0,24,0/1000,24!,560 box|be@250,190,0/476,18!,540 box ~x";
const dining: T[] = [
  ["td-knife", "Dining table with a thin bevelled top", "طاولة سفرة بسطح مشطوف رفيع", 2000, 750, 950, "r40/knife", 32, "peg", 58, 60, { looks: oak }],
  ["td-super", "Soft-cornered dining table", "طاولة سفرة بأركان ناعمة", 2000, 750, 1050, "s4/bull", 34, "stout", 78, 130, { looks: nut }],
  ["td-boat", "Boat-shaped dining table", "طاولة سفرة شكل مركب", 2400, 750, 1100, "boat", 34, "trestle", 90, 420, { looks: nut }],
  ["td-live", "Natural-edge dining table", "طاولة سفرة بحافة طبيعية", 2200, 750, 950, "live", 50, "bars", 0, 220, { looks: nut }],
  ["td-plank", "Farmhouse table with end boards", "طاولة ريفية بألواح طرفية", 2200, 760, 950, "r4/plank", 44, "turned", 95, 50, { a: 110, looks: oak }],
  ["td-trestle", "Monastery trestle table", "طاولة دير بحوامل", 2400, 760, 950, "r6/flat", 48, "trestle", 110, 330, { looks: oak }],
  ["td-cross", "Table with crossed ends", "طاولة بأرجل متقاطعة", 2200, 750, 950, "r4/plank", 40, "cross", 80, 240, { looks: oak }],
  ["td-aframe", "A-frame dining table", "طاولة سفرة بأرجل حرف A", 2200, 750, 950, "r12/flat", 40, "aframe", 60, 300, { looks: ash }],
  ["td-arch", "Table on two arches", "طاولة على قوسين", 2200, 750, 1000, "r60/flat", 40, "arch", 90, 340, { looks: oak }],
  ["td-wave", "Table on two waves", "طاولة على موجتين", 2200, 750, 1000, "s4/bull", 40, "wave", 80, 360, { looks: nut }],
  ["td-halves", "Table on two half-rounds", "طاولة على نصفي دائرة", 2400, 750, 1050, "s4/flat", 40, "halves", 0, 330, { looks: oak }],
  ["td-posts", "Table on two fluted drums", "طاولة على أسطوانتين مضلعتين", 2400, 750, 1100, "o/knife", 40, "posts", 0, 380, { looks: nut }],
  ["td-water", "Waterfall dining table", "طاولة سفرة شلال", 2000, 750, 950, "r4/water", 50, "", 0, 0, { looks: nut }],
  ["td-drum", "Round table on a fluted drum", "طاولة مستديرة على أسطوانة مضلعة", 1300, 750, 1300, "o/knife", 36, "drum", 0, 0, { looks: oak }],
  ["td-tulip", "Tulip table", "طاولة توليب", 1200, 740, 1200, "o/knife", 26, "tulip", 0, 0, { looks: { ...stone("marble"), metal: raw("coat-white") } }],
  ["td-cone", "Round table on a cone", "طاولة مستديرة على مخروط", 1300, 750, 1300, "o/bull", 40, "cone1", 0, 0, { looks: dark }],
  ["td-funnel", "Round table on a funnel", "طاولة مستديرة على قمع", 1400, 750, 1400, "o/flat", 30, "funnel", 0, 0, { looks: stone("travertine", { m: "travertine", f: "raw" }) }],
  ["td-hour", "Hourglass dining table", "طاولة ساعة رملية", 1300, 750, 1300, "o/flat", 34, "hourglass", 0, 0, { looks: nut }],
  ["td-spheres", "Round table on three spheres", "طاولة على ثلاث كرات", 1300, 750, 1300, "o/bull", 44, "spheres", 0, 0, { looks: nut }],
  ["td-planks", "Round table on crossed planks", "طاولة على لوحين متقاطعين", 1300, 750, 1300, "o/bull", 34, "planks", 46, 0, { looks: oak }],
  ["td-spider", "Round table with sprung legs", "طاولة بأرجل نابضة", 1250, 750, 1250, "o/knife", 32, "spider", 44, 0, { looks: nut }],
  ["td-claw", "Pedestal table on three feet", "طاولة بعمود وثلاث أقدام", 1200, 750, 1200, "o/ogee", 34, "tripod", 80, 0, { looks: W("mahogany") }],
  ["td-cage", "Round table on a wire drum", "طاولة على أسطوانة أسلاك", 1200, 750, 1200, "o/glass", 12, "cage", 0, 0, { looks: W("oak-euro", "brass") }],
  ["td-basket", "Glass table on a woven wire base", "طاولة زجاج على قاعدة أسلاك مجدولة", 1300, 740, 1300, "o/glass", 14, "basket", 0, 0, { looks: W("oak-euro", "chrome") }],
  ["td-oct", "Eight-sided dining table", "طاولة مثمنة", 1300, 750, 1300, "g8/ogee", 36, "planks", 60, 0, { looks: oak }],
  ["td-stack", "Table on turned slabs", "طاولة على كتل مدورة", 1300, 750, 1300, "o/flat", 40, "stack", 0, 0, { looks: dark }],
  ["td-frame", "Glass-top table in a wooden frame", "طاولة بسطح زجاج في إطار خشب", 1800, 750, 950, "r4/frame", 34, "taper", 60, 0, { looks: nut }],
  ["td-sled", "Dining table on tube runners", "طاولة على مواسير زلاجة", 2000, 750, 950, "r8/flat", 28, "sled", 0, 220, { looks: oak }],
  ["td-hairpin", "Dining table on hairpin legs", "طاولة بأرجل دبوس", 1800, 750, 900, "r4/flat", 40, "hairpin", 0, 60, { looks: oak }],
  ["td-half", "Half-round wall table", "طاولة حائط نصف دائرة", 1200, 750, 600, "m/bull", 30, "", 0, 0, { looks: ash, add: "lg@330,360,-190/44!,720,44! loft o 0:60! 100:100! ~x|lg@0,360,190/44!,720,44! loft o 0:60! 100:100!|lr@0,670,-190/620,80!,20! soft k2|lr@0,670,-4/20!,80!,360 soft k2" }],
  ["td-drop", "Drop-leaf table", "طاولة بأجنحة قابلة للطي", 1500, 750, 900, "r20/flat", 24, "turned", 60, 50, { a: 100, looks: W("cherry"), add: "tp@-764,580,0/22!,300,860 loft r20 0:100! 100:100!" }],
  ["td-extend", "Extending table with a centre leaf", "طاولة قابلة للتمديد", 2200, 750, 950, "r8/leaf", 28, "taper", 74, 24, { a: 90, looks: oak, add: "lr@0,705,0/1500,34!,60! box" }],
  ["td-lazy", "Round table with a turning tray", "طاولة بصينية دوارة", 1500, 750, 1500, "o/bull", 38, "column", 0, 0, { looks: nut, add: "mv@0,760,0/300,20!,300 cyl|tt@0,782,0/700,24!,700 loft o 0:92! 40:100! 100:100!" }],
  ["td-rock", "Oval table on two boulders", "طاولة بيضاوية على صخرتين", 2200, 740, 1100, "s2.6/stone", 30, "", 0, 0, { looks: stone("quartz-white", { m: "travertine", f: "raw" }), add: "lq@-560,355,0/560,710,480 loft b4 0:92! 40:100,96,2 100:78,86,-3!|lq@560,355,0/520,710,520 loft b7 0:94! 50:88,96,-4 100:82,80,4!" }],
  ["td-picnic", "Picnic table with benches", "طاولة نزهة بمقاعد", 1800, 750, 1500, "r3/slat", 38, "", 0, 0, { looks: W("larch"), add: PICNIC }],
];
const coffee: T[] = [
  ["tc-pebble", "Pebble coffee table", "طاولة وسط حصاة", 1100, 360, 760, "b2/bull", 40, "stout", 70, 190, { looks: nut }],
  ["tc-pebble2", "Pebble coffee table, tall and narrow", "طاولة وسط حصاة رفيعة", 800, 420, 560, "b6/knife", 34, "peg", 46, 130, { looks: oak }],
  ["tc-kidney", "Kidney coffee table", "طاولة وسط كلوية", 1300, 380, 700, "kidney", 30, "", 0, 0, { looks: nut, add: "lg@-430,174,-60/44!,360,44! loft o 0:56! 100:100! ^4,0,-9|lg@470,174,-40/44!,360,44! loft o 0:56! 100:100! ^4,0,9|lg@280,174,170/44!,360,44! loft o 0:56! 100:100! ^-7,0,4" }],
  ["tc-guitar", "Free-form coffee table", "طاولة وسط حرة الشكل", 1300, 380, 800, "guitar", 28, "", 0, 0, { looks: { ...nut, top: raw("glass") }, add: "lp@-200,176,0/560,352,46! prof a2 0,0 70,0 ~100,20,88,60 100,100 60,100 ~70,40,30,30 ~0,26,0,0 ^0,24,0|lp@200,176,40/560,352,46! prof a2 100,0 30,0 ~0,20,12,60 0,100 40,100 ~30,40,70,30 ~100,26,100,0 ^0,-40,0" }],
  ["tc-tray", "Tray-top coffee table", "طاولة وسط بصينية", 800, 400, 800, "o/tray", 50, "peg", 40, 130, { looks: ash }],
  ["tc-drum", "Fluted drum coffee table", "طاولة وسط أسطوانة مضلعة", 850, 360, 850, "o/drum", 342, "", 0, 0, { looks: oak }],
  ["tc-block", "Solid block coffee table", "طاولة وسط كتلة", 900, 330, 900, "r8/flat", 260, "plinth", 0, 70, { looks: { ...nut, leg: raw("steel") } }],
  ["tc-stump", "Tree-trunk coffee table", "طاولة جذع شجرة", 620, 380, 600, "b5/flat", 380, "", 0, 0, { looks: W("walnut") }],
  ["tc-arch", "Low arch coffee table", "طاولة وسط بقوس", 1200, 380, 600, "r8/flat", 40, "arch", 60, 40, { looks: oak }],
  ["tc-water", "Waterfall coffee table", "طاولة وسط شلال", 1200, 380, 600, "r4/water", 36, "", 0, 0, { looks: nut, add: "te@0,130,0/1128,24!,560 box" }],
  ["tc-cube", "Coffee table in a cube frame", "طاولة وسط بإطار مكعب", 900, 400, 900, "r2/glass", 12, "cube", 0, 6, { looks: W("oak-euro", "brass") }],
  ["tc-twolevel", "Coffee table with two heights", "طاولة وسط بارتفاعين", 1100, 420, 700, "o/flat", 0.1, "", 0, 0, { looks: nut, add: "tt@-160,405,-60/720,30!,560 loft s3 0:97! 50:100 100:97!|tt@230,295,90/640,30!,500 loft s3 0:97! 50:100 100:97!|lg@-400,195,-200/34!,390,34! cyl|lg@60,195,-240/34!,390,34! cyl|lg@-330,195,110/34!,390,34! cyl|lg@480,140,0/34!,280,34! cyl|lg@330,140,260/34!,280,34! cyl|lg@60,140,190/34!,280,34! cyl" }],
  ["tc-nest", "Nest of two round tables", "طاولتا وسط متداخلتان", 1150, 450, 800, "o/flat", 0.1, "", 0, 0, { looks: W("oak-euro"), add: "tt@-175,438,0/800,24!,800 loft o 0:98! 50:100 100:98!|mg@95,213,0/18!,426,18! cyl *3:30|tt@300,328,60/550,24!,550 loft o 0:98! 50:100 100:98!|mg@520,158,60/18!,316,18! cyl|mg@190,158,250/18!,316,18! cyl|mg@190,158,-130/18!,316,18! cyl|mg@-520,213,0/18!,426,18! cyl|mg@0,213,310/18!,426,18! cyl|mg@0,213,-310/18!,426,18! cyl" }],
  ["tc-lift", "Coffee table with a lifting top", "طاولة وسط بسطح يرتفع", 1100, 620, 600, "r4/flat", 24, "", 0, 0, { looks: oak, add: "bi@540,210,0/20!,420,600 box ~x|bp@0,210,-290/1060,420,20! box|bp@0,210,290/1060,420,20! box|be@0,60,0/1060,18!,560 box|mg@430,500,-60/14!,260,30! box ^38,0,0 ~x|mg@430,500,60/14!,260,30! box ^38,0,0 ~x" }],
  ["tc-storage", "Coffee table with open shelves", "طاولة وسط برفوف", 1100, 400, 600, "r4/flat", 28, "", 0, 0, { looks: nut, add: BOXES }],
  ["tc-chest", "Trunk coffee table", "صندوق طاولة وسط", 1000, 430, 560, "r12/flat", 70, "", 0, 0, { looks: { ...W("oak-euro", "brass") }, add: "lg@420,40,200/80!,80,80! turn 40,0! 70,6 100,46 78,86 40,92! 60,94! 60,100! 0,100 ~xz|bi@0,220,0/980,280,540 soft k6|ml@300,220,272/40!,280,4! box ~x|mh@0,300,276/90!,70!,12! soft k4" }],
  ["tc-cross", "Coffee table with crossed ends", "طاولة وسط بأرجل متقاطعة", 1100, 420, 600, "r4/slat", 26, "cross", 40, 110, { looks: W("teak") }],
  ["tc-hairpin", "Slab coffee table on hairpin legs", "طاولة لوح بأرجل دبوس", 1200, 400, 560, "live", 46, "hairpin", 0, 110, { looks: nut }],
  ["tc-spheres", "Coffee table on balls", "طاولة وسط على كرات", 1000, 350, 1000, "o/stone", 40, "spheres", 0, 0, { looks: stone("marble-green", oil("walnut")) }],
  ["tc-rock", "Stone top on a boulder", "سطح حجر على صخرة", 1000, 360, 1000, "b3/stone", 34, "rock", 0, 0, { looks: stone("travertine", { m: "travertine", f: "raw" }) }],
  ["tc-hex", "Six-sided coffee table", "طاولة وسط سداسية", 900, 380, 800, "g6/flat", 30, "funnel", 0, 0, { looks: oak }],
  ["tc-lobed", "Flower coffee table", "طاولة وسط زهرة", 900, 380, 900, "f6,18/bull", 36, "stout", 76, 210, { looks: white }],
  ["tc-dish", "Dished-top coffee table", "طاولة وسط بسطح مقعر", 900, 360, 900, "o/dish", 70, "cone", 90, 160, { looks: dark }],
  ["tc-glass3", "Glass top on three slabs", "سطح زجاج على ثلاثة ألواح", 1000, 380, 1000, "o/glass", 14, "", 0, 0, { looks: nut, add: "lp@200,183,0/420,366,60! soft k4 *3:30" }],
  ["tc-quad", "Coffee table in four parts", "طاولة وسط من أربعة أجزاء", 1000, 340, 1000, "r4/flat", 0.1, "", 0, 0, { looks: nut, add: "tt@252,154,252/490,308,490 soft k5|tt@-252,170,-252/490,340,490 soft k5|bt@-252,130,252/490,260,490 soft k5|bt@252,120,-252/490,240,490 soft k5" }],
  ["tc-ottoman", "Padded coffee table with a tray", "طاولة وسط منجدة بصينية", 1000, 420, 700, "r20/flat", 0.1, "", 0, 0, { looks: { ...oak, soft: { m: "linen", f: "raw" } }, add: "sc@0,265,0/1000,230,700 loft r60 0:96! 8:100 84:100 100:94!|lg@400,75,250/60!,150,60! loft o 0:70! 100:100! ~xz|tt@180,398,0/420,40!,560 loft r12 0:97! 100:100! 100:96! 30:95!" }],
  ["tc-wheel", "Cart-wheel coffee table", "طاولة وسط عجلة", 1000, 400, 1000, "o/glass", 10, "", 0, 0, { looks: oak, add: "bf@0,345,0/960,60!,960 loft o 0:100! 100:100! 100:88! 0:88!|bn@240,345,0/400,34!,46! soft k5 *8|bv@0,345,0/170,80!,170 loft o 0:92! 50:100 100:92!|lg@300,158,0/56!,316,56! soft k4 *4:45" }],
];
const side: T[] = [
  ["ts-c", "C-shaped sofa table", "طاولة حرف C للكنبة", 450, 640, 300, "r10/flat", 24, "", 0, 0, { looks: oak, add: "mg@0,308,140/420,616,24! path 12 0,100,50 0,0,50 100,0,50 k8|mg@0,308,-140/420,616,24! path 12 0,100,50 0,0,50 100,0,50 k8|mg@200,8,0/16!,16!,280 cyl a2|mg@-202,8,0/16!,16!,280 cyl a2" }],
  ["ts-spool", "Spool side table", "طاولة جانبية بكرة", 380, 520, 380, "o/flat", 40, "", 0, 0, { looks: nut, add: "lo@0,250,0/380,460,380 turn 100,0! 100,9! 34,10! 30,50 34,96! 60,100! 0,100" }],
  ["ts-mushroom", "Mushroom side table", "طاولة جانبية فطر", 420, 480, 420, "o/bull", 60, "", 0, 0, { looks: white, add: "lo@0,212,0/300,424,300 turn 66,0! 70,6 62,40 70,80 100,100! 0,100" }],
  ["ts-martini", "Drinks table on a stem", "طاولة مشروبات", 300, 560, 300, "o/tray", 26, "", 0, 0, { looks: { ...stone("marble-dark"), top: raw("brass") }, add: "mo@0,275,0/20!,530,20! cyl|mq@0,12,0/200,24!,200 loft o 0:100! 60:98! 100:30!|mb@0,300,0/44!,44!,44! ball" }],
  ["ts-cork", "Turned stool table", "طاولة مخروطة", 340, 460, 340, "o/flat", 0.1, "", 0, 0, { looks: W("acacia"), add: "bo@0,230,0/340,460,340 turn 88,0! 96,4 96,16 60,30! 60,34! 100,50 60,66! 60,70! 96,84 96,96 88,100! 0,100" }],
  ["ts-twist", "Twisted column table", "طاولة عمود ملتوٍ", 380, 560, 380, "r20/flat", 30, "", 0, 0, { looks: oak, add: "lo@0,265,0/300,530,300 loft r6 0:86,86,0,0,0! 25:86,86,0,0,22 50:86,86,0,0,45 75:86,86,0,0,67 100:86,86,0,0,90!" }],
  ["ts-stairs", "Stepped side table", "طاولة جانبية متدرجة", 420, 560, 420, "r6/flat", 0.1, "", 0, 0, { looks: nut, add: "bi@0,140,0/420,280,420 soft k4|bi@0,350,-70/420,140,280 soft k4|bi@0,490,-140/420,140,140 soft k4" }],
  ["ts-fold", "Folding tray table", "طاولة صينية قابلة للطي", 600, 620, 420, "r14/tray", 46, "", 0, 0, { looks: W("teak"), add: "lg@250,288,0/24!,680,34! soft k4 ^32,0,0 ~x|lg@222,288,0/24!,680,34! soft k4 ^-32,0,0 ~x|lx@0,288,0/470,22!,22! cyl a0|lx@0,40,160/480,22!,22! cyl a0 ~z" }],
  ["ts-petal", "Petal side table", "طاولة جانبية بتلات", 460, 520, 460, "f5,24/bull", 30, "tripod", 40, 0, { looks: W("cherry") }],
  ["ts-ladder", "Side table with three shelves", "طاولة جانبية بثلاثة أرفف", 420, 640, 420, "o/flat", 22, "", 0, 0, { looks: oak, add: "te@0,350,0/420,22!,420 loft o 0:100! 100:100!|te@0,80,0/420,22!,420 loft o 0:100! 100:100!|lg@176,310,0/28!,620,28! cyl *3:90" }],
  ["ts-drawer", "Side table with a drawer", "طاولة جانبية بدرج", 460, 560, 400, "r6/flat", 22, "peg", 34, 24, { a: 120, dr: 1, looks: oak }],
  ["ts-magazine", "Side table with a magazine sling", "طاولة جانبية بحمالة مجلات", 480, 540, 360, "r20/flat", 22, "", 0, 0, { looks: { ...nut, soft: { m: "leather", f: "raw" } }, add: "lg@216,260,0/20!,520,320 loft r8 0:100! 100:100! ~x|sc@0,150,0/412,220,260 prof a0 0,100 2,100 ~10,6,50,3 ~90,6,98,100 100,100 ~94,0,50,0 ~6,0,0,100" }],
  ["ts-cage", "Round side table on wire", "طاولة جانبية على أسلاك", 420, 500, 420, "o/flat", 20, "cage", 0, 0, { looks: { ...oak } }],
  ["ts-elephant", "Arched-foot stool table", "طاولة بأقدام مقوسة", 420, 440, 420, "o/bull", 60, "", 0, 0, { looks: W("iroko"), add: "lg@130,190,0/110,380,110 loft s3 0:100,100,10! 60:80,80,-4 100:110,110,-10! *3:90" }],
  ["ts-pull", "Wedge side table", "طاولة جانبية إسفين", 440, 520, 360, "r8/flat", 28, "", 0, 0, { looks: ash, add: "lp@0,246,0/420,492,300 prof a2 20,0 80,0 100,100 0,100 60,88 50,30" }],
  ["ts-disc", "Two discs on a rod", "قرصان على عمود", 420, 600, 420, "o/bull", 28, "", 0, 0, { looks: stone("terrazzo", oil("oak-euro"), "steel"), add: "mo@90,300,0/26!,600,26! cyl|tq@0,20,0/340,40!,340 loft o 0:98! 50:100 100:98!|te@60,330,0/260,20!,260 loft o 0:98! 50:100 100:98!" }],
];
const console_: T[] = [
  ["tk-half", "Half-moon console", "كونسول نصف قمر", 1000, 800, 380, "m/ogee", 28, "", 0, 0, { looks: W("mahogany"), add: "lg@430,386,-150/40!,772,40! loft r2 0:52! 88:100! 100:100! ~x|lg@210,386,110/40!,772,40! loft r2 0:52! 88:100! 100:100! ~x|lf@0,727,-178/920,90,690 loft m 0:100! 100:100!" }],
  ["tk-arch", "Console with three arches", "كونسول بثلاثة أقواس", 1400, 800, 360, "r4/flat", 40, "", 0, 0, { looks: white, add: "lp@0,380,0/1400,760,300 prof a2 0,0 5,0 5,50 ~5,84,19.5,84 ~34,84,34,50 34,0 36,0 36,50 ~36,84,50,84 ~64,84,64,50 64,0 66,0 66,50 ~66,84,80.5,84 ~95,84,95,50 95,0 100,0 100,100 0,100" }],
  ["tk-drums", "Console on two fluted posts", "كونسول على عمودين مضلعين", 1400, 780, 380, "s5/bull", 40, "posts", 0, 200, { looks: oak }],
  ["tk-loop", "Console on metal hoops", "كونسول على أطواق معدن", 1300, 780, 340, "r40/flat", 28, "", 0, 0, { looks: W("walnut", "brass"), add: "mg@-330,376,0/620,752,24! ring a2 k9|mg@330,376,0/620,752,24! ring a2 k9" }],
  ["tk-water", "Waterfall console", "كونسول شلال", 1300, 780, 340, "r4/water", 44, "", 0, 0, { looks: nut }],
  ["tk-x", "Console with crossed legs", "كونسول بأرجل متقاطعة", 1400, 800, 380, "r4/frame", 34, "", 0, 0, { looks: oak, add: "lg@0,383,140/70!,1430,30! soft k3 ^0,0,58 |lg@0,383,140/70!,1430,26! soft k3 ^0,0,-58|lg@0,383,-140/70!,1430,30! soft k3 ^0,0,58|lg@0,383,-140/70!,1430,26! soft k3 ^0,0,-58" }],
  ["tk-french", "Console on cabriole legs", "كونسول بأرجل كابريول", 1200, 820, 400, "s6/ogee", 28, "cabriole", 44, 10, { a: 110, looks: white }],
  ["tk-drawers", "Slim console with two drawers", "كونسول رفيع بدرجين", 1200, 800, 340, "r6/flat", 24, "taper", 42, 6, { a: 120, dr: 2, looks: W("cherry") }],
  ["tk-shelf", "Console with a basket shelf", "كونسول برف سلال", 1300, 800, 360, "r4/plank", 34, "turned", 62, 14, { a: 90, looks: oak, add: "le@0,160,0/1200,24!,300 soft k2" }],
  ["tk-rock", "Console on a boulder and a slab", "كونسول على صخرة ولوح", 1500, 780, 400, "r80/stone", 40, "", 0, 0, { looks: stone("travertine", { m: "travertine", f: "raw" }), add: "lq@-420,370,0/340,740,320 loft b3 0:94! 40:100 100:80!|lp@440,370,0/90!,740,340 loft r20 0:100! 100:100!" }],
  ["tk-ladder", "Steel console with two glass shelves", "كونسول معدن برفي زجاج", 1200, 800, 340, "r2/glass", 10, "cube", 0, 4, { looks: W("oak-euro", "brass"), add: "gs@0,260,0/1166,8!,306 box" }],
  ["tk-wall", "Wall-hung console with a drawer", "كونسول معلق بدرج", 1000, 220, 330, "r6/flat", 24, "", 0, 0, { looks: nut, add: "bi@0,100,0/1000,196,318 soft k3|fw@0,100,160/980,176,18! soft k3" }],
];
const desk: T[] = [
  ["tw-secret", "Writing desk with pigeonholes", "مكتب كتابة بخانات", 1200, 1000, 600, "r4/flat", 0.1, "", 0, 0, { looks: W("cherry"), add: "tt@0,738,0/1200,24!,600 soft k5|lg@555,363,255/46!,726,46! loft r2 0:52! 88:100! 100:100! ~xz|fw@-280,666,276/540,110!,20! soft k3|fw@280,666,276/540,110!,20! soft k3|bi@590,666,0/20!,120!,540 box ~x|bk@0,666,-276/1160,120!,20! box|bi@590,875,-190/18!,250,220 soft k2 ~x|be@0,991,-190/1200,18!,220 soft k2|be@0,870,-190/1160,14!,200 box|bi@0,806.5,-190/14!,113,200 box +5:236,0,0|bi@0,929.5,-190/14!,105,200 box +5:236,0,0" }],
  ["tw-roll", "Roll-top desk", "مكتب بغطاء دوار", 1300, 1150, 700, "r4/flat", 0.1, "", 0, 0, { looks: W("oak-euro"), add: "bi@-460,360,0/380,720,680 soft k4|bi@460,360,0/380,720,680 soft k4|fw@-460,130,344/360,200,20! soft k4|fw@-460,350,344/360,200,20! soft k4|fw@-460,570,344/360,200,20! soft k4|fw@460,130,344/360,200,20! soft k4|fw@460,350,344/360,200,20! soft k4|fw@460,570,344/360,200,20! soft k4|tt@0,735,0/1300,30!,700 soft k5|bp@0,945,-20/1260,390,640 prof a0 0,0 0,100 ~40,100,60,60 ~78,20,100,16 100,0|tt@0,1140,-240/1300,24!,220 soft k5" }],
  ["tw-kidney", "Kidney desk", "مكتب كلوي", 1500, 750, 760, "kidney", 30, "", 0, 0, { looks: nut, add: "bi@-520,360,-40/300,720,420 loft r120 0:100! 100:100!|bi@540,360,-10/260,720,460 loft r120 0:100! 100:100!" }],
  ["tw-asym", "Desk with one drawer block", "مكتب بوحدة أدراج واحدة", 1400, 750, 650, "r8/flat", 28, "", 0, 0, { looks: oak, add: "bi@470,430,0/420,584,600 soft k3|fw@470,240,306/400,180,18! soft k3|fw@470,430,306/400,180,18! soft k3|fw@470,620,306/400,180,18! soft k3|lg@320,69,240/40!,138,40! soft k3|lg@640,69,240/40!,138,40! soft k3|lg@320,69,-240/40!,138,40! soft k3|lg@640,69,-240/40!,138,40! soft k3|lg@-650,361,270/40!,722,40! soft k3 ~z|lr@-200,690,-280/900,60!,20! box" }],
  ["tw-wing", "Curved executive desk", "مكتب مدير منحنٍ", 2200, 760, 1000, "boat", 44, "", 0, 0, { looks: nut, add: "lp@-820,358,0/60!,716,760 soft k4|lp@820,358,0/60!,716,760 soft k4|bp@0,420,-280/1580,590,30! soft k3|bi@600,440,60/380,540,560 soft k3" }],
  ["tw-cantil", "Cantilevered desk", "مكتب كابولي", 1500, 750, 700, "r4/flat", 44, "", 0, 0, { looks: W("ash"), add: "lp@-700,353,0/100,706,700 soft k4|lq@-200,30,0/900,60!,700 soft k4|mo@590,388,-250/40!,690,40! cyl ^0,0,-24" }],
  ["tw-easel", "Drawing desk with a tilting top", "مكتب رسم بسطح مائل", 1200, 900, 750, "r4/flat", 0.1, "", 0, 0, { looks: W("beech"), add: "tt@0,770,0/1200,24!,760 soft k4 ^18,0,0|lg@520,360,0/44!,720,44! soft k3 ~x|lq@520,24,0/50!,48!,680 soft k5 ~x|lx@0,300,0/1000,70!,24! soft k3|br@0,668,372/1160,34!,20! soft k4" }],
  ["tw-ladder", "Leaning ladder desk", "مكتب سلم مائل", 800, 1800, 500, "r4/flat", 0.1, "", 0, 0, { looks: oak, add: "lg@385,900,-60/26!,1830,46! soft k3 ^11,0,0 ~x|tt@0,740,20/800,28!,460 soft k4|te@0,1130,-90/760,22!,260 soft k4|te@0,1420,-150/760,22!,200 soft k4|te@0,1690,-200/760,22!,160 soft k4" }],
  ["tw-wall", "Fold-down wall desk", "مكتب حائط قابل للطي", 900, 650, 560, "r4/flat", 0.1, "", 0, 0, { looks: oak, add: "bi@440,325,-180/20!,650,200 box ~x|be@0,640,-180/860,20!,200 box|be@0,10,-180/860,20!,200 box|be@0,330,-180/860,16!,190 box|bi@-140,485,-180/16!,300,190 box|tt@0,30,100/860,20!,360 soft k3|mg@427,170,20/6!,330,6! cyl ^-52,0,0 ~x" }],
  ["tw-trestle", "Trestle desk with a glass top", "مكتب زجاج على حوامل", 1600, 740, 750, "r8/glass", 12, "aframe", 40, 170, { looks: W("beech") }],
  ["tw-gate", "Sewing table with a folding wing", "طاولة خياطة بجناح", 1500, 760, 560, "r4/flat", 24, "", 0, 0, { looks: white, add: "bi@-500,368,0/480,736,540 soft k3|fd@-620,368,276/226,700,18! soft k3|fd@-386,368,276/226,700,18! soft k3|lp@640,368,0/24!,736,460 soft k3|mh@-520,420,292/14!,120!,14! cyl|mh@-486,420,292/14!,120!,14! cyl" }],
  ["tw-twin", "Desk for two, face to face", "مكتب لشخصين متقابلين", 1600, 750, 1400, "r6/two", 26, "bars", 0, 30, { looks: ash, add: "sp@0,960,0/1500,420,40! loft r20 0:100! 100:100!" }],
];
export const tables: Row[] = [...crafted("dining-table", "dining", oak, {}, lines(dining)), ...crafted("coffee-table", "living", oak, {}, lines(coffee)), ...crafted("side-table", "living", oak, {}, lines(side)), ...crafted("console", "hall", oak, {}, lines(console_)), ...crafted("desk", "office", oak, {}, lines(desk))].map((r) => (r[0] === "tk-wall" ? [r[0], r[1], r[2], r[3], r[4], r[5], r[6], { ...r[7], on: "wall", up: 700 }] : r[0] === "tw-wall" ? [r[0], r[1], r[2], r[3], r[4], r[5], r[6], { ...r[7], on: "wall", up: 720 }] : r));
