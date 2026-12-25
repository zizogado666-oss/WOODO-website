import { readProject, uid, type Project } from "./project.ts";
import type { Quality } from "./stage.ts";
import { readCatalogue, type Catalogue } from "./catalogue.ts";
import { priceDefaults, sheetDefaults, type Prices, type SheetSet } from "./workshop.ts";

/* Everything is kept in this browser only. Prices live apart from projects, so no project file or drawing can carry them.
   shortcut: browser storage holds roughly 5 MB and one device, move to accounts when more than one person needs the same projects */
const P = "woodo-pro/p/", THUMB = "woodo-pro/t/", LAST = "woodo-pro/last";
const read = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? "null"); } catch { return null; } };
/** False when the browser refuses (storage full or switched off), so the screen can say so. */
export const write = (k: string, v: unknown): boolean => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export const saveProject = (p: Project) => write(P + p.id, p) && write(LAST, p.id);
export const saveThumb = (id: string, url: string) => write(THUMB + id, url);
export const loadProject = (id: string) => readProject(read(P + id));
export const isKeyOf = (key: string | null, id: string) => key === P + id;
export const removeProject = (id: string) => { localStorage.removeItem(P + id); localStorage.removeItem(THUMB + id); };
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
export function loadPrices(): Prices {
  const o = (read(PRICES) ?? {}) as Partial<Prices>, d = priceDefaults, unit: Prices["unit"] = {};
  for (const [k, x] of Object.entries(o.unit ?? {})) if (x && typeof x.v === "number" && x.v >= 0 && Number.isFinite(x.v)) unit[k] = { v: x.v, on: String(x.on ?? "").slice(0, 10), ...(typeof x.by === "string" && x.by ? { by: x.by.slice(0, 60) } : {}) };
  const sizes: NonNullable<Prices["sizes"]> = {}; for (const [k, x] of Object.entries(o.sizes ?? {})) if (Array.isArray(x) && x.length === 2 && x.every((v) => typeof v === "number" && v >= 300 && v <= 6000)) sizes[k] = [x[0], x[1]];
  return { unit, sizes, waste: n(o.waste, 0, 200, d.waste), overhead: n(o.overhead, 0, 300, d.overhead), margin: n(o.margin, 0, 90, d.margin), vat: n(o.vat, 0, 50, d.vat), spare: n(o.spare, 0, 60, d.spare!) };
}
export const savePrices = (p: Prices) => write(PRICES, p);
export function loadSheet(): SheetSet {
  const o = (read(SHEET) ?? {}) as Partial<SheetSet>, d = sheetDefaults;
  return { l: n(o.l, 300, 6000, d.l), w: n(o.w, 300, 6000, d.w), kerf: n(o.kerf, 0, 20, d.kerf), trim: n(o.trim, 0, 100, d.trim), keep: n(o.keep, 0, 3000, d.keep) };
}
export const saveSheet = (s: SheetSet) => write(SHEET, s);

export const loadCatalogue = () => readCatalogue(read("woodo-pro/catalogue")), saveCatalogue = (c: Catalogue) => write("woodo-pro/catalogue", c);

export type Theme = "dark" | "light" | "warm";
export type Mode = "quick" | "design" | "room" | "make";
export type Ui = { theme: Theme; left: number; right: number; dock: number; open: { left: boolean; right: boolean; dock: boolean };
  /** Shows cut lists, the price list, costs and single boards. On, because this is the owner's own edition: it must be off before customers get the studio. */ pro: boolean; /** How the screen is arranged for the work at hand. The design is the same in all of them. */ mode: Mode; quality: Quality; liked: string[]; recent: string[] };
export const uiDefaults: Ui = { theme: "warm", left: 280, right: 300, dock: 260, open: { left: true, right: true, dock: false }, pro: true, mode: "design", quality: "auto", liked: [], recent: [] };
const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 200) : []);
export function loadUi(): Ui {
  const o = (read(UI) ?? {}) as Partial<Ui>, d = uiDefaults, open = (o.open ?? {}) as Partial<Ui["open"]>;
  return {
    theme: o.theme === "light" || o.theme === "dark" ? o.theme : "warm", left: n(o.left, 220, 460, d.left), right: n(o.right, 260, 480, d.right), dock: n(o.dock, 140, 700, d.dock),
    open: { left: open.left !== false, right: open.right !== false, dock: open.dock === true },
    pro: (o as { tools?: boolean }).tools !== false, mode: (["quick", "design", "room", "make"] as const).find((m) => m === o.mode) ?? "design", quality: (["performance", "balanced", "studio", "cinematic"] as const).find((q) => q === o.quality) ?? "auto", liked: ids(o.liked), recent: ids(o.recent),
  };
}
export const saveUi = (u: Ui) => write(UI, { ...u, tools: u.pro });

export function download(name: string, data: Blob | string) {
  const url = typeof data === "string" ? data : URL.createObjectURL(data), a = document.createElement("a");
  a.href = url; a.download = name.replace(/[\\/:*?"<>|]+/g, "-"); a.click();
  if (typeof data !== "string") setTimeout(() => URL.revokeObjectURL(url), 10000);
}
