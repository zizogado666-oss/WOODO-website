import type { L } from "@/lib/i18n";
import { int, len, mm, mmAr, pick, yes, type Def, type Gen, type P, type Part, type V3, type Ware } from "./kit.ts";
import { Kit } from "./kit.ts";
import type { Look } from "./materials.ts";

/* Fitted lighting. A strip is a real part of its cabinet: a channel, a cover and light that falls on what is near it. Everything the electrician and the workshop need is counted from the same parts.
   Figures with `from` come from the maker's published sheets (quoted through a web search on 25 December 2026). The others are common figures nobody has confirmed, and the studio says so. */
export type Tape = { id: string; label: L; w: number; /** Lumens per metre. */ lm: number; volts: 12 | 24; colour: "white" | "tune" | "rgb"; /** Longest run fed from one end, mm. */ max: number; /** Can be shortened every … mm. */ cut: number; from?: { model: string; url: string } };
const T = (id: string, en: string, ar: string, w: number, lm: number, colour: Tape["colour"] = "white", max = 5000, cut = 50, from?: Tape["from"]): Tape => ({ id, label: { en, ar }, w, lm, volts: 24, colour, max, cut, from });
export const tapes: Tape[] = [
  T("std", "LED strip, 9.6 W per metre", "شريط ليد 9.6 وات للمتر", 9.6, 850), T("soft", "Low-power strip, 4.8 W per metre", "شريط ليد هادئ 4.8 وات للمتر", 4.8, 420, "white", 10000, 100), T("strong", "Bright strip, 14.4 W per metre", "شريط ليد قوي 14.4 وات للمتر", 14.4, 1300),
  T("cob", "COB strip without visible dots, 10 W per metre", "شريط COB بدون نقاط 10 وات للمتر", 10, 900, "white", 5000, 25), T("tune", "Tunable white strip, 14.4 W per metre", "شريط أبيض متغير 14.4 وات للمتر", 14.4, 1200, "tune"), T("rgb", "RGB strip, 14.4 W per metre", "شريط ألوان RGB 14.4 وات للمتر", 14.4, 450, "rgb"), T("rgbw", "RGBW strip, 19.2 W per metre", "شريط ألوان وأبيض RGBW 19.2 وات للمتر", 19.2, 1100, "rgb"), T("neon", "Flexible neon strip, 10 W per metre", "نيون مرن 10 وات للمتر", 10, 500, "white", 5000, 25),
  T("loox96", "Häfele Loox5, 24 V, 9.6 W per metre", "هيفيليه Loox5، 24 فولت، 9.6 وات للمتر", 9.6, 825, "white", 5000, 50, { model: "Häfele Loox5", url: "https://files.hafele.co.uk/CatalogFiles/www/20D5-131.pdf" }), T("loox144", "Häfele Loox5 LED 3048, 24 V, 14.4 W per metre", "هيفيليه Loox5 LED 3048، 24 فولت، 14.4 وات للمتر", 14.4, 1230, "white", 6200, 50, { model: "Häfele Loox5 LED 3048", url: "https://files.hafele.co.uk/CatalogFiles/www/20D5-132.pdf" }),
  /* Figures the person types from the packet */ T("own", "Your own strip", "شريط بمواصفاتك", 12, 1100, "rgb"),
];
export const tape = (id: string) => tapes.find((t) => t.id === id) ?? tapes[0];
/** Channel: how wide, how deep, and whether it is let into the board. */
export const channels: Record<string, { label: L; w: number; h: number; cut: boolean }> = {
  recess: { label: { en: "Let into the board", ar: "مجرى غاطس في اللوح" }, w: 17, h: 8, cut: true }, surface: { label: { en: "On the surface", ar: "مجرى سطحي" }, w: 17, h: 8, cut: false }, corner: { label: { en: "Corner, at 45°", ar: "مجرى زاوية 45°" }, w: 16, h: 9, cut: false }, slim: { label: { en: "Slim, on the surface", ar: "مجرى سطحي رفيع" }, w: 12, h: 6, cut: false }, groove: { label: { en: "Straight into a saw groove", ar: "مباشرة في مجرى منشار" }, w: 7, h: 6, cut: true },
};
export const covers: Record<string, { label: L; pass: number }> = { opal: { label: { en: "Opal cover", ar: "غطاء حليبي" }, pass: 0.75 }, frost: { label: { en: "Frosted cover", ar: "غطاء مصنفر" }, pass: 0.85 }, clear: { label: { en: "Clear cover", ar: "غطاء شفاف" }, pass: 0.95 } };
export const controls: Record<string, L> = { switch: { en: "Wall switch", ar: "مفتاح حائط" }, dimmer: { en: "Touch dimmer", ar: "ديمر باللمس" }, door: { en: "Door sensor", ar: "حساس باب" }, motion: { en: "Motion sensor", ar: "حساس حركة" }, hand: { en: "Hand-wave sensor", ar: "حساس تلويح اليد" }, smart: { en: "Smart controller", ar: "وحدة تحكم ذكية" } };
const picks = (o: Record<string, { label: L }>): [string, string, string][] => Object.entries(o).map(([k, v]) => [k, v.label.en, v.label.ar]);
export const WHITES: [string, string, string][] = [["2700", "Extra warm, 2700 K", "دافئ جدًا 2700 ك"], ["3000", "Warm, 3000 K", "دافئ 3000 ك"], ["4000", "Neutral, 4000 K", "محايد 4000 ك"], ["5000", "Cool, 5000 K", "بارد 5000 ك"], ["6500", "Daylight, 6500 K", "ضوء نهار 6500 ك"], ["own", "Exact, in kelvin", "محدد بالكلفن"], ["pick", "A colour", "لون"]];
export const TINTS: [string, string, string][] = [["#ff8a3c", "Amber", "كهرماني"], ["#ff3b30", "Red", "أحمر"], ["#ff4fa0", "Pink", "وردي"], ["#a855f7", "Violet", "بنفسجي"], ["#3b6cff", "Blue", "أزرق"], ["#25c7e6", "Cyan", "سماوي"], ["#3fd06b", "Green", "أخضر"]];

const light = { part: "light" } as const, lit = (keys: string[]) => (p: P) => keys.some((k) => !!p[k]) ;
/** The choices a cabinet offers: where the light goes, then what it is. Pass no places for something that is a light itself. */
export function lightDefs(places: [string, string, string, ((p: P) => boolean)?][]): Def[] {
  const keys = places.map(([k]) => k), on = keys.length ? { ...light, when: lit(keys) } : light, and = (f: (p: P) => boolean) => ({ ...light, when: (p: P) => (!keys.length || lit(keys)(p)) && f(p) });
  return [
    ...places.map(([k, en, ar, when]) => yes(k, en, ar, false, { ...light, ...(when ? { when } : {}) })),
    pick("tape", "Strip", "الشريط", "std", tapes.map((t) => [t.id, t.label.en, t.label.ar]), on), int("ownw", "Watts per metre", "وات للمتر", 1, 40, 12, and((p) => str(p.tape) === "own")), int("ownlm", "Lumens per metre", "لومن للمتر", 50, 5000, 1100, and((p) => str(p.tape) === "own")), pick("tone", "Colour of light", "لون الضوء", "3000", WHITES, on), int("kelv", "Colour temperature, K", "حرارة اللون، كلفن", 1800, 6500, 3000, and((p) => str(p.tone) === "own")), pick("tint", "Which colour", "أي لون", TINTS[0][0], TINTS, and((p) => p.tone === ("pick" as unknown as number))), int("lum", "Brightness, %", "السطوع %", 5, 100, 100, on),
    pick("chan", "Channel", "المجرى", "recess", picks(channels), on), pick("cover", "Cover", "الغطاء", "opal", picks(covers), on), pick("ctrl", "Switched by", "التشغيل", "switch", Object.entries(controls).map(([k, v]) => [k, v.en, v.ar]), on), int("ring", "Lighting circuit", "دائرة الإضاءة", 1, 6, 1, on),
  ];
}
const str = (v: unknown) => v as string, ALU: Look = { m: "alu", f: "raw" };
/** The colour a light looks when you see the lamp itself. */
export const shade = (p: P) => { const o = str(p.tone), t = o === "own" ? ["2700", "3000", "4000", "5000", "6500"].reduce((a, b) => (Math.abs(+b - p.kelv) < Math.abs(+a - p.kelv) ? b : a)) : o; return t === "pick" ? str(p.tint) : ({ "2700": "#ffc98a", "3000": "#ffd7a3", "4000": "#fff0d9", "5000": "#fdf8f0", "6500": "#eef3ff" } as Record<string, string>)[t] ?? "#ffd7a3"; };

export const toneOf = (p: P) => (str(p.tone) === "own" ? p.kelv : +str(p.tone));
const tapeOf = (p: P): Tape => { const t = tape(str(p.tape)); return t.id === "own" ? { ...t, w: p.ownw, lm: p.ownlm } : t; };
/** One straight strip. `at` is the middle of the face it is fixed to, `axis` the way it runs, `dir` the way it shines. */
export function strip(k: Kit, p: P, id: string, en: string, ar: string, at: V3, axis: 0 | 1 | 2, length: number, dir: V3) {
  const t = tapeOf(p), c = channels[str(p.chan)] ?? channels.recess, cover = covers[str(p.cover)] ?? covers.opal, n = Math.hypot(...dir), d = dir.map((v) => v / n) as V3, L0 = Math.floor(length); if (L0 < 60) return;
  const main = ([0, 1, 2] as const).filter((a) => a !== axis).sort((a, b) => Math.abs(d[b]) - Math.abs(d[a]))[0], side = ([0, 1, 2] as const).find((a) => a !== axis && a !== main)!, s = Math.sign(d[main]) || 1, sunk = c.cut ? c.h : 0;
  const size = (along: number, wide: number, high: number) => { const v: V3 = [0, 0, 0]; v[axis] = along; v[side] = wide; v[main] = high; return v; }, put = (off: number): V3 => { const q: V3 = [...at]; q[main] += s * off; return q; };
  const lean = Math.atan2(d[side], Math.abs(d[main])), tilt: V3 = [0, 0, 0]; if (Math.abs(lean) > 0.05 && !c.cut) tilt[axis] = (lean * 180) / Math.PI * s * ((main + 1) % 3 === side ? 1 : -1);
  const x: Partial<Part> = { decor: true, through: true, ...(tilt[axis] ? { tilt } : {}) }, watts = (t.w * L0 * p.lum) / 1e5, name = { en: `${en}: light`, ar: `${ar}: إضاءة` };
  if (str(p.chan) !== "groove") k.add(`${id}-ch`, name.en, name.ar, "metal", size(L0, c.w, c.h + 2), put(c.h / 2 + 1 - sunk), axis, undefined, { ...x, shape: "ware", pose: "channel", axis, k: s * (main + 1), fixed: ALU });
  const half: V3 = [0, 0, 0]; half[axis] = L0 / 2 - 3;
  k.add(`${id}-led`, name.en, name.ar, "glass", size(L0 - 6, Math.max(5, c.w - 5), 1.6), put(c.h - sunk + 0.8), axis, undefined, { ...x, fixed: { m: "led", f: "raw", c: shade(p) }, lamp: { dir: d, lm: (t.lm * cover.pass * L0 * p.lum) / 1e5, k: str(p.tone) === "pick" ? str(p.tint) : toneOf(p), half, fit: { tape: t.id, chan: str(p.chan), cover: str(p.cover), ctrl: str(p.ctrl), ring: p.ring, w: watts, full: (t.w * L0) / 1000, mm: L0 } } });
  if (str(p.tone) === "pick" && t.colour !== "rgb") k.warn(`${t.label.en} gives white light only. Choose an RGB strip for colours.`, `${t.label.ar} يعطي ضوءًا أبيض فقط. اختر شريط RGB للألوان.`);
  if (!t.from) k.warn(`${t.label.en}: common figures nobody has confirmed. Check the data sheet of the strip you buy.`, `${t.label.ar}: أرقام شائعة غير مؤكدة. راجع ورقة بيانات الشريط الذي ستشتريه.`);
  if (L0 > t.max) k.warn(`One strip here is ${(L0 / 1000).toFixed(1)} m. This type is fed from one end only up to ${(t.max / 1000).toFixed(1)} m, so feed it from both ends or split it.`, `يوجد شريط بطول ${(L0 / 1000).toFixed(1)} م. هذا النوع يُغذى من طرف واحد حتى ${(t.max / 1000).toFixed(1)} م فقط، فغذِّه من الطرفين أو قسّمه.`);
  if (!c.cut) return;
  const board = k.parts.find((q) => !q.decor && q.size[main] <= 40 && Math.abs(q.pos[main] + (s * q.size[main]) / 2 - at[main]) < 2 && ([axis, side] as const).every((a) => Math.abs(at[a] - q.pos[a]) <= q.size[a] / 2 + 1)); if (!board) return;
  const cut = { en: `groove ${c.w} × ${c.h} mm for a light, ${L0} mm long`, ar: `مجرى ${c.w} × ${c.h} مم للإضاءة بطول ${L0} مم` }; if (!board.note?.en.includes(cut.en)) board.note = board.note ? { en: `${board.note.en}; ${cut.en}`, ar: `${board.note.ar}؛ ${cut.ar}` } : { en: cut.en[0].toUpperCase() + cut.en.slice(1), ar: cut.ar };
  if (board.size[main] < c.h + 7) k.warn(`A ${mm(board.size[main])} board is too thin for a channel ${mm(c.h)} deep. Choose a channel on the surface.`, `لوح ${mmAr(board.size[main])} رفيع على مجرى بعمق ${mmAr(c.h)}. اختر مجرى سطحيًا.`);
}

/* ---------- Strips inside a piece of furniture ---------- */
const has = (k: string) => (p: P) => p[k] > 0;
/** Every place a cabinet can carry a strip. */
export const PLACES: [string, string, string, ((p: P) => boolean)?][] = [
  ["lshelf", "Under every shelf", "تحت كل رف", has("shelves")], ["ltop", "Inside, under the top", "بالداخل تحت السطح"], ["lside", "Up both sides", "بطول الجانبين"], ["lrail", "Along the hanging rail", "بطول ماسورة التعليق", (p) => p.rails > 0 || p.inside === ("rail" as unknown as number)],
  ["ldraw", "Over the drawers", "فوق الأدراج", (p) => p.drawers > 0 && p.kind !== ("doors" as unknown as number)], ["lunder", "Under the cabinet", "تحت الوحدة"], ["labove", "Above the cabinet", "أعلى الوحدة"],
];
/** Puts the chosen strips on the boards the piece already has, so they follow every change of size. */
export function fitLights(k: Kit, p: P) {
  const list = k.parts.filter((q) => !q.decor && (q.shape === "box" || q.shape === "snip")), named = (re: RegExp) => list.filter((q) => re.test(q.name.en)), front = (q: Part) => (q.grain === 2 && q.band?.includes("x+") ? 0 : 2) as 0 | 2;
  /** A strip across a flat board, `off` from its front edge (or, when negative, from its back). On a board with a cut corner it stays behind the cut. */
  const across = (q: Part, id: string, en: string, ar: string, up: boolean, off: number, lean: number) => { const f = front(q), run = f === 2 ? 0 : 2, at: V3 = [...q.pos], dir: V3 = [0, up ? 1 : -1, 0]; at[1] += ((up ? 1 : -1) * q.size[1]) / 2; at[f] += off > 0 ? q.size[f] / 2 - off - (q.snip?.cut[1] ?? 0) : -q.size[f] / 2 - off; dir[f] = lean; strip(k, p, `${q.key}-${id}`, en, ar, at, run, q.size[run] - 24, dir); };
  const shelf = /^(Shelf|Fixed shelf|Wall shelf)/, tops = named(/^Top$/), rails = named(/^Top rail$/), floors = named(/^Bottom$/), doors = k.parts.some((q) => q.swing || (q.slide && /door/i.test(q.name.en)));
  if (p.lshelf) for (const q of named(shelf)) if (q.size[1] <= 80) across(q, "l", "Shelf", "رف", false, 24, -0.35);
  if (p.ltop) for (const q of tops.length ? tops : rails.slice(0, 1)) across(q, "li", "Top", "سطح", false, 24 + (q.role === "top" && doors ? p.t + 2 : 0), -0.35);
  if (p.lunder) for (const q of floors) across(q, "lu", "Under the cabinet", "تحت الوحدة", false, 20, -0.25);
  if (p.labove) for (const q of tops.length ? tops : named(/^Wall shelf$/)) across(q, "la", "Above", "أعلى", true, -60, 0.15);
  if (p.lrail) for (const q of k.parts.filter((x) => x.name.en === "Hanging rail")) strip(k, { ...p, chan: "slim" as unknown as number }, `${q.key}-l`, "Hanging rail", "ماسورة تعليق", [q.pos[0], q.pos[1] - q.size[1] / 2, q.pos[2]], q.grain, q.size[q.grain] - 20, [0, -1, 0]);
  const lid = Math.min(...[...tops, ...rails].map((q) => q.pos[1] - q.size[1] / 2)), ground = Math.max(...floors.map((q) => q.pos[1] + q.size[1] / 2));
  if (p.ldraw) for (const q of k.parts.filter((x) => /dr(awer)?0-base$/.test(x.key))) { const high = Math.min(...list.filter((b) => b.pos[1] > q.pos[1] && b.grain === 0 && b.size[2] > 60 && b.size[1] < 60 && Math.abs(b.pos[0] - q.pos[0]) < b.size[0] / 2 && /^(Top|Top rail|Fixed shelf|Shelf)$/.test(b.name.en)).map((b) => b.pos[1] - b.size[1] / 2)); if (Number.isFinite(high)) strip(k, p, `${q.key}-l`, "Drawer", "درج", [q.pos[0], high, q.pos[2] + q.size[2] / 2 - 26], 0, q.size[0], [0, -1, -0.3]); }
  if (p.lside) for (const q of named(/^(Side|Upright)$/)) {
    const thin = q.size[0] < q.size[2] ? 0 : 2, f = thin === 0 ? 2 : 0;
    for (const s of q.name.en === "Upright" ? [-1, 1] : [-Math.sign(q.pos[thin])]) {
      const x = q.pos[thin] + (s * q.size[thin]) / 2, near = (b: Part) => Math.abs(b.pos[thin] - (s * b.size[thin]) / 2 - x) < 4, deck = list.find((b) => /-deck$/.test(b.key) && near(b)); if (!deck && k.parts.some((b) => /dr(awer)?\d+-base$/.test(b.key) && Math.abs(b.pos[thin] - (s * b.size[thin]) / 2 - x) < 20)) continue; // drawers fill this bay
      const top = deck ? deck.pos[1] - deck.size[1] / 2 : lid, at: V3 = [...q.pos], dir: V3 = [0, 0, 0]; at[thin] = x; at[1] = (top + ground) / 2; at[f] += q.size[f] / 2 - 11; dir[thin] = s; dir[f] = -0.55; if (Number.isFinite(top - ground)) strip(k, p, `${q.key}-l${s > 0 ? "r" : "l"}`, "Side", "جنب", at, 1, top - ground - 12, dir);
    }
  }
  if (p.ctrl === ("door" as unknown as number) && !doors && k.parts.some((q) => q.lamp)) k.warn("A door sensor needs a door. Choose another switch.", "حساس الباب يحتاج بابًا. اختر طريقة تشغيل أخرى.");
}

/* ---------- Lights on their own ---------- */
const bar: Gen = {
  defs: [len("w", "Length", "الطول", 100, 6000, 1000), pick("aim", "Shines", "يضيء نحو", "down", [["down", "Down", "أسفل"], ["up", "Up", "أعلى"], ["front", "Forwards", "الأمام"], ["back", "Backwards", "الخلف"], ["lean", "Down and forwards", "أسفل وللأمام"]]), ...lightDefs([]).map((d) => ({ ...d, part: undefined, ...(d.key === "chan" ? { def: "surface" } : {}) }) as Def)],
  build(p) { const k = new Kit(), aim = ({ down: [0, -1, 0], up: [0, 1, 0], front: [0, 0, 1], back: [0, 0, -1], lean: [0, -1, 0.8] } as Record<string, V3>)[str(p.aim)]; const c = channels[str(p.chan)] ?? channels.surface; strip(k, p, "bar", "LED bar", "شريط إضاءة", [0, aim[1] < 0 ? c.h + 3 : 3, 0], 0, p.w, aim); const lo = Math.min(...k.parts.map((q) => q.pos[1] - q.size[1] / 2)); for (const q of k.parts) q.pos = [q.pos[0], q.pos[1] - lo, q.pos[2]]; return k; },
};
const FIT: [string, string, string][] = [["puck", "Cabinet spot", "سبوت وحدات"], ["down", "Ceiling spot", "سبوت سقف"], ["track", "Track with spots", "تراك بسبوتات"], ["linear", "Hanging linear light", "إضاءة طولية معلقة"], ["mirror", "Mirror light", "إضاءة مرآة"], ["picture", "Picture light", "إضاءة لوحة"], ["panel", "Ceiling panel", "بانل سقف"], ["magnet", "Magnetic track", "تراك مغناطيسي"], ["wand", "Wall light, opal tube", "أبليك أنبوب زجاج أبيض"], ["orb", "Wall light, opal ball", "أبليك كرة زجاج بيضاء"]];
/** How well a light must keep water out. It is what to ask for when buying, never a claim about a product. */
export const IPS: [string, string, string][] = [["0", "Not asked for", "غير مطلوبة"], ["20", "IP20, dry rooms", "IP20 للغرف الجافة"], ["44", "IP44, splashes", "IP44 رذاذ الماء"], ["54", "IP54", "IP54"], ["65", "IP65, water jets", "IP65 رشاش الماء"], ["67", "IP67, under water for a while", "IP67 غمر مؤقت"]];
const kindIs = (...a: string[]) => (p: P) => a.includes(str(p.kind));
const fitting: Gen = {
  defs: [
    pick("kind", "Type", "النوع", "down", FIT, { when: () => false }), len("w", "Width", "العرض", 40, 4000, 90), len("drop", "Hangs down", "التدلي", 100, 2500, 900, { when: kindIs("linear") }), int("n", "Spots", "عدد السبوتات", 1, 8, 3, { when: kindIs("track", "magnet") }), int("lean", "Tilted, degrees", "الميل بالدرجات", 0, 60, 25, { when: kindIs("track", "magnet") }),
    int("lms", "Lumens each", "لومن للواحدة", 50, 6000, 500), int("watt", "Watts each", "وات للواحدة", 1, 80, 6), int("beam", "Beam, degrees", "زاوية الشعاع", 15, 110, 40, { when: kindIs("puck", "down", "track", "magnet") }), pick("tone", "Colour of light", "لون الضوء", "3000", WHITES.slice(0, 6)), int("kelv", "Colour temperature, K", "حرارة اللون، كلفن", 1800, 6500, 3000, { when: (p) => str(p.tone) === "own" }), int("lum", "Brightness, %", "السطوع %", 5, 100, 100), pick("ctrl", "Switched by", "التشغيل", "switch", Object.entries(controls).filter(([v]) => v !== "door").map(([v, l]) => [v, l.en, l.ar])), int("ring", "Lighting circuit", "دائرة الإضاءة", 1, 6, 2), pick("ip", "Protection from water to ask for", "درجة الحماية من الماء المطلوبة", "0", IPS), len("tall", "Height", "الارتفاع", 120, 900, 360, { when: kindIs("wand") }),
  ],
  build(p) {
    const k = new Kit(), kind = str(p.kind), w = p.w, low = kind === "puck", white: Look = { m: "ceramic", f: "raw", c: "#f2efe9" }, black: Look = { m: "steel", f: "raw" }, label = FIT.find(([v]) => v === kind)!, volts = low ? 24 : 230;
    const glow = (key: string, size: V3, pos: V3, dir: V3, x: Partial<Part> = {}, half?: V3) => k.add(key, label[1], label[2], "glass", size, pos, 0, undefined, { decor: true, fixed: { m: "led", f: "raw", c: shade(p) }, ...x, lamp: { dir, lm: (p.lms * p.lum) / 100, k: toneOf(p), wide: p.beam, ...(half ? { half } : {}), fit: { tape: "", chan: "", cover: "", ctrl: str(p.ctrl), ring: p.ring, w: (p.watt * p.lum) / 100, full: p.watt, mm: 0, volts } } });
    const body = (key: string, look: Look, size: V3, pos: V3, x: Partial<Part> = {}) => k.add(key, label[1], label[2], "metal", size, pos, 0, undefined, { decor: true, fixed: look, ...x }), round: Partial<Part> = { shape: "cyl", axis: 1 };
    if (kind === "puck") { body("ring", { m: "stainless", f: "raw" }, [w, 6, w], [0, 5, 0], round); glow("lens", [w * 0.72, 2, w * 0.72], [0, 1, 0], [0, -1, 0], round); }
    else if (kind === "down") { body("ring", white, [w, 5, w], [0, 6, 0], round); body("cup", black, [w * 0.8, 2, w * 0.8], [0, 3, 0], round); glow("lens", [w * 0.55, 2, w * 0.55], [0, 1, 0], [0, -1, 0], round); }
    else if (kind === "panel") { body("frame", white, [w, 14, w], [0, 9, 0]); glow("lens", [w - 24, 2, w - 24], [0, 1, 0], [0, -1, 0], {}, [w / 2 - 30, 0, 0]); }
    else if (kind === "track" || kind === "magnet") {
      const H = kind === "track" ? 150 : 90; body("rail", black, [w, 22, 34], [0, H - 11, 0]);
      for (let i = 0; i < p.n; i++) { const x = ((i + 0.5) / p.n - 0.5) * w, a = (p.lean * Math.PI) / 180; if (kind === "track") { body(`stem${i}`, black, [10, 60, 10], [x, H - 50, 0], round); const tilt: V3 = [-p.lean, 0, 0], dir: V3 = [0, -Math.cos(a), Math.sin(a)]; body(`head${i}`, black, [58, 100, 58], [x, 60, 10], { ...round, tilt }); glow(`lens${i}`, [46, 2, 46], [x, 60 - Math.cos(a) * 51, 10 + Math.sin(a) * 51], dir, { ...round, tilt }); } else { body(`head${i}`, black, [Math.min(220, w / p.n - 20), 44, 30], [x, H - 44, 0]); glow(`lens${i}`, [Math.min(200, w / p.n - 40), 2, 20], [x, H - 67, 0], [0, -1, 0]); } }
    } else if (kind === "linear") { body("body", black, [w, 60, 40], [0, 32, 0]); glow("lens", [w - 16, 2, 28], [0, 1, 0], [0, -1, 0], {}, [w / 2 - 10, 0, 0]); for (const s of [-1, 1]) body(`wire${s}`, black, [2, p.drop - 62, 2], [s * w * 0.38, 62 + (p.drop - 62) / 2, 0], round); body("rose", black, [w * 0.84, 18, 44], [0, p.drop - 9, 0]); }
    else if (kind === "wand") { const m = (key: string, size: V3, pos: V3, x: Partial<Part> = {}) => k.add(key, label[1], label[2], "metal", size, pos, 0, undefined, { decor: true, ...x }), H = p.tall; m("plate", [w + 8, 90, 12], [0, H / 2, -38], { shape: "soft", k: 4 }); m("arm", [16, 16, 34], [0, H / 2, -18], { shape: "cyl", axis: 2 }); for (const s of [-1, 1]) m(`cap${s}`, [w + 4, 22, w + 4], [0, s > 0 ? H - 11 : 11, 8], round); glow("lens", [w, H - 44, w], [0, H / 2, 8], [0, 0, 1], round, [0, H / 2 - 26, 0]); }
    else if (kind === "orb") { const m = (key: string, size: V3, pos: V3, x: Partial<Part> = {}) => k.add(key, label[1], label[2], "metal", size, pos, 0, undefined, { decor: true, ...x }); m("plate", [w * 0.6, w * 0.6, 12], [0, w / 2, -w / 2 - 34], { shape: "cyl", axis: 2 }); m("arm", [18, 18, 40], [0, w / 2, -w / 2 - 14], { shape: "cyl", axis: 2 }); m("cup", [w * 0.5, w * 0.5, 20], [0, w / 2, -w / 2 + 4], { shape: "cyl", axis: 2 }); glow("lens", [w, w, w], [0, w / 2, 0], [0, 0, 1], { shape: "ball" }); }
    else if (kind === "mirror") { body("back", { m: "brass", f: "raw" }, [w, 46, 24], [0, 23, -26]); body("tube", { m: "brass", f: "raw" }, [w, 30, 30], [0, 23, 0], { shape: "cyl", axis: 0 }); glow("lens", [w - 20, 24, 3], [0, 23, 15], [0, -0.35, 1], {}, [w / 2 - 14, 0, 0]); }
    else { body("back", { m: "brass", f: "raw" }, [90, 60, 14], [0, 40, -110]); body("arm", { m: "brass", f: "raw" }, [10, 10, 130], [0, 62, -45], { shape: "cyl", axis: 2 }); body("tube", { m: "brass", f: "raw" }, [w, 28, 28], [0, 62, 24], { shape: "cyl", axis: 0 }); glow("lens", [w - 20, 3, 18], [0, 47, 20], [0, -1, -0.6], {}, [w / 2 - 14, 0, 0]); }
    const ip = str(p.ip); if (ip === "0") k.need(`light:${kind}`, label[1], label[2], 1); else k.need(`light:${kind}:ip${ip}`, `${label[1]}, at least IP${ip}`, `${label[2]}، حماية IP${ip} على الأقل`, 1);
    k.warn(`${label[1]}: the lumens and watts are yours to type. Copy them from the data sheet of the one you buy.`, `${label[2]}: اللومن والوات تكتبهما أنت من ورقة بيانات القطعة التي ستشتريها.`);
    return k;
  },
};
export const lightGens = { bar, fitting };

/* ---------- What it adds up to ---------- */
export type Circuit = { ring: number; ctrl: string[]; mm: number; watts: number; runs: number; volts: number[]; drivers: { w: number; qty: number }[]; mixed: boolean };
/** Driver sizes on sale from Häfele for Loox5 24 V (selection sheets 150 to 159). The spare share is a habit of installers, not a rule of the maker, so it can be changed. */
export const DRIVERS = [20, 40, 60, 90];
type Seen = { parts: { lamp?: Part["lamp"]; hidden?: boolean }[]; id: string }[];
const fits = (all: Seen) => all.flatMap((o) => o.parts.filter((p) => p.lamp?.fit && !p.hidden).map((p) => ({ id: o.id, ...p.lamp!.fit! })));
export function circuits(all: Seen, spare = 20): Circuit[] {
  const by = new Map<number, ReturnType<typeof fits>>(); for (const f of fits(all)) by.set(f.ring, [...(by.get(f.ring) ?? []), f]);
  return [...by.entries()].sort((a, b) => a[0] - b[0]).map(([ring, fs]) => {
    // Whole strips share a driver, the largest first. One that asks for more than a driver gives is fed in parts.
    const room = 90 * (1 - Math.min(60, spare) / 100), bins: number[] = [], drivers: Circuit["drivers"] = [];
    const loads = fs.filter((f) => (f.volts ?? tape(f.tape).volts) < 50).flatMap((f) => { const n = Math.ceil(f.full / room - 1e-9) || 1; return Array<number>(n).fill(f.full / n); }).sort((a, b) => b - a);
    for (const w of loads) { const i = bins.findIndex((b) => b + w <= room + 1e-6); if (i < 0) bins.push(w); else bins[i] += w; }
    for (const b of bins) if (b > 0) { const w = DRIVERS.find((d) => d * (1 - Math.min(60, spare) / 100) >= b - 1e-6)!, had = drivers.find((d) => d.w === w); if (had) had.qty++; else drivers.push({ w, qty: 1 }); }
    const volts = [...new Set(fs.map((f) => f.volts ?? tape(f.tape).volts))];
    return { ring, ctrl: [...new Set(fs.map((f) => f.ctrl))], mm: fs.reduce((n, f) => n + f.mm, 0), watts: fs.reduce((n, f) => n + f.full, 0), runs: fs.length, volts, drivers, mixed: new Set(fs.map((f) => f.ctrl)).size > 1 };
  });
}
/** Strip, channel, cover, end caps, clips, leads, drivers and switches for the whole project. */
export function lightWare(all: Seen, spare = 20): Ware[] {
  const out: Ware[] = [], add = (key: string, en: string, ar: string, qty: number, per?: "m") => { if (qty <= 0) return; const o = out.find((x) => x.key === key); if (o) o.qty = Math.round((o.qty + qty) * 1000) / 1000; else out.push({ key, name: { en, ar }, qty, ...(per ? { per } : {}) }); };
  for (const f of fits(all)) if (f.mm) {
    const t = tape(f.tape), c = channels[f.chan] ?? channels.recess, m = f.mm / 1000; add(`led-tape-${t.id}`, t.label.en, t.label.ar, Math.ceil(f.mm / t.cut) * t.cut / 1000, "m");
    if (f.chan !== "groove") { add(`led-channel-${f.chan}`, `LED channel: ${c.label.en.toLowerCase()}`, `مجرى ليد: ${c.label.ar}`, m, "m"); add(`led-cover-${f.cover}`, `${covers[f.cover]?.label.en ?? "Cover"} for LED channel`, `${covers[f.cover]?.label.ar ?? "غطاء"} لمجرى الليد`, m, "m"); add("led-cap", "End cap for LED channel", "نهاية مجرى ليد", 2); if (!c.cut) add("led-clip", "Clip for LED channel", "مشبك مجرى ليد", Math.ceil(f.mm / 500) + 1); }
    add("led-lead", "Connecting lead for LED strip", "سلك توصيل لشريط الليد", f.mm > t.max ? 2 : 1);
  }
  for (const c of circuits(all, spare)) {
    const dim = c.ctrl.some((x) => x === "dimmer" || x === "smart"); for (const d of c.drivers) add(`led-driver-${dim ? "dim-" : ""}${d.w}`, `LED driver, 24 V, ${d.w} W${dim ? ", dimmable" : ""}`, `محول ليد 24 فولت ${d.w} وات${dim ? " قابل للتعتيم" : ""}`, d.qty);
    for (const x of c.ctrl) if (x !== "door" && x !== "hand") add(`led-ctrl-${x}`, controls[x].en, controls[x].ar, 1);
  }
  const each = new Map<string, Set<string>>(); for (const f of fits(all)) if (f.ctrl === "door" || f.ctrl === "hand") each.set(f.ctrl, (each.get(f.ctrl) ?? new Set()).add(f.id)); for (const [x, ids] of each) add(`led-ctrl-${x}`, controls[x].en, controls[x].ar, ids.size);
  return out;
}
/** Every line the price list needs for lighting, used or not. */
export const lightLines = (): Ware[] => { const out: Ware[] = [], add = (key: string, l: L, per?: "m") => out.push({ key, name: l, qty: 1, ...(per ? { per } : {}) }); for (const t of tapes) add(`led-tape-${t.id}`, t.label, "m"); for (const [k, c] of Object.entries(channels)) if (k !== "groove") add(`led-channel-${k}`, { en: `LED channel: ${c.label.en.toLowerCase()}`, ar: `مجرى ليد: ${c.label.ar}` }, "m"); for (const [k, c] of Object.entries(covers)) add(`led-cover-${k}`, { en: `${c.label.en} for LED channel`, ar: `${c.label.ar} لمجرى الليد` }, "m"); add("led-cap", { en: "End cap for LED channel", ar: "نهاية مجرى ليد" }); add("led-clip", { en: "Clip for LED channel", ar: "مشبك مجرى ليد" }); add("led-lead", { en: "Connecting lead for LED strip", ar: "سلك توصيل لشريط الليد" }); for (const d of DRIVERS) for (const dim of [false, true]) add(`led-driver-${dim ? "dim-" : ""}${d}`, { en: `LED driver, 24 V, ${d} W${dim ? ", dimmable" : ""}`, ar: `محول ليد 24 فولت ${d} وات${dim ? " قابل للتعتيم" : ""}` }); for (const [k, l] of Object.entries(controls)) add(`led-ctrl-${k}`, l); for (const [k, en, ar] of FIT) add(`light:${k}`, { en, ar }); return out; };
