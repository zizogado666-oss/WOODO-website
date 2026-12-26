import { CARE, type Care } from "./corners.ts";
import { readProject, uid, type Project } from "./project.ts";
import type { Quality } from "./stage.ts";
import { readCatalogue, type Catalogue } from "./catalogue.ts";
import { buyers, priceDefaults, type Buyer, type Price, type Prices } from "./costing.ts";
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
const word = (v: unknown, max = 60) => (typeof v === "string" ? v.slice(0, max) : ""), day = (v: unknown) => word(v, 10);
function readPrice(x: Price): Price {
  const out: Price = { v: x.v, on: day(x.on) }; for (const k of ["by", "brand", "sku", "alt"] as const) if (word(x[k])) out[k] = word(x[k]); for (const k of ["pack", "min", "lead", "have"] as const) if (typeof x[k] === "number" && x[k]! > 0 && x[k]! < 1e7) out[k] = x[k];
  if (Array.isArray(x.was) && x.was.length) out.was = x.was.filter((w) => typeof w?.v === "number").slice(0, 10).map((w) => ({ v: w.v, on: day(w.on) })); return out;
}
export function loadPrices(): Prices {
  const o = (read(PRICES) ?? {}) as Partial<Prices>, d = priceDefaults, unit: Prices["unit"] = {};
  for (const [k, x] of Object.entries(o.unit ?? {})) if (x && typeof x.v === "number" && x.v >= 0 && Number.isFinite(x.v)) unit[k] = readPrice(x);
  const sizes: NonNullable<Prices["sizes"]> = {}; for (const [k, x] of Object.entries(o.sizes ?? {})) if (Array.isArray(x) && x.length === 2 && x.every((v) => typeof v === "number" && v >= 300 && v <= 6000)) sizes[k] = [x[0], x[1]];
  return { unit, sizes, waste: n(o.waste, 0, 200, d.waste), overhead: n(o.overhead, 0, 300, d.overhead), margin: n(o.margin, 0, 90, d.margin), vat: n(o.vat, 0, 50, d.vat), spare: n(o.spare, 0, 60, d.spare!), how: o.how === "markup" ? "markup" : "margin", rework: n(o.rework, 0, 50, 0), fee: n(o.fee, 0, 30, 0), commission: n(o.commission, 0, 50, 0), vatIn: o.vatIn === true, kinds: Object.fromEntries(Object.entries(o.kinds ?? {}).filter(([k, v]) => k in buyers && typeof v === "number" && v >= 0 && v <= 300)), ...(o.other && word(o.other.code, 4) && o.other.rate > 0 ? { other: { code: word(o.other.code, 4), rate: o.other.rate, on: day(o.other.on) } } : {}) };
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
  const o = (read(JOB + id) ?? {}) as Partial<Job>, d = newJob(), num = (v: unknown) => typeof v === "number" && Number.isFinite(v), held: Job["held"] = {}, sheet = (s: Sheet) => s && num(s.size?.l) && num(s.size?.w) && Array.isArray(s.laid) && s.laid.every((p: Laid) => typeof p?.key === "string" && [p.x, p.y, p.l, p.w].every(num));
  for (const [k, v] of Object.entries(o.held ?? {})) if (Array.isArray(v)) held[k] = v.filter(sheet).map((s) => ({ size: s.size, key: word(s.key, 80), ...(word(s.from) ? { from: word(s.from) } : {}), laid: s.laid, free: [], cuts: [], held: true }));
  return { sale: { buyer: o.sale && o.sale.buyer in buyers ? (o.sale.buyer as Buyer) : d.sale.buyer, off: n(o.sale?.off, 0, 90, 0) }, held, releases: (Array.isArray(o.releases) ? o.releases : []).filter((r: Release) => r && num(r.rev)).slice(-50).map((r) => ({ rev: r.rev, on: day(r.on), print: word(r.print, 20), rules: n(r.rules, 1, 1e6, 1), warnings: n(r.warnings, 0, 1e4, 0), ...(word(r.note, 200) ? { note: word(r.note, 200) } : {}) })), ...(word(o.cut, 40) ? { cut: word(o.cut, 40) } : {}),
    at: Object.fromEntries(Object.entries(o.at ?? {}).filter(([k, v]) => k.length < 120 && (v as string) in stages)) as Record<string, Stage>, offer: { to: word(o.offer?.to, 120), days: n(o.offer?.days, 1, 365, 14), ready: word(o.offer?.ready, 120), terms: word(o.offer?.terms, 1000), each: o.offer?.each === true, sure: o.offer?.sure === true },
    offers: (Array.isArray(o.offers) ? o.offers : []).filter((x: Offered) => x && num(x.no) && num(x.final) && num(x.net)).slice(-50).map((x) => ({ no: x.no, on: day(x.on), to: word(x.to, 120), net: x.net, final: x.final, sure: x.sure === true, print: word(x.print, 20) })) };
}
export const saveJob = (id: string, j: Job) => write(JOB + id, j);
/** Everything about the workshop in one file, for another device or as a backup. It holds prices, so it is for the owner only. */
export const backup = () => JSON.stringify({ woodo: "workshop", v: 1, prices: loadPrices(), sheet: loadSheet(), shop: loadShop(), leftovers: loadScraps(), aim: loadAim(), jobs: Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith(JOB)).map((k) => [k.slice(JOB.length), read(k)])) }, null, 1);
export function restore(text: string): boolean {
  let o: Record<string, unknown>; try { o = JSON.parse(text); } catch { return false; } if (!o || o.woodo !== "workshop") return false; // written as they are, and checked when they are read
  return write(PRICES, o.prices) && write(SHEET, o.sheet) && write(SHOP, o.shop) && write(SCRAPS, o.leftovers) && write("woodo-pro/aim", o.aim) && Object.entries((o.jobs ?? {}) as object).every(([k, v]) => write(JOB + k.slice(0, 20), v));
}

export const loadCatalogue = () => readCatalogue(read("woodo-pro/catalogue")), saveCatalogue = (c: Catalogue) => write("woodo-pro/catalogue", c);

export type Theme = "dark" | "light" | "warm";
export type Mode = "quick" | "design" | "room" | "make";
/** The corner corrector: its limits, whether it suggests, and what it does while boards are moved. */
export type CornerSet = Care & { auto: boolean; watch: "off" | "tell" | "safe" };
export type Ui = { theme: Theme; left: number; right: number; dock: number; open: { left: boolean; right: boolean; dock: boolean };
  /** Shows cut lists, the price list, costs and single boards. On, because this is the owner's own edition: it must be off before customers get the studio. */ pro: boolean; /** How the screen is arranged for the work at hand. The design is the same in all of them. */ mode: Mode; quality: Quality; liked: string[]; recent: string[]; /** How often each product was put in a design on this device. */ used: Record<string, number>; corner: CornerSet };
export const uiDefaults: Ui = { theme: "warm", left: 280, right: 300, dock: 260, open: { left: true, right: true, dock: false }, pro: true, mode: "design", quality: "auto", liked: [], recent: [], used: {}, corner: { ...CARE, auto: true, watch: "tell" } };
/** Remembers that a product was put in a design. */
export const taken = (u: Ui, tpl: string): Ui => ({ ...u, recent: [tpl, ...u.recent.filter((x) => x !== tpl)].slice(0, 12), used: { ...u.used, [tpl]: (u.used[tpl] ?? 0) + 1 } });
const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 200) : []);
export function loadUi(): Ui {
  const o = (read(UI) ?? {}) as Partial<Ui>, d = uiDefaults, open = (o.open ?? {}) as Partial<Ui["open"]>;
  return {
    theme: o.theme === "light" || o.theme === "dark" ? o.theme : "warm", left: n(o.left, 220, 460, d.left), right: n(o.right, 260, 480, d.right), dock: n(o.dock, 140, 700, d.dock),
    open: { left: open.left !== false, right: open.right !== false, dock: open.dock === true },
    pro: (o as { tools?: boolean }).tools !== false, mode: (["quick", "design", "room", "make"] as const).find((m) => m === o.mode) ?? "design", quality: (["performance", "balanced", "studio", "cinematic"] as const).find((q) => q === o.quality) ?? "auto", liked: ids(o.liked), recent: ids(o.recent), used: Object.fromEntries(Object.entries(o.used ?? {}).filter((x): x is [string, number] => Number.isFinite(x[1])).slice(0, 4000)), corner: readCorner(o.corner),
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
