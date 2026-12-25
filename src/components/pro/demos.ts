import type { L } from "@/lib/i18n";
import { restyleRoom, stock } from "./auto.ts";
import { backTo, footOf } from "./fit.ts";
import { template, type Looks, type Raw } from "./furniture.ts";
import { place, places } from "./glow.ts";
import type { Look } from "./materials.ts";
import { newPiece, sizeOf, turn, type Item, type Piece } from "./project.ts";
import { newOpening, newRoom, outline, wallsOf, type OpenKind, type Room } from "./room.ts";
import { styleOf } from "./styles.ts";
import { retop } from "./tops.ts";

/* Finished example rooms. They hold the same pieces as the library, so everything in them can be changed, cut and priced. Every size here is ours; no real home is shown. */
type Names = (l: L) => string;
export type Demo = { id: string; label: L; about: L; build: (names: Names) => { room: Room; items: Item[] } };
type Put = [tpl: string, raw?: Raw, looks?: Looks];

/** Sets pieces down at measured places. Distances along a wall start at its left end, seen from inside the room. */
class Set_ {
  items: Item[] = []; r: Room; names: Names;
  constructor(r: Room, names: Names) { this.r = r; this.names = names; }
  new([tpl, raw = {}, looks]: Put): Piece { const it = newPiece(this.items, tpl, this.names(template(tpl)!.label), raw, { ...template(tpl)!.looks, ...looks }); return { ...it, pos: [0, template(tpl)!.on === "ceiling" ? this.r.h - sizeOf(it)[1] : it.pos[1], 0] }; }
  add<T extends Item>(it: T): T { this.items.push(it); return it; }
  /** Beside one another along a wall, from `from` onwards. A number leaves a gap. */
  row(wall: number, from: number, list: (Put | number)[], up?: number): Piece[] {
    const w = wallsOf(this.r)[wall], out: Piece[] = []; let at = from;
    for (const x of list) { if (typeof x === "number") { at += x; continue; } const it = this.new(x), wide = sizeOf(it)[0], full = (it.raw.w as number | undefined) ?? (template(it.tpl)!.set.w as number | undefined) ?? wide; out.push(this.add(backTo({ ...it, pos: [0, up ?? it.pos[1], 0] }, w, at + full / 2) as Piece)); at += full; }
    return out;
  }
  at(x: number, z: number, turned: number, put: Put, up?: number): Piece { const it = this.new(put); return this.add({ ...it, pos: [x, up ?? it.pos[1], z], rot: [0, turned, 0] }); }
  /** On top of a piece, or in front of it, measured from its middle and turned with it. */
  by(host: Item, x: number, z: number, put: Put, up = 0, turned = 0): Piece { const q = turn([x, 0, z], [0, host.rot[1], 0]); return this.at(Math.round(host.pos[0] + q[0]), Math.round(host.pos[2] + q[2]), host.rot[1] + turned, put, up); }
  on(host: Item, x: number, z: number, put: Put, turned = 0): Piece { return this.by(host, x, z, put, footOf(host).hi, turned); }
  light(...ids: string[]) { for (const id of ids) this.items = place(this.items, places.find((p) => p.id === id)!).items; }
  spots(xs: number[], zs: number[], raw: Raw = {}) { for (const x of xs) for (const z of zs) this.at(x, z, 0, ["downlight", { beam: 60, ...raw }]); }
}
function space(type: string, style: string, w: number, d: number, h: number, open: [OpenKind, wall: number, at: number, set?: Partial<Room["open"][number]>][], more: Partial<Room> = {}, sky?: string): Room {
  let r: Room = restyleRoom({ ...newRoom(type), pts: outline("rect", w, d), h, open: [] }, styleOf(style)); r = { ...r, ...more, light: { ...r.light, ...(sky ? { preset: sky, lamps: true } : {}) } };
  for (const [kind, wall, at, set] of open) r = { ...r, open: [...r.open, { ...newOpening(r, kind, wall)!, at, ...set }] };
  return r;
}
const paint = (c: string): Look => ({ m: "mdf", f: "paint", c }), raw = (m: string, c?: string): Look => ({ m, f: "raw", ...(c ? { c } : {}) });
const walnut: Look = { m: "walnut-block", f: "matt" }, walnutSolid: Look = { m: "walnut", f: "oil" }, brass = raw("brass"), black = raw("steel");

/* ---------- Kitchen ---------- */
function kitchen(names: Names) {
  const s = new Set_(space("kitchen", "quiet", 5350, 5300, 2700, [["door", 2, 1000], ["window", 3, 3410, { w: 1400, h: 1050, sill: 1150 }], ["window", 1, 3100, { w: 1800, h: 1500, sill: 800 }]], { floor: raw("travertine"), walls: raw("plaster", "#ece5d9") }), names);
  const box: Looks = { body: { m: "melamine-white", f: "raw" }, back: paint("#e9e3d7"), metal: black, top: raw("quartz-vein") }, low: Looks = { ...box, front: paint("#b9b09f") }, high: Looks = { ...box, front: walnut }, grip: Raw = { handle: "profile" }, tall: Raw = { ...grip, h: 2200 }, up: Raw = { ...grip, h: 720, d: 350 };
  s.row(0, 0, [["kcorner", { ...grip, inside: "carousel" }, low], ["kcutlery", { ...grip, w: 800 }, low], ["khob", { ...grip, w: 600 }, low], ["kspice", { ...grip, w: 800 }, low], ["klarder", { ...tall, w: 400 }, high], ["kduo", tall, high], ["kfridge", tall, high], ["ktallinner", { ...tall, w: 600 }, high], ["kfiller", { w: 50, h: 2200 }, high]]);
  s.row(3, 1950, [["kpanel", {}, low], ["kinner", grip, low], ["kwaste", { ...grip, w: 450 }, low], ["ksink", { ...grip, w: 782 }, low], ["kdish", grip, low]]);
  s.row(0, 0, [["kwallcorner", { ...grip, h: 720 }, high], ["kwall", { ...up, w: 300, n: 1 }, high], ["kglass", { ...up, fill: "smoke" }, high], ["khood", up, high], ["kglass", { ...up, fill: "smoke" }, high]], 1480);
  s.items = retop([], s.items, s.items.map((i) => i.id)).map((i) => (i.kind === "piece" && i.tpl === "worktop" ? { ...i, looks: { top: raw("quartz-vein"), body: raw("quartz-vein") } } : i));
  const isle = s.at(350, 100, 180, ["island", { w: 2400, d: 650, cols: 4, handle: "profile", h: 900 }, { body: walnut, front: walnut, back: walnut, top: raw("quartz-vein") }]), bar = s.by(isle, 0, -550, ["kbar", { w: 2400, d: 450 }, { body: walnut, back: walnut, leg: walnut, top: raw("quartz-vein") }]);
  for (const x of [-750, 0, 750]) { s.by(bar, x, -430, ["barstool", {}, { body: walnutSolid, soft: raw("leather", "#8c6a4c") }]); s.by(isle, x, -230, ["globe", { h: 900, w: 240 }, { metal: brass }], 1800); }
  s.row(0, 1000, [["e-socket"], 300, ["e-usb"], 750, ["e-socket"], 250, ["e-usb"]], 1130); s.row(3, 2100, [["e-socket"]], 1130); s.row(0, 3750, [["e-cooker"]], 1130); s.on(isle, 900, 0, ["e-tower"]); s.row(2, 1650, [["e-switch"], 30, ["e-dimmer"]], 1100);
  s.on(isle, -500, 0, ["bowl"]); s.on(isle, 250, 40, ["vase"]);
  s.spots([-1500, 0, 1500], [-1200, 1700]); s.light("under", "glass", "plinth", "drawer");
  return { room: s.r, items: s.items };
}

/* ---------- Dressing room ---------- */
function dressing(names: Names) {
  const s = new Set_(space("dressing", "quiet", 4600, 4300, 2700, [["door", 2, 2300, { swing: "out" }]], { floor: { m: "oak-euro", f: "oil" } }, "hotel"), names), lining = paint("#d8cdbb"), wear: Looks = { body: walnut, front: walnut, metal: brass, back: lining, inner: lining }, tall: Raw = { h: 2400, d: 600, handle: "none", tone: "4000" }, glass: Raw = { ...tall, frame: "champagne", fill: "bronze" };
  const corners = [0, 1].map((j) => { const it = s.new(["robecorner", { h: 2400, tone: "4000" }, wear]), w = wallsOf(s.r)[j]; return s.add(backTo(it, w, 550)); });
  const [middle] = s.row(0, 1100, [["dresscounter", { ...tall, w: 2400, d: 600, cols: 3, s2: 1000, b1: "shoes", b3: "shoes" }, wear]]);
  const right = s.row(1, 1100, [["robeglass", { ...glass, w: 1800, cols: 2, b1: "lift", b2: "trays" }, wear], ["shoewall", { ...tall, w: 900, d: 600, cols: 1, b1: "shoepull" }, wear]]);
  const left = s.row(3, 500, [["bagwall", { ...glass, w: 900, cols: 1 }, wear], ["robeglass", { ...glass, w: 1800, cols: 2, b1: "double", b2: "hangdraw" }, wear]]);
  const isle = s.at(0, 350, 90, ["jewelisland", { w: 1400, d: 700 }, { ...wear, back: walnut, top: raw("marble") }]); s.on(isle, 0, 0, ["tray"]); s.on(isle, -450, 0, ["vase"]);
  s.row(2, 250, [["mirror", { w: 900, h: 1900 }, { body: walnutSolid }]], 150); s.by(middle, 0, 560, ["pouf", { w: 420 }, { soft: raw("boucle", "#e3d8c4") }]);
  s.at(0, 350, 0, ["rug", { w: 2000, d: 2600 }]); s.row(2, 3050, [["e-switch"], 30, ["e-dimmer"]], 1100); s.row(2, 3500, [["e-usb"]], 300);
  s.spots([-900, 900], [-700, 1300]); s.light("robe");
  return { room: s.r, items: stock(s.items, [...corners, ...right, ...left, middle].map((i) => i.id), s.r, names) };
}

/* ---------- Living room ---------- */
function living(names: Names) {
  const s = new Set_(space("living", "contemporary", 6400, 5400, 2800, [["door", 3, 900], ["balcony", 1, 3100, { w: 2400 }]], { accent: null, walls: raw("plaster", "#e4ddd1"), floor: { m: "oak-euro", f: "oil" } }, "evening"), names), wood: Looks = { body: walnut, front: walnut, top: walnut, metal: black, back: paint("#2a2521"), inner: walnut };
  const [wall] = s.row(0, 480, [["tvwalldark", { w: 5000, h: 2800, tower: "both", tw: 700, mid: 2200, low: 320, up: 260, n: 4, lunder: true }, { ...wood, top: raw("marble-dark") }]]);
  s.by(wall, 0, 0, ["tvset", { w: 1450 }], 1000); const tv = s.items[s.items.length - 1] as Piece, back = Math.max(...footOf(wall).pts.map((p) => p[1])); s.items[s.items.length - 1] = { ...tv, pos: [tv.pos[0], tv.pos[1], back] };
  const sofa = s.at(150, 600, 180, ["sectional", { w: 3000, d: 1700 }, { soft: raw("linen", "#c9bfae"), accent: raw("velvet", "#7a4f35") }]);
  s.by(sofa, 0, 1050, ["rug", { w: 3600, d: 2600 }]); const table = s.by(sofa, -350, 1300, ["coffeestone", { w: 1200, d: 700 }, { body: walnut, top: raw("marble-dark") }]); s.on(table, -250, 0, ["tray"]); s.on(table, 300, 0, ["stack"]);
  const book = s.row(2, 900, [["litshelf", { w: 2700, h: 2300, cols: 4, lshelf: true }, wood]])[0]; s.row(2, 4100, [["console", { w: 1300 }, { body: walnutSolid, metal: brass }]]);
  s.row(3, 1900, [["club", {}, { soft: raw("leather", "#8c5a38") }]]); s.row(3, 2900, [["floorlamp", { shade: "drum" }]]); s.at(2740, -1950, 0, ["olive"]); s.row(1, 1600, [["curtain", { w: 3000, h: 2700 }]]);
  s.row(0, 2480, [["e-data"], 60, ["e-socket"], 60, ["e-socket"]], 1050); s.row(3, 1500, [["e-switch"], 30, ["e-dimmer"]], 1100); s.at(300, 1300, 0, ["e-floorbox"]);
  s.spots([-2000, 0, 2000], [-900, 1500]);
  return { room: s.r, items: stock(s.items, [book.id], s.r, names) };
}

/* ---------- Bedroom ---------- */
function bedroom(names: Names) {
  const s = new Set_(space("master", "quiet", 6000, 5000, 2800, [["door", 2, 900], ["balcony", 1, 2700, { w: 2200 }]], { floor: { m: "walnut", f: "matt" }, walls: raw("plaster", "#e7dfd1"), accent: null }, "evening"), names), wood: Looks = { body: walnut, front: walnut, metal: brass };
  const [wall] = s.row(0, 900, [["headwall", { w: 4200, h: 1300, bed: 2000, sw: 600, skin: "pads", side: "flute", lhalo: true, lunder: true }, { ...wood, top: walnut, soft: raw("boucle", "#ddd2bf") }]]), front = -2500 + 110; // the padded wall stands 110 mm off the room wall
  const bed = s.new(["padbed", { w: 1800, d: 2000, h: 1050, lbed: true }, { body: walnutSolid, soft: raw("boucle", "#e6dccb"), back: raw("velvet", "#8b7a63") }]); s.add({ ...bed, pos: [wall.pos[0], 0, front + sizeOf(bed)[2] / 2 + 20], rot: [0, 0, 0] });
  s.by(wall, 0, 1700, ["rug", { w: 3400, d: 2400 }]); s.by(wall, 0, 2700, ["bench", { w: 1500, slats: 1 }, { body: walnutSolid }]);
  for (const x of [-1330, 1330]) s.at(wall.pos[0] + x, -2150, 0, ["globe", { h: 1500, w: 200 }, { metal: brass }]);
  s.row(3, 300, [["robeglass", { w: 3600, h: 2600, cols: 4, handle: "none", frame: "alu", fill: "smoke", b1: "double", b2: "hangdraw", b3: "trays", b4: "lift" }, wood]]);
  const desk = s.row(2, 2500, [["dressing", { w: 1300 }, { body: walnutSolid, metal: brass }]])[0]; s.row(2, 2800, [["mirror", { w: 700, h: 1000, lhalo: true }, { body: walnutSolid }]], 1000); s.by(desk, 0, 560, ["pouf", { w: 420 }]); s.on(desk, -430, 0, ["tray", { w: 260 }]);
  s.row(1, 1250, [["curtain", { w: 2900, h: 2700 }]]); s.row(1, 200, [["fig"]]);
  s.row(0, 1700, [["e-usb"]], 700); s.row(0, 4150, [["e-usb"]], 700); s.row(2, 3950, [["e-socket"]], 900); s.row(2, 1500, [["e-switch"], 30, ["e-dimmer"]], 1100);
  s.spots([-1400, 1400], [-500, 1500]); s.light("robe");
  return { room: s.r, items: stock(s.items, s.items.filter((i) => i.kind === "piece" && i.tpl === "robeglass").map((i) => i.id), s.r, names) };
}

/* ---------- Office ---------- */
function office(names: Names) {
  const s = new Set_(space("work", "contemporary", 8000, 6300, 3000, [["door", 2, 1000], ["window", 1, 2800, { w: 2600, h: 1600, sill: 850 }]], { floor: raw("concrete"), accent: null, walls: raw("plaster", "#e8e4dc") }), names), oak: Look = { m: "oak-block", f: "matt" }, wood: Looks = { body: oak, front: oak, top: oak, metal: black };
  const row = s.at(1500, -300, 0, ["deskrow4", { w: 3200, d: 1600, n: 2, box: 2, tray: true }, { ...wood, soft: raw("wool", "#6f7f78") }]);
  for (const [x, z, a] of [[-800, -1, 0], [800, -1, 0], [-800, 1, 180], [800, 1, 180]] as const) { s.by(row, x, z * 1080, ["armchair", {}, { body: black, soft: raw("wool", "#4b5552") }], 0, a); s.by(row, x, z * 420, ["monitor"], 740, z < 0 ? 180 : 0); }
  s.by(row, -350, 560, ["e-pad"], 740); s.by(row, 1250, -560, ["e-pad"], 740);
  const [wall] = s.row(0, 300, [["execwall", { w: 2600, h: 2500, cols: 5 }, wood]]), desk = s.by(wall, 0, 1500, ["execdesk", { w: 2000 }, { body: walnut, top: walnut }]); s.by(desk, 0, -700, ["armchair", {}, { body: walnutSolid, soft: raw("leather", "#5b3d2a") }]); s.on(desk, -400, 0, ["laptop"], 180); s.on(desk, 550, 100, ["tablelamp"]); s.on(desk, 900, -300, ["e-gromm"]); s.by(desk, 0, 900, ["club", { w: 760 }, { soft: raw("wool", "#8a8577") }], 0, 180);
  s.row(0, 3400, [["files"], ["files"], ["mediacab", { w: 700 }, wood]]); s.row(2, 2300, [["lockers", { w: 2000, cols: 5 }, { body: oak, front: paint("#7f8b7f") }]]); s.row(3, 1150, [["credenza", { w: 1800 }, wood]]); s.row(2, 4600, [["pinboard", { w: 1500 }]]);
  s.at(1500, -300, 0, ["e-floorbox"]); s.at(desk.pos[0] + 700, desk.pos[2], 0, ["e-floorbox"]); s.row(0, 5900, [["e-data"], 60, ["e-socket"], 60, ["e-socket"]], 300); s.row(2, 1600, [["e-switch"], 30, ["e-dimmer"]], 1100); s.at(0, 300, 0, ["e-motion"]);
  for (const x of [700, 2300]) s.at(x, -300, 0, ["linear", { w: 1500, drop: 900 }]); for (const x of [-2600, 0, 2600]) s.at(x, 1700, 0, ["ledpanel"]); s.at(3650, -2750, 0, ["snake"]);
  s.at(-1700, 1900, 0, ["pedestal", { w: 1000 }, { ...wood, leg: black }]); s.at(-1700, 1900, 0, ["roundrug", { w: 2400 }]); s.by(desk, 0, 0, ["rug", { w: 3000, d: 2200 }]); s.at(-3450, 2600, 0, ["fig"]); s.row(3, 3050, [["slat", { w: 1500, h: 2600 }, { body: oak }]]);
  for (const [x, z, a] of [[0, -680, 0], [0, 680, 180], [-680, 0, 90], [680, 0, 270]]) s.at(-1700 + x, 1900 + z, a, ["shellchair", {}, { soft: raw("wool", "#6f7f78") }]);
 
  return { room: s.r, items: stock(s.items, [], s.r, names) };
}

export const demos: Demo[] = [
  { id: "kitchen", label: { en: "Luxury kitchen", ar: "مطبخ فاخر" }, about: { en: "L-shaped with an island, built-in appliances, organisers and light in every cabinet", ar: "على شكل L مع جزيرة وأجهزة مدمجة ومنظمات وإضاءة في كل وحدة" }, build: kitchen },
  { id: "dressing", label: { en: "Dressing room", ar: "غرفة ملابس" }, about: { en: "Three walls with glass doors, shoe racks, pull-down rails, trays and an island", ar: "ثلاثة جدران بأبواب زجاج وأرفف أحذية ومواسير تنزل وصواني وجزيرة" }, build: dressing },
  { id: "living", label: { en: "Living room", ar: "غرفة معيشة" }, about: { en: "TV wall with hidden cables, floating cabinets, slats and lit shelves", ar: "حائط تلفزيون بكابلات مخفية ووحدات معلقة وشرائح وأرفف مضاءة" }, build: living },
  { id: "bedroom", label: { en: "Main bedroom", ar: "غرفة نوم رئيسية" }, about: { en: "Padded bed wall, hanging nightstands, glass wardrobe and a dressing table", ar: "حائط سرير منجد وكومودينو معلق ودولاب زجاج وتسريحة" }, build: bedroom },
  { id: "office", label: { en: "Office", ar: "مكتب" }, about: { en: "Desks for five with cable trays, chargers, sockets and storage", ar: "مكاتب لخمسة بحوامل كابلات وشواحن وبرايز وتخزين" }, build: office },
];
