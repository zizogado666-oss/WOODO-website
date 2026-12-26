import { CARE, type Care } from "./corners.ts";
import { readProject, uid, type Project } from "./project.ts";
import type { Quality } from "./stage.ts";
import { units, type Unit } from "./units.ts";
import { readCatalogue, type Catalogue } from "./catalogue.ts";
import { blocks, groups, type Block, type Group } from "./blocks.ts";
import { buyers, bys, priceDefaults, type Buyer, type By, type Extra, type Price, type Prices, type Spill } from "./costing.ts";
import { readPaid, readQuoted, readSnap, type Snap } from "./roomcost.ts";
import { readShop, type Shop } from "./making.ts";
import { aims, type Aim, type Laid, type Sheet } from "./nest.ts";
import { newJob, stages, type Job, type Offered, type Release, type Stage } from "./release.ts";
import { sheetDefaults, type Scrap, type SheetSet } from "./workshop.ts";

/* Everything is kept in this browser only. Prices live apart from projects, so no project file or drawing can carry them.
   shortcut: browser storage holds roughly 5 MB and one device, move to accounts when more than one person needs the same projects */
const P = "woodo-pro/p/", THUMB = "woodo-pro/t/", LAST = "woodo-pro/last";
const read = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? "null"); } catch { return null; } };
/** False when the browser refuses (storage full or switched off), so the screen can say so. */
export const write = (k: string, v: unknown): boolean => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export const saveProject = (p: Project) => write(P + p.id, p) && write(LAST, p.id);
/** Changes only the name of a project that is not open. The date stays, so the list keeps its order. */
export const renameProject = (id: string, name: string) => { const p = loadProject(id); return !!p && write(P + id, { ...p, name }); };
/** A second one of a project, with its picture. The one that is open stays the one that is open. */
export const copyProject = (id: string, name: string) => { const p = loadProject(id), n = p && asCopy(p, name), pic = read(THUMB + id); if (!n || !write(P + n.id, n)) return false; if (typeof pic === "string") write(THUMB + n.id, pic); return true; };
export const saveThumb = (id: string, url: string) => write(THUMB + id, url);
export const loadProject = (id: string) => readProject(read(P + id));
export const isKeyOf = (key: string | null, id: string) => key === P + id;
export const removeProject = (id: string) => { localStorage.removeItem(P + id); localStorage.removeItem(THUMB + id); localStorage.removeItem("woodo-pro/j/" + id); };
/** Saved projects, newest first. Ones that cannot be read are counted and left where they are. */
export function listProjects(): { all: { p: Project; thumb: string }[]; broken: number } {
  let keys: string[] = [], broken = 0;
  try { keys = Object.keys(localStorage).filter((k) => k.startsWith(P)); } catch { /* storage is off */ }
  const all = keys.flatMap((k) => { const p = readProject(read(k)), t = read(THUMB + k.slice(P.length)); if (!p) { broken++; return []; } return [{ p, thumb: typeof t === "string" && t.startsWith("data:image/") ? t : "" }]; });
  return { all: all.sort((a, b) => b.p.updated - a.p.updated), broken };
}
export const lastProject = (): Project | null => { const last = read(LAST); return typeof last === "string" ? loadProject(last) : null; };
export const asCopy = (p: Project, name: string): Project => ({ ...p, id: uid(), name, updated: Date.now() });

const n = (v: unknown, lo: number, hi: number, or: number) => (typeof v === "number" && v >= lo && v <= hi ? v : or);
const PRICES = "woodo-pro/prices", SHEET = "woodo-pro/sheet", UI = "woodo-pro/ui";
const word = (v: unknown, max = 60) => (typeof v === "string" ? v.slice(0, max) : ""), day = (v: unknown) => word(v, 10), code = (v: unknown) => (/^[A-Z]{3}$/.test(word(v, 4)) ? word(v, 3) : "");
function readPrice(x: Price): Price {
  const out: Price = { v: x.v, on: day(x.on) }; for (const k of ["by", "brand", "sku", "alt", "grade"] as const) if (word(x[k])) out[k] = word(x[k]); if (word(x.note, 200)) out.note = word(x.note, 200); if (code(x.cur)) out.cur = code(x.cur); if (/^\d{4}-\d\d-\d\d$/.test(day(x.from))) out.from = day(x.from); if (x.whole === true) out.whole = true; if (x.way === "day" || x.way === "job" || x.way === "hour") out.way = x.way; for (const k of ["pack", "min", "lead", "have"] as const) if (typeof x[k] === "number" && x[k]! > 0 && x[k]! < 1e7) out[k] = x[k];
  if (Array.isArray(x.was) && x.was.length) out.was = x.was.filter((w) => typeof w?.v === "number").slice(0, 10).map((w) => ({ v: w.v, on: day(w.on), ...(code(w.cur) ? { cur: code(w.cur) } : {}) })); return out;
}
export function loadPrices(): Prices {
  const o = (read(PRICES) ?? {}) as Partial<Prices>, d = priceDefaults, unit: Prices["unit"] = {};
  for (const [k, x] of Object.entries(o.unit ?? {})) if (x && typeof x.v === "number" && x.v >= 0 && Number.isFinite(x.v)) unit[k] = readPrice(x);
  const sizes: NonNullable<Prices["sizes"]> = {}; for (const [k, x] of Object.entries(o.sizes ?? {})) if (Array.isArray(x) && x.length === 2 && x.every((v) => typeof v === "number" && v >= 300 && v <= 6000)) sizes[k] = [x[0], x[1]];
  // Delivery and installation were one price before. It stays the price of both until the owner parts them, so no total changes by itself.
  if (o.split !== true && unit.delivery && !unit["labour:site"]) unit["labour:site"] = { v: 0, on: unit.delivery.on, way: "job", note: "Included in the price of delivery" };
  const rates = Object.fromEntries(Object.entries(o.rates ?? {}).filter(([k, x]) => code(k) && x && typeof x.rate === "number" && x.rate > 0 && Number.isFinite(x.rate)).map(([k, x]) => [k, { rate: x.rate, on: day(x.on) }])), wastes = Object.fromEntries((["band", "glass", "stone", "fabric", "metal", "finish", "floor"] as Spill[]).map((k) => [k, n(o.wastes?.[k], 0, 200, 0)]).filter(([, v]) => v)), extras = (Array.isArray(o.extras) ? o.extras.slice(0, 60) : []).filter((x: Extra) => x && word(x.id, 12) && word(x.name, 80) && x.by in bys && blocks.includes(x.block)).map((x: Extra) => ({ id: word(x.id, 12), name: word(x.name, 80), by: x.by as By, block: x.block as Block })), skip = (Array.isArray(o.skip) ? o.skip : []).filter((g): g is Group => g in groups);
  const more: Partial<Prices> = { split: true, ...(code(o.cur) && o.cur !== "EGP" ? { cur: o.cur } : {}), ...(Object.keys(rates).length ? { rates } : {}), ...(Object.keys(wastes).length ? { wastes } : {}), ...(o.base === "make" || o.base === "work" ? { base: o.base } : {}), ...(skip.length ? { skip } : {}), ...(extras.length ? { extras } : {}), ...(o.scope ? { scope: { bought: o.scope.bought !== false, decor: o.scope.decor === true, shell: o.scope.shell === true } } : {}), day: n(o.day, 1, 24, 8), site: n(o.site, 0, 2000, 45), sand: n(o.sand, 0, 100, 40) };
  return { ...more, unit, sizes, waste: n(o.waste, 0, 200, d.waste), overhead: n(o.overhead, 0, 300, d.overhead), margin: n(o.margin, 0, 90, d.margin), vat: n(o.vat, 0, 50, d.vat), spare: n(o.spare, 0, 60, d.spare!), how: o.how === "markup" ? "markup" : "margin", rework: n(o.rework, 0, 50, 0), fee: n(o.fee, 0, 30, 0), commission: n(o.commission, 0, 50, 0), vatIn: o.vatIn === true, kinds: Object.fromEntries(Object.entries(o.kinds ?? {}).filter(([k, v]) => k in buyers && typeof v === "number" && v >= 0 && v <= 300)), ...(o.other && word(o.other.code, 4) && o.other.rate > 0 ? { other: { code: word(o.other.code, 4), rate: o.other.rate, on: day(o.other.on) } } : {}) };
}
export const savePrices = (p: Prices) => write(PRICES, p);
export function loadSheet(): SheetSet {
  const o = (read(SHEET) ?? {}) as Partial<SheetSet>, d = sheetDefaults;
  return { l: n(o.l, 300, 6000, d.l), w: n(o.w, 300, 6000, d.w), kerf: n(o.kerf, 0, 20, d.kerf), trim: n(o.trim, 0, 100, d.trim), keep: n(o.keep, 0, 3000, d.keep) };
}
export const saveSheet = (s: SheetSet) => write(SHEET, s);

const SHOP = "woodo-pro/shop", SCRAPS = "woodo-pro/leftovers", JOB = "woodo-pro/j/";
export const readScraps = (v: unknown): Scrap[] => (Array.isArray(v) ? v.slice(0, 2000) : []).filter((x) => x && typeof x.id === "string" && typeof x.m === "string" && [x.t, x.l, x.w].every((q) => typeof q === "number" && q > 0 && q < 1e4)).map((x) => ({ id: word(x.id, 12), m: word(x.m, 40), t: x.t, l: x.l, w: x.w, value: n(x.value, 0, 1e7, 0), on: day(x.on), ...(word(x.where) ? { where: word(x.where) } : {}), ...(word(x.from) ? { from: word(x.from) } : {}), ...(word(x.kept) ? { kept: word(x.kept) } : {}), ...(x.used ? { used: { on: day(x.used.on), by: word(x.used.by), id: word(x.used.id) } } : {}) }));
export const loadShop = (): Shop => readShop(read(SHOP)), saveShop = (s: Shop) => write(SHOP, s), loadScraps = () => readScraps(read(SCRAPS)), saveScraps = (s: Scrap[]) => write(SCRAPS, s);
export const loadAim = (): Aim => { const a = read("woodo-pro/aim"); return typeof a === "string" && a in aims ? (a as Aim) : "sheets"; }, saveAim = (a: Aim) => write("woodo-pro/aim", a);
/** The owner's record of one project: who it is for, layouts set by hand and what was released. */
export function loadJob(id: string): Job {
  const got = read(JOB + id) as Partial<Job> | null, o = got ?? {}, fresh = got ? null : loadUi().fresh, d = newJob(), num = (v: unknown) => typeof v === "number" && Number.isFinite(v), held: Job["held"] = {}, sheet = (s: Sheet) => s && num(s.size?.l) && num(s.size?.w) && Array.isArray(s.laid) && s.laid.every((p: Laid) => typeof p?.key === "string" && [p.x, p.y, p.l, p.w].every(num));
  for (const [k, v] of Object.entries(o.held ?? {})) if (Array.isArray(v)) held[k] = v.filter(sheet).map((s) => ({ size: s.size, key: word(s.key, 80), ...(word(s.from) ? { from: word(s.from) } : {}), laid: s.laid, free: [], cuts: [], held: true }));
  return { sale: { buyer: o.sale && o.sale.buyer in buyers ? (o.sale.buyer as Buyer) : d.sale.buyer, off: n(o.sale?.off, 0, 90, 0), ...(o.sale?.n ? { n: Object.fromEntries(Object.entries(o.sale.n).filter(([k, v]) => k.length <= 12 && typeof v === "number" && v > 0 && v < 1e7)) } : {}) }, held, releases: (Array.isArray(o.releases) ? o.releases : []).filter((r: Release) => r && num(r.rev)).slice(-50).map((r) => ({ rev: r.rev, on: day(r.on), print: word(r.print, 20), rules: n(r.rules, 1, 1e6, 1), warnings: n(r.warnings, 0, 1e4, 0), ...(word(r.note, 200) ? { note: word(r.note, 200) } : {}) })), ...(word(o.cut, 40) ? { cut: word(o.cut, 40) } : {}),
    at: Object.fromEntries(Object.entries(o.at ?? {}).filter(([k, v]) => k.length < 120 && (v as string) in stages)) as Record<string, Stage>, offer: { to: word(o.offer?.to, 120), days: n(o.offer?.days, 1, 365, fresh?.days ?? 14), ready: word(o.offer?.ready, 120), terms: word(o.offer?.terms ?? fresh?.terms, 1000), each: o.offer?.each === true, sure: o.offer?.sure === true },
    offers: (Array.isArray(o.offers) ? o.offers : []).filter((x: Offered) => x && num(x.no) && num(x.final) && num(x.net)).slice(-50).map((x) => ({ no: x.no, on: day(x.on), to: word(x.to, 120), net: x.net, final: x.final, sure: x.sure === true, print: word(x.print, 20), ...(readQuoted(x.paper) ? { paper: readQuoted(x.paper) } : {}), ...(readSnap(x.snap) ? { snap: readSnap(x.snap)! } : {}) })),
    snaps: (Array.isArray(o.snaps) ? o.snaps : []).slice(-60).map(readSnap).filter((x): x is Snap => !!x), paid: readPaid(o.paid) };
}
export const saveJob = (id: string, j: Job) => write(JOB + id, j);
/** Everything about the workshop in one file, for another device or as a backup. It holds prices, so it is for the owner only. */
export const backup = () => JSON.stringify({ woodo: "workshop", v: 1, prices: loadPrices(), sheet: loadSheet(), shop: loadShop(), leftovers: loadScraps(), aim: loadAim(), jobs: Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith(JOB)).map((k) => [k.slice(JOB.length), read(k)])) }, null, 1);
export function restore(text: string): boolean {
  let o: Record<string, unknown>; try { o = JSON.parse(text); } catch { return false; } if (!o || o.woodo !== "workshop") return false; // written as they are, and checked when they are read
  return write(PRICES, o.prices) && write(SHEET, o.sheet) && write(SHOP, o.shop) && write(SCRAPS, o.leftovers) && write("woodo-pro/aim", o.aim) && Object.entries((o.jobs ?? {}) as object).every(([k, v]) => write(JOB + k.slice(0, 20), v));
}

/** Every project, setting and price in this browser in one file. For the owner only: it holds prices. */
export const backupAll = () => JSON.stringify({ woodo: "everything", v: 1, on: new Date().toISOString().slice(0, 10), all: Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith("woodo-pro/")).map((k) => [k, read(k)])) });
export type Whole = { on: string; projects: number; all: Record<string, unknown> };
export function readWhole(text: string): Whole | null { try { const o = JSON.parse(text); if (o?.woodo !== "everything" || !o.all || typeof o.all !== "object") return null; const all = Object.fromEntries(Object.entries(o.all as Record<string, unknown>).filter(([k]) => k.startsWith("woodo-pro/") && k.length < 80)); return { on: day(o.on), projects: Object.keys(all).filter((k) => k.startsWith(P)).length, all }; } catch { return null; } }
/** Brings projects back. One that is still here and differs comes in beside it as a copy, so nothing is lost. Prices, rules and settings are replaced only when asked. */
export function restoreAll(w: Whole, settings: boolean, copyName: (n: string) => string): { added: number; copied: number; same: number; failed: number } {
  const out = { added: 0, copied: 0, same: 0, failed: 0 }, put = (k: string, v: unknown) => { if (!write(k, v)) { out.failed++; return false; } return true; };
  for (const [k, v] of Object.entries(w.all)) { if (!k.startsWith(P)) continue; const p = readProject(v); if (!p) { out.failed++; continue; } const id = k.slice(P.length), here = read(k), extras = (to: string) => { for (const e of [THUMB, JOB]) if (w.all[e + id] !== undefined) put(e + to, w.all[e + id]); }; if (here && JSON.stringify(here) === JSON.stringify(v)) { out.same++; continue; } if (!here) { if (put(k, v)) { extras(id); out.added++; } continue; } const c = asCopy(p, copyName(p.name)); if (put(P + c.id, c)) { extras(c.id); out.copied++; } }
  if (settings) for (const [k, v] of Object.entries(w.all)) if (![P, THUMB, JOB, LAST].some((x) => k.startsWith(x))) put(k, v);
  return out;
}
/** Characters kept in this browser: in all, and by project. Browsers allow about five million. */
export const usage = () => { let all = 0; const by = new Map<string, number>(); for (const k of Object.keys(localStorage)) { const n = k.length + (localStorage.getItem(k)?.length ?? 0); all += n; const id = [P, THUMB, JOB].find((x) => k.startsWith(x)); if (id) by.set(k.slice(id.length), (by.get(k.slice(id.length)) ?? 0) + n); } return { all, by }; };

export const loadCatalogue = () => readCatalogue(read("woodo-pro/catalogue")), saveCatalogue = (c: Catalogue) => write("woodo-pro/catalogue", c);

export type Theme = "dark" | "light" | "warm";
export type Mode = "quick" | "design" | "room" | "make";
/** The corner corrector: its limits, whether it suggests, and what it does while boards are moved. */
export type CornerSet = Care & { auto: boolean; watch: "off" | "tell" | "safe" };
export type Ui = { theme: Theme; left: number; right: number; dock: number; open: { left: boolean; right: boolean; dock: boolean };
  /** Shows cut lists, the price list, costs and single boards. On, because this is the owner's own edition: it must be off before customers get the studio. */ pro: boolean; /** How the screen is arranged for the work at hand. The design is the same in all of them. */ mode: Mode; quality: Quality; liked: string[]; recent: string[]; /** How often each product was put in a design on this device. */ used: Record<string, number>; corner: CornerSet; /** Width of the room cost beside the drawing. */ cost: number; /** How the drawing helps while things are moved. */ draw: { grid: boolean; dims: boolean; snap: boolean; step: number };
  /** What a new project starts with. A height of 0 leaves each kind of room its own. */ fresh: { unit: Unit; h: number; days: number; terms: string }; /** What a picture starts with. */ shot: { care: string; type: string; shape: string } };
export const uiDefaults: Ui = { theme: "warm", left: 280, right: 300, dock: 260, open: { left: true, right: true, dock: false }, pro: true, mode: "design", quality: "auto", liked: [], recent: [], used: {}, corner: { ...CARE, auto: true, watch: "tell" }, cost: 440, draw: { grid: true, dims: true, snap: true, step: 10 }, fresh: { unit: "cm", h: 0, days: 14, terms: "" }, shot: { care: "80", type: "image/png", shape: "1600x1200" } };
/** Remembers that a product was put in a design. */
export const taken = (u: Ui, tpl: string): Ui => ({ ...u, recent: [tpl, ...u.recent.filter((x) => x !== tpl)].slice(0, 12), used: { ...u.used, [tpl]: (u.used[tpl] ?? 0) + 1 } });
const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 200) : []);
export function loadUi(): Ui {
  const o = (read(UI) ?? {}) as Partial<Ui>, d = uiDefaults, open = (o.open ?? {}) as Partial<Ui["open"]>;
  return {
    theme: o.theme === "light" || o.theme === "dark" ? o.theme : "warm", left: n(o.left, 220, 460, d.left), right: n(o.right, 260, 480, d.right), dock: n(o.dock, 140, 700, d.dock),
    open: { left: open.left !== false, right: open.right !== false, dock: open.dock === true },
    pro: (o as { tools?: boolean }).tools !== false, mode: (["quick", "design", "room", "make"] as const).find((m) => m === o.mode) ?? "design", quality: (["performance", "balanced", "studio", "cinematic"] as const).find((q) => q === o.quality) ?? "auto", liked: ids(o.liked), recent: ids(o.recent), used: Object.fromEntries(Object.entries(o.used ?? {}).filter((x): x is [string, number] => Number.isFinite(x[1])).slice(0, 4000)), corner: readCorner(o.corner), cost: n(o.cost, 340, 640, d.cost), draw: { grid: o.draw?.grid !== false, dims: o.draw?.dims !== false, snap: o.draw?.snap !== false, step: [1, 5, 10, 50].find((x) => x === o.draw?.step) ?? 10 },
    fresh: { unit: units.find((u) => u === o.fresh?.unit) ?? d.fresh.unit, h: o.fresh?.h ? n(o.fresh.h, 2000, 6000, 0) : 0, days: n(o.fresh?.days, 1, 365, d.fresh.days), terms: word(o.fresh?.terms, 1000) }, shot: { care: ["24", "80", "r100", "r420"].find((x) => x === o.shot?.care) ?? d.shot.care, type: ["image/png", "image/jpeg", "image/webp"].find((x) => x === o.shot?.type) ?? d.shot.type, shape: /^\d{3,4}x\d{3,4}$/.test(o.shot?.shape ?? "") ? o.shot!.shape : d.shot.shape },
  };
}
const readCorner = (v: unknown): CornerSet => { const o = (v ?? {}) as Partial<CornerSet>, d = uiDefaults.corner; return { gap: n(o.gap, 0.1, 30, d.gap), line: n(o.line, 0.1, 30, d.line), angle: n(o.angle, 0.1, 10, d.angle), reach: n(o.reach, 0.5, 3, d.reach), strict: o.strict === true, auto: o.auto !== false, watch: o.watch === "off" || o.watch === "safe" ? o.watch : "tell" }; };
export const saveUi = (u: Ui) => write(UI, { ...u, tools: u.pro });

/** Only there in the desktop program (desktop/preload.cjs): saves the page as a PDF. */
export const desktop = (globalThis as { woodo?: { pdf: (name: string) => Promise<"saved" | "canceled" | "failed"> } }).woodo;

export function download(name: string, data: Blob | string) {
  const url = typeof data === "string" ? data : URL.createObjectURL(data), a = document.createElement("a");
  a.href = url; a.download = name.replace(/[\\/:*?"<>|]+/g, "-"); a.click();
  if (typeof data !== "string") setTimeout(() => URL.revokeObjectURL(url), 10000);
}
