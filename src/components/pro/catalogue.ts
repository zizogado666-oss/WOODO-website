import type { L } from "@/lib/i18n";
import { appliances } from "./appliances.ts";
import { defsOf, groups, resolve, template, templates, type Group, type Looks, type Raw, type Template } from "./furniture.ts";
import { materials } from "./materials.ts";
import { newPiece, readSaved, sizeOf, uid, type Piece } from "./project.ts";
import { cats, styleOf, styles, stuffOf, subOf, tagsOf, type Style, type Sub } from "./taxonomy.ts";

/* What the library knows about every product beyond its shape: its number, who makes it, its sizes and where they come from, and the
   products, lists and hidden entries the person added. Nothing here is a price. shortcut: kept in this browser, move to the server with the customer version */

/** Who makes it: WOODO in the workshop, an appliance maker, another supplier, or nobody because it only shows the room. */
export type Made = "made" | "app" | "light" | "bought";
export const madeBy: Record<Made, L> = { made: { en: "Made by WOODO", ar: "تصنعها وودو" }, app: { en: "Appliance you buy", ar: "جهاز تشتريه" }, light: { en: "Light you buy", ar: "إضاءة تشتريها" }, bought: { en: "Bought, or only for the picture", ar: "تُشترى أو للمشهد فقط" } };
export const classOf = (t: Template): Made => (t.group === "appliance" || t.group === "free" ? "app" : t.group === "light" ? "light" : t.prop ? "bought" : "made");
/** How sure the sizes are. */
export type Sure = "yours" | "sheet" | "typical";
export const sureText: Record<Sure, L> = { yours: { en: "Made to the size you type", ar: "تُصنع بالمقاس الذي تكتبه" }, sheet: { en: "Sizes from the maker’s own data", ar: "المقاسات من بيانات المصنع" }, typical: { en: "Typical size, not confirmed", ar: "مقاس شائع غير مؤكد" } };
const appOf = (t: Template) => (t.group === "appliance" ? appliances.find((a) => t.id === `app-${a.id}`) : undefined);
export const sureOf = (t: Template): Sure => (classOf(t) === "made" ? "yours" : appOf(t)?.from ? "sheet" : "typical");
export const sourceOf = (t: Template) => appOf(t)?.from;
const CODE: Record<Group, string> = { living: "LIV", bedroom: "BED", dining: "DIN", office: "OFF", kitchen: "KIT", appliance: "APP", wall: "WAL", seat: "SEA", light: "LIT", decor: "DEC", build: "BLD", people: "PPL", hall: "HAL", kids: "KID", bath: "BTH", shop: "SHP", free: "FRE", power: "PWR", hardware: "HDW", outdoor: "OUT" };
/** A steady number for every product, so a list or a drawing can point at it. */
export const skuOf = (t: Template) => `W-${CODE[t.group]}-${t.id.replace(/^(app|e)-/, "").toUpperCase()}`;

/** A product the person saved: one of ours with their sizes, materials and board changes. */
export type Own = { id: string; name: string; sku: string; group: Group; note: string; piece: Pick<Piece, "tpl" | "raw" | "looks" | "own" | "flip">; added: number; /** A small picture of it. */ thumb?: string };
export type Catalogue = { own: Own[]; /** Lists of products: ours by id, their own as own:id. */ sets: { name: string; ids: string[] }[]; /** Ours that they do not want to see. */ off: string[]; /** Ours that they looked at and approved. */ ok: string[] };
export const noCatalogue: Catalogue = { own: [], sets: [], off: [], ok: [] };
export const OWN = "own:", LIMIT = 300;

/** One tile of the library. */
export type Entry = { id: string; name: L; group: Group; sku: string; made: Made; sure: Sure; tpl: string; own?: Own; /** Its place in the tree of the library. */ sub: Sub; style: Style; /** Kinds of material it comes in. */ stuff: string[]; /** Came with this version of the studio. */ fresh: boolean; find: string };
/** Other words people search with. */
const ALSO: Record<string, string> = { cabinet: "cupboard unit storage خزانة وحدة", couch: "couch كنبة", sofa: "couch كنبة", table: "desk طاولة", unit: "cabinet module وحدة", bed: "سرير", doorset: "gate باب", machine: "appliance device جهاز", power: "electric electrical plug outlet كهرباء فيشة", rack: "hanger stand شماعة", mediawall: "media television تليفزيون", kidbed: "child nursery أطفال", station: "workstation desk open office", frame: "mirror مراية", bar: "led strip lighting ليد", fitting: "spot lamp lighting سبوت", trim: "moulding baseboard نعلة", booth: "bench seating", shop: "retail store display", swivel: "office chair", headwall: "headboard" };
export const plain = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u064b-\u065f\u0300-\u036f]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
const placed = (t: Template) => { const sub = subOf(t), style = styleOf(t); return { sub, style, stuff: stuffOf(t), fresh: !!t.sub, words: `${sub.label.en} ${sub.label.ar} ${cats[sub.cat].en} ${cats[sub.cat].ar} ${styles[style].ar} ${tagsOf(t).join(" ")} ${sourceOf(t)?.model ?? ""} ${ALSO[t.gen] ?? ""}` }; };
const ours: Entry[] = templates.filter((t) => !t.old).map((t) => { const { words, ...p } = placed(t); return { id: t.id, name: t.label, group: t.group, sku: skuOf(t), made: classOf(t), sure: sureOf(t), tpl: t.id, ...p, find: plain(`${t.label.en} ${t.label.ar} ${groups[t.group].en} ${groups[t.group].ar} ${skuOf(t)} ${words}`) }; });
export function entries(c: Catalogue): Entry[] {
  return [...c.own.map((o): Entry => { const t = template(o.piece.tpl)!, { words, ...p } = placed(t); return { id: OWN + o.id, name: { en: o.name, ar: o.name }, group: o.group, sku: o.sku, made: classOf(t), sure: t.gen === "model" ? "typical" : sureOf(t), tpl: t.id, own: o, ...p, fresh: false, find: plain(`${o.name} ${o.sku} ${o.note} ${t.label.en} ${t.label.ar} ${groups[o.group].en} ${groups[o.group].ar} ${words}`) }; }), ...ours];
}
/** Every word must be found; an Arabic word is matched without its marks. */
export const matches = (e: Entry, q: string) => plain(q).split(/\s+/).every((w) => e.find.includes(w));

/** Best answers first: the words as its name begins, in its name, in the name of its kind, anywhere else. */
export function ranked(list: Entry[], q: string): Entry[] {
  const ws = plain(q).split(/\s+/).filter(Boolean), all = ws.join(" "), at = (e: Entry) => { const n = plain(`${e.name.en} | ${e.name.ar}`), own = e.own ? 0 : 0.5; return own + (n.split(" | ").some((x) => x === all) ? 0 : n.split(" | ").some((x) => x.startsWith(all)) ? 1 : ws.every((w) => n.split(/[\s|]+/).includes(w)) ? 2 : ws.every((w) => n.includes(w)) ? 3 : ws.every((w) => plain(`${e.sub.label.en} ${e.sub.label.ar}`).includes(w)) ? 4 : 5); };
  return list.map((e) => [at(e), e] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}
/** The makers whose own data sheets give the sizes of a product. */
export const brandOf = (e: Entry) => sourceOf(template(e.tpl)!)?.model.split(" ")[0] ?? "";

/** What the person asks of the library. Zero and an empty text mean: anything. */
export type Ask = { which: string; style: "" | Style; stuff: string; sure: string; w: number; h: number; d: number; /** What it may cost, with the owner's own prices. 0: no limit. */ from: number; to: number };
export const anything: Ask = { which: "all", style: "", stuff: "", sure: "", w: 0, h: 0, d: 0, from: 0, to: 0 };
export const asked = (a: Ask) => (Object.keys(anything) as (keyof Ask)[]).filter((k) => a[k] !== anything[k]).length;
/** Whether a product is one of those. `liked` and `used` belong to this device. */
export function fitsAsk(e: Entry, a: Ask, c: Catalogue, liked: string[], used: Record<string, number>): boolean {
  const off = c.off.includes(e.id); if (a.which === "off" ? !off : off) return false;
  if (a.which.startsWith("set:")) { if (!c.sets.find((s) => s.name === a.which.slice(4))?.ids.includes(e.id)) return false; } else if (!(["all", "off"].includes(a.which) || (a.which === "liked" ? liked.includes(e.id) : a.which === "used" ? used[e.id] > 0 : a.which === "own" ? !!e.own : a.which === "new" ? e.fresh : e.made === a.which))) return false;
  if ((a.style && e.style !== a.style) || (a.stuff && !e.stuff.includes(a.stuff)) || (a.sure && (a.sure.startsWith("by:") ? brandOf(e) !== a.sure.slice(3) : e.sure !== a.sure))) return false;
  if (!a.w && !a.h && !a.d) return true; const s = sizeFor(e); return ([a.w, a.h, a.d] as const).every((m, i) => !m || s[i] <= m + 0.5);
}

/** A new piece from one of our products or one of theirs. */
export function fresh(items: Parameters<typeof newPiece>[0], id: string, c: Catalogue, say: (l: L) => string): Piece {
  const o = id.startsWith(OWN) ? c.own.find((x) => OWN + x.id === id) : undefined; if (o) return { ...newPiece(items, o.piece.tpl, o.name, o.piece.raw, o.piece.looks), own: o.piece.own, ...(o.piece.flip ? { flip: true } : {}) };
  const t = template(id) ?? templates[0]; return newPiece(items, t.id, say(t.label));
}
const sizes = new Map<string, [number, number, number]>();
/** Outside size of a product, from its real geometry. */
export function sizeFor(e: Entry): [number, number, number] { const key = e.own ? `${e.id}|${JSON.stringify(e.own.piece.raw)}` : e.id; return sizes.get(key) ?? sizes.set(key, sizeOf(e.own ? { ...newPiece([], e.tpl, "x", e.own.piece.raw, e.own.piece.looks), own: {} } : newPiece([], e.id, "x"))).get(key)!; }
/** The sizes a person may set. A bed asks for its mattress and a socket for nothing, so these are not always the outside sizes. */
const openSizes = (t: Template, raw: Raw) => { const { p } = resolve(t, raw); return defsOf(t).flatMap((d) => (d.type === "len" && ["w", "h", "d"].includes(d.key) && (!d.when || d.when(p)) ? [{ key: d.key as "w" | "h" | "d", label: d.label, min: d.min, max: d.max, now: p[d.key] as number }] : [])); };
/** How far each size may go. */
export const ranges = (e: Entry) => openSizes(template(e.tpl)!, e.own?.piece.raw ?? {});

export const nextSku = (c: Catalogue) => { for (let n = c.own.length + 1; ; n++) { const s = `W-OWN-${String(n).padStart(3, "0")}`; if (!c.own.some((o) => o.sku === s)) return s; } };
export const saveOwn = (c: Catalogue, it: Piece, x: { name: string; group: Group; note?: string; sku?: string; thumb?: string }): { c: Catalogue; id: string } => { const id = uid(); return { id, c: { ...c, own: [{ id, name: x.name.trim().slice(0, 80) || it.name, sku: (x.sku ?? "").trim().slice(0, 40) || nextSku(c), group: x.group, note: (x.note ?? "").slice(0, 400), piece: { tpl: it.tpl, raw: it.raw, looks: it.looks, own: it.own }, added: Date.now(), ...(x.thumb ? { thumb: x.thumb } : {}) }, ...c.own].slice(0, LIMIT) } }; };
export const dropOwn = (c: Catalogue, id: string): Catalogue => ({ ...c, own: c.own.filter((o) => o.id !== id), sets: c.sets.map((s) => ({ ...s, ids: s.ids.filter((x) => x !== OWN + id) })) });
export const toSet = (c: Catalogue, name: string, id: string): Catalogue => { const n = name.trim().slice(0, 60); if (!n) return c; const old = c.sets.find((s) => s.name === n); return { ...c, sets: old ? c.sets.map((s) => (s === old ? { ...s, ids: s.ids.includes(id) ? s.ids.filter((x) => x !== id) : [...s.ids, id] } : s)).filter((s) => s.ids.length) : [...c.sets, { name: n, ids: [id] }].slice(0, 60) }; };

/* ---------- Reading what comes from storage or a file. Anything unknown is left out. ---------- */
const text = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : ""), list = (v: unknown, n: number): unknown[] => (Array.isArray(v) ? v.slice(0, n) : []);
export function readCatalogue(v: unknown): Catalogue {
  const o = (v ?? {}) as Record<string, unknown>, own = list(o.own, LIMIT).flatMap((x): Own[] => { const q = (x ?? {}) as Record<string, unknown>, piece = readSaved(q.piece); return piece ? [{ id: text(q.id, 20).replace(/[^a-z0-9]/gi, "") || uid(), name: text(q.name, 80) || template(piece.tpl)!.label.en, sku: text(q.sku, 40), group: (text(q.group, 20) in groups ? q.group : template(piece.tpl)!.group) as Group, note: text(q.note, 400), piece, added: typeof q.added === "number" ? q.added : 0, ...(typeof q.thumb === "string" && q.thumb.length < 60000 && /^data:image\/(jpeg|webp|png);base64,[\w+/=]+$/.test(q.thumb) ? { thumb: q.thumb } : {}) }] : []; });
  const some = (v: unknown) => list(v, 500).filter((id): id is string => typeof id === "string" && !!template(id)), known = (id: unknown): id is string => typeof id === "string" && (id.startsWith(OWN) ? own.some((x) => OWN + x.id === id) : !!template(id));
  return { own: own.filter((x, i) => own.findIndex((y) => y.id === x.id) === i), sets: list(o.sets, 60).flatMap((s) => { const q = (s ?? {}) as Record<string, unknown>, ids = list(q.ids, 500).filter(known); return text(q.name, 60) && ids.length ? [{ name: text(q.name, 60), ids }] : []; }), off: some(o.off), ok: some(o.ok) };
}
/** Adds a catalogue file to the one in use. A product with the same number takes the place of the old one. */
export function merge(c: Catalogue, more: Catalogue): Catalogue {
  const ids = new Map<string, string>(), added = more.own.map((o) => { const old = c.own.find((x) => (o.sku && x.sku === o.sku) || x.id === o.id), id = old?.id ?? o.id; ids.set(OWN + o.id, OWN + id); return { ...o, id }; }), sets = more.sets.map((s) => ({ ...s, ids: s.ids.map((x) => ids.get(x) ?? x) }));
  return { own: [...added, ...c.own.filter((x) => !added.some((a) => a.id === x.id))].slice(0, LIMIT), sets: [...c.sets.map((s) => ({ ...s, ids: [...new Set([...s.ids, ...(sets.find((x) => x.name === s.name)?.ids ?? [])])] })), ...sets.filter((x) => !c.sets.some((s) => s.name === x.name))].slice(0, 60), off: [...new Set([...c.off, ...more.off])], ok: [...new Set([...c.ok, ...more.ok])].filter((id) => !c.off.includes(id) && !more.off.includes(id)) };
}

/* ---------- Many products at once, from a spreadsheet saved as CSV ---------- */
export const COLUMNS = ["number", "name", "category", "based on", "width", "height", "depth", "body material", "front material", "list", "note"] as const;
/** Quoted fields, commas or semicolons, and any line ending. */
export function csvRows(s: string): string[][] {
  const src = s.replace(/^\uFEFF/, ""), sep = (src.split(/\r?\n/, 1)[0].match(/;/g)?.length ?? 0) > (src.split(/\r?\n/, 1)[0].match(/,/g)?.length ?? 0) ? ";" : ",", out: string[][] = [[]]; let cell = "", quoted = false;
  for (let i = 0; i < src.length; i++) { const ch = src[i]; if (quoted) { if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') quoted = false; else cell += ch; } else if (ch === '"' && !cell) quoted = true; else if (ch === sep) { out.at(-1)!.push(cell); cell = ""; } else if (ch === "\n" || ch === "\r") { if (ch === "\r" && src[i + 1] === "\n") i++; out.at(-1)!.push(cell); cell = ""; out.push([]); } else cell += ch; }
  out.at(-1)!.push(cell); return out.map((r) => r.map((x) => x.trim())).filter((r) => r.some(Boolean));
}
/** Text that a spreadsheet would run as a formula is kept as text. */
const cell = (v: string | number) => { const s = String(v), safe = /^[=+@\t\r]|^-(?!\d+(\.\d+)?$)/.test(s) ? `'${s}` : s; return /[",\n\r;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe; };
/** All products as a sheet: open it in Excel, change or add rows, and bring it back. Sizes are in millimetres. */
export const toCsv = (c: Catalogue): string => "\uFEFF" + [COLUMNS.join(","), ...entries(c).filter((e) => template(e.tpl)!.gen !== "model").map((e) => { const all = sizeFor(e), open = ranges(e), [w, h, d] = (["w", "h", "d"] as const).map((k, i) => Math.round(open.find((x) => x.key === k)?.now ?? all[i])), looks = e.own?.piece.looks ?? template(e.tpl)!.looks; return [e.sku, e.name.en, e.group, e.tpl, w, h, d, looks.body?.m ?? "", looks.front?.m ?? "", c.sets.filter((s) => s.ids.includes(e.id)).map((s) => s.name)[0] ?? "", e.own?.note ?? ""].map(cell).join(","); })].join("\r\n");
/** Reads such a sheet. Rows that only repeat one of our own products are passed over; every row that cannot be used is reported with its line number. */
export function fromCsv(s: string): { c: Catalogue; added: number; same: number; wrong: L[] } {
  const [head = [], ...rows] = csvRows(s), at = (n: (typeof COLUMNS)[number]) => head.findIndex((x) => x.toLowerCase() === n), wrong: L[] = [], c: Catalogue = { ...noCatalogue, own: [], sets: [] }; let same = 0;
  const miss = (["name", "based on"] as const).filter((n) => at(n) < 0); if (miss.length) return { c, added: 0, same, wrong: [{ en: `The first row must hold the column names. Missing: ${miss.join(", ")}.`, ar: `الصف الأول يجب أن يحتوي على أسماء الأعمدة. ناقص: ${miss.join("، ")}.` }] };
  for (const [i, r] of rows.entries()) {
    const line = i + 2, get = (n: (typeof COLUMNS)[number]) => (at(n) < 0 ? "" : r[at(n)] ?? "").replace(/^'(?=[=+@-])/, ""), no = (en: string, ar: string) => { wrong.push({ en: `Row ${line}: ${en}`, ar: `الصف ${line}: ${ar}` }); }, t = template(get("based on"));
    if (!t || t.gen === "model") { no(`“${get("based on")}” is not one of our products.`, `«${get("based on")}» ليس من منتجاتنا.`); continue; }
    const ours_ = get("number") === skuOf(t), raw: Raw = {}, open = openSizes(t, {}); let bad = false;
    for (const [i, [col, key]] of ([["width", "w"], ["height", "h"], ["depth", "d"]] as const).entries()) { const v = get(col).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))), d = open.find((x) => x.key === key); if (!v) continue; const n = Number(v); if (!Number.isFinite(n) || n <= 0) { no(`${col} “${v}” is not a number.`, `«${v}» ليس رقمًا.`); bad = true; } else if (!d) { if (Math.abs(n - sizeFor(ours.find((x) => x.tpl === t.id) ?? { id: t.id, tpl: t.id } as Entry)[i]) > 1) { no(`the ${col} of this product is fixed.`, "هذا المقاس ثابت في هذا المنتج."); bad = true; } } else if (n < d.min || n > d.max) { no(`${col} must be ${d.min} to ${d.max} mm for this product.`, `المقاس يجب أن يكون بين ${d.min} و${d.max} مم لهذا المنتج.`); bad = true; } else if (Math.abs(n - d.now) >= 1) raw[key] = n; }
    const looks: Looks = { ...t.looks }; for (const [col, role] of [["body material", "body"], ["front material", "front"]] as const) { const v = get(col); if (!v || looks[role]?.m === v) continue; const m = materials.find((x) => x.id === v); if (!m) { no(`“${v}” is not one of the materials.`, `«${v}» ليس من الخامات.`); bad = true; } else looks[role] = { m: m.id, f: "raw" }; }
    if (bad) continue; const plain = ours_ && !Object.keys(raw).length && JSON.stringify(looks) === JSON.stringify(t.looks) && get("name") === t.label.en;
    const id = plain ? t.id : `${OWN}r${line}`, set = get("list").slice(0, 60); if (set) { const old = c.sets.find((x) => x.name === set); if (old) old.ids.push(id); else c.sets.push({ name: set, ids: [id] }); }
    if (plain) { same++; continue; } if (!get("name")) { no("the name is empty.", "الاسم فارغ."); continue; }
    c.own.push({ id: `r${line}`, name: get("name").slice(0, 80), sku: ours_ ? `${skuOf(t)}-${line}` : get("number").slice(0, 40), group: (get("category") in groups ? get("category") : t.group) as Group, note: get("note").slice(0, 400), piece: { tpl: t.id, raw, looks, own: {} }, added: Date.now() });
  }
  return { c, added: c.own.length, same, wrong };
}
