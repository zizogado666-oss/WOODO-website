import type { L } from "@/lib/i18n";

/* Lays boards on sheets the way a panel saw cuts them: every cut runs straight from one edge of the piece on the saw to the other. Knows nothing about furniture or prices beyond what it is given. */

export type Rect = { x: number; y: number; l: number; w: number };
export type Need = { key: string; code: string; l: number; w: number; /** May be turned a quarter, because the material has no grain. */ turn: boolean };
export type Laid = Rect & { key: string; code: string; turned: boolean };
/** One saw cut. "x" runs along the length of the sheet, "y" across it. */
export type Cut = { x: number; y: number; len: number; dir: "x" | "y"; trim?: true };
export type Sheet = { size: { l: number; w: number }; /** Price key of a new sheet. */ key: string; /** The leftover it is cut from, instead of a new sheet. */ from?: string; laid: Laid[]; free: Rect[]; cuts: Cut[]; /** Set by hand and kept. */ held?: true };
export type Size = { key: string; l: number; w: number; price: number | null };
export type Bin = { id: string; l: number; w: number; value: number };
export type Ask = { needs: Need[]; sizes: Size[]; bins: Bin[]; kerf: number; trim: number; /** A leftover this wide and long is worth keeping. */ keep: number; /** Minutes for one sheet and for one metre of cutting. */ perSheet: number; perMetre: number };

export type Aim = "sheets" | "cost" | "waste" | "time" | "cuts" | "left" | "best";
export const aims: Record<Aim, L> = { sheets: { en: "Fewest sheets", ar: "أقل عدد ألواح" }, cost: { en: "Lowest material cost", ar: "أقل تكلفة خامات" }, waste: { en: "Least waste", ar: "أقل هالك" }, time: { en: "Shortest sawing time", ar: "أقل وقت قص" }, cuts: { en: "Fewest cuts", ar: "أقل عدد قصات" }, left: { en: "Largest leftover to keep", ar: "أكبر بقية صالحة" }, best: { en: "Balanced", ar: "متوازن" } };
/** What a layout uses and leaves, in mm² and mm. Opened = boards + saw cuts + trimmed edges + leftovers kept + waste. */
export type Measure = { sheets: number; bins: number; opened: number; boards: number; kerf: number; trim: number; keep: number; waste: number; biggest: number; metres: number; cuts: number; minutes: number; cost: number | null };

const E = 0.05, area = (r: { l: number; w: number }) => r.l * r.w;
/** The trimmed part of a sheet that can be used. A leftover has clean edges already. */
export const inside = (s: { size: { l: number; w: number }; from?: string }, trim: number): Rect => (s.from ? { x: 0, y: 0, ...s.size } : { x: trim, y: trim, l: s.size.l - 2 * trim, w: s.size.w - 2 * trim });
const trims = (s: { size: { l: number; w: number }; from?: string }, trim: number): Cut[] => { const { l, w } = s.size; return s.from || !trim ? [] : [{ x: 0, y: trim, len: l, dir: "x", trim: true }, { x: 0, y: w - trim, len: l, dir: "x", trim: true }, { x: trim, y: 0, len: w, dir: "y", trim: true }, { x: l - trim, y: 0, len: w, dir: "y", trim: true }]; };

const SORTS: ((a: Need, b: Need) => number)[] = [(a, b) => area(b) - area(a), (a, b) => b.w - a.w || b.l - a.l, (a, b) => b.l - a.l || b.w - a.w, (a, b) => Math.max(b.l, b.w) - Math.max(a.l, a.w) || area(b) - area(a)];
const SPLITS = ["short", "long", "area", "rip", "cross"] as const, SCORES = [(r: Rect, l: number, w: number) => Math.min(r.l - l, r.w - w), (r: Rect, l: number, w: number) => r.w - w + (r.l - l) / 1e4, (r: Rect, l: number, w: number) => area(r) - l * w];
type Way = { split: (typeof SPLITS)[number]; score: number };
type Free = Rect & { path: string };
type Open = { s: Sheet; free: Free[]; cuts: (Cut & { path: string })[] };

/** One layout: every board goes where it fits best, and each place it leaves is a clean rectangle. */
function lay(needs: Need[], ask: Ask, size: Size, way: Way): Sheet[] {
  const open: Open[] = [], start = (s: Sheet): Open => ({ s, free: [{ ...inside(s, ask.trim), path: "" }], cuts: [] }), bins = ask.bins.map((b) => start({ size: { l: b.l, w: b.w }, key: size.key, from: b.id, laid: [], free: [], cuts: [] })), score = SCORES[way.score];
  for (const p of needs) {
    type At = { o: Open; r: Free; l: number; w: number; turned: boolean; score: number }; let best = null as At | null;
    const look = (o: Open) => { for (const r of o.free) for (const turned of p.turn && p.l !== p.w ? [false, true] : [false]) { const l = turned ? p.w : p.l, w = turned ? p.l : p.w; if (l > r.l + E || w > r.w + E) continue; const n = score(r, l, w); if (!best || n < best.score) best = { o, r, l, w, turned, score: n }; } };
    bins.forEach(look); if (!best) open.forEach(look); if (!best) { const o = start({ size: { l: size.l, w: size.w }, key: size.key, laid: [], free: [], cuts: [] }); open.push(o); look(o); } if (!best) continue; // checked before: every board fits a new sheet
    const { o, r, l, w, turned } = best, restL = r.l - l - ask.kerf, restW = r.w - w - ask.kerf, first = way.split === "rip" ? false : way.split === "cross" ? true : way.split === "area" ? restL * r.w > restW * r.l : way.split === "short" ? restL > restW : restL <= restW; // first: cut the full width before the length
    o.s.laid.push({ key: p.key, code: p.code, x: r.x, y: r.y, l, w, turned }); o.free.splice(o.free.indexOf(r), 1);
    if (r.l - l > E) o.cuts.push({ x: r.x + l, y: r.y, len: first ? r.w : w, dir: "y", path: r.path + (first ? 0 : 1) }); if (r.w - w > E) o.cuts.push({ x: r.x, y: r.y + w, len: first ? l : r.l, dir: "x", path: r.path + (first ? 1 : 0) });
    if (restL > 0) o.free.push({ x: r.x + l + ask.kerf, y: r.y, l: restL, w: first ? r.w : w, path: r.path + (first ? 3 : 2) }); if (restW > 0) o.free.push({ x: r.x, y: r.y + w + ask.kerf, l: first ? l : r.l, w: restW, path: r.path + (first ? 2 : 3) });
  }
  return [...bins, ...open].filter((o) => o.s.laid.length).map(({ s, free, cuts }) => ({ ...s, free: free.map(({ x, y, l, w }) => ({ x, y, l, w })), cuts: [...trims(s, ask.trim), ...cuts.sort((a, b) => (a.path < b.path ? -1 : 1)).map(({ path: _, ...c }) => c)] }));
}

export function measure(sheets: Sheet[], ask: Omit<Ask, "needs">): Measure {
  const fresh = sheets.filter((s) => !s.from), sum = (f: (s: Sheet) => number, of = sheets) => of.reduce((n, s) => n + f(s), 0), opened = sum((s) => area(s.size)), boards = sum((s) => s.laid.reduce((n, p) => n + area(p), 0)), trim = sum((s) => area(s.size) - area(inside(s, ask.trim))), good = sheets.flatMap((s) => offcuts(s, ask.keep)), keep = good.reduce((n, r) => n + area(r), 0);
  const kerf = Math.min(sum((s) => s.cuts.reduce((n, c) => n + (c.trim ? 0 : c.len * ask.kerf), 0)), Math.max(0, opened - boards - trim - keep)), metres = sum((s) => s.cuts.reduce((n, c) => n + c.len, 0)) / 1000, price = (s: Sheet) => ask.sizes.find((z) => z.key === s.key)?.price ?? null;
  return { sheets: fresh.length, bins: sheets.length - fresh.length, opened, boards, kerf, trim, keep, waste: Math.max(0, opened - boards - trim - keep - kerf), biggest: Math.max(0, ...good.map(area)), metres, cuts: sum((s) => s.cuts.length), minutes: fresh.length * ask.perSheet + metres * ask.perMetre, cost: fresh.some((s) => price(s) === null) ? null : sum((s) => price(s)!, fresh) + sum((s) => ask.bins.find((b) => b.id === s.from)?.value ?? 0, sheets.filter((s) => s.from)) };
}
/** Lower is better. Every aim starts from boards that are all placed; ties go to fewer sheets, then to the larger leftover. */
function rank(aim: Aim, m: Measure, one: number): number {
  const tie = (m.sheets + m.bins * 0.1) * 1e-3 - (m.biggest / one) * 1e-4, spent = m.cost ?? m.opened; // without a price, area stands in for cost
  return aim === "sheets" ? m.sheets * 10 + m.bins * 0.01 - m.biggest / one : aim === "cost" ? spent + tie : aim === "waste" ? (m.waste + m.kerf + m.trim) / one + tie : aim === "time" ? m.minutes + tie : aim === "cuts" ? m.cuts + tie : aim === "left" ? -m.biggest / one + (m.opened / one) * 0.02 : m.opened / one + 0.25 * (m.waste / one) + 0.002 * m.minutes - 0.2 * (m.biggest / one);
}
export type Found = { tries: number; by: Record<Aim, { sheets: Sheet[]; m: Measure; rank: number }> };
const chance = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
/** Tries layouts one after the other and gives the best so far for every aim, so it can be stopped at any time. The same boards always give the same answer. */
export function* search(ask: Ask, extra = 0): Generator<Found> {
  const out = { tries: 0, by: {} } as unknown as Found, list = Object.keys(aims) as Aim[], most = Math.max(...ask.sizes.map(area)), rand = chance(7);
  const fits = (n: Need, z: Size) => { const r = inside({ size: z }, ask.trim); return (n.l <= r.l && n.w <= r.w) || (n.turn && n.w <= r.l && n.l <= r.w); }, sizes = ask.sizes.filter((z) => ask.needs.every((n) => fits(n, z)));
  const take = (needs: Need[], z: Size, way: Way) => { const sheets = lay(needs, ask, z, way), m = measure(sheets, ask); for (const a of list) { const n = rank(a, m, most); if (!out.by[a] || n < out.by[a].rank - 1e-9) out.by[a] = { sheets, m, rank: n }; } out.tries++; };
  const ways = SPLITS.flatMap((split) => SCORES.map((_, score) => ({ split, score })));
  for (const way of ways) for (const by of SORTS) for (const z of sizes) { take([...ask.needs].sort(by), z, way); yield out; }
  for (let i = 0; i < extra && sizes.length; i++) { // near relatives of the good orders: a few boards change places
    const needs = [...ask.needs].sort(SORTS[i % SORTS.length]); for (let k = 0; k < 1 + needs.length / 6; k++) { const a = Math.floor(rand() * needs.length), b = Math.min(needs.length - 1, a + 1 + Math.floor(rand() * 5)); [needs[a], needs[b]] = [needs[b], needs[a]]; } take(needs, sizes[i % sizes.length], ways[Math.floor(rand() * ways.length)]); yield out;
  }
}
export function quick(ask: Ask): Found | null { let last: Found | null = null; const most = ask.needs.length > 150 ? 12 : 60 * ask.sizes.length; for (const f of search(ask)) { last = f; if (f.tries >= most) break; } return last; }
/** No layout can use fewer new sheets than this. */
export const atLeast = (needs: Need[], z: { l: number; w: number }, trim: number) => Math.ceil(needs.reduce((n, p) => n + area(p), 0) / area(inside({ size: z }, trim)) - 1e-9);
export const offcuts = (s: Sheet, keep: number) => s.free.filter((f) => f.l >= keep && f.w >= keep);

/* ---------- Layouts changed by hand ---------- */
/** The cuts that free these boards, or null when no straight cut can. Works for any layout, whoever made it. */
export function slice(r: Rect, laid: Rect[], kerf: number): { cuts: Cut[]; free: Rect[] } | null {
  if (!laid.length) return { cuts: [], free: r.l > 0.5 && r.w > 0.5 ? [r] : [] }; if (laid.length === 1 && Math.abs(laid[0].l - r.l) < E && Math.abs(laid[0].w - r.w) < E) return { cuts: [], free: [] };
  let best: { cut: Cut; a: [Rect, Rect[]]; b: [Rect, Rect[]]; n: number } | null = null;
  for (const dir of ["y", "x"] as const) { const [p, s] = dir === "y" ? (["x", "l"] as const) : (["y", "w"] as const), end = r[p] + r[s]; for (const line of new Set(laid.flatMap((q) => [q[p] + q[s], q[p] - kerf]))) {
    if (line < r[p] - E || line > end - E || (line < r[p] + E && kerf > 0 && laid.some((q) => q[p] < r[p] + kerf - E))) continue; const before = laid.filter((q) => q[p] + q[s] <= line + E), after = laid.filter((q) => q[p] >= line + kerf - E); if (before.length + after.length < laid.length) continue;
    const a = { ...r, [s]: Math.max(0, line - r[p]) }, b = { ...r, [p]: line + kerf, [s]: Math.max(0, end - line - kerf) }, n = Math.max(before.length ? 0 : area(a), after.length ? 0 : area(b)); // the cut that sets the largest empty piece free goes first
    if (!best || n > best.n) best = { cut: dir === "y" ? { x: line, y: r.y, len: r.w, dir } : { x: r.x, y: line, len: r.l, dir }, a: [a, before], b: [b, after], n };
  } }
  if (!best) return null; const a = slice(...best.a, kerf), b = slice(...best.b, kerf); return a && b && { cuts: [best.cut, ...a.cuts, ...b.cuts], free: [...a.free, ...b.free] };
}
const NO: Record<string, L> = { out: { en: "It would run over the edge of the sheet.", ar: "سيخرج عن حافة اللوح." }, on: { en: "It would lie on another board, or leave no room for the saw.", ar: "سيقع فوق قطعة أخرى أو لن يترك مكانًا للمنشار." }, grain: { en: "This material has a grain, so its boards cannot be turned.", ar: "هذه الخامة لها اتجاه ألياف، فلا يمكن لف قطعها." }, saw: { en: "A panel saw could not free the boards: no straight cut runs from edge to edge.", ar: "لا يمكن للمنشار فصل القطع: لا يوجد قص مستقيم من حافة لأخرى." } };
/** Moves or turns one board on its sheet. Gives the sheet with its new cuts, or the reason it cannot be made. */
export function shift(s: Sheet, key: string, to: { x: number; y: number; turned?: boolean }, o: { kerf: number; trim: number; grain: boolean }): { sheet: Sheet } | { why: L } {
  const it = s.laid.find((p) => p.key === key), r = inside(s, o.trim); if (!it) return { why: NO.out }; const turn = to.turned !== undefined && to.turned !== it.turned; if (turn && o.grain) return { why: NO.grain };
  const l = turn ? it.w : it.l, w = turn ? it.l : it.w, rest = s.laid.filter((p) => p !== it), pull = (v: number, spots: number[]) => { const b = spots.reduce((m, q) => (Math.abs(q - v) < Math.abs(m - v) ? q : m), Infinity); return Math.abs(b - v) <= 40 ? b : v; }; // close to an edge or a neighbour, it settles against it
  const x = pull(to.x, [r.x, r.x + r.l - l, ...rest.flatMap((p) => [p.x, p.x + p.l + o.kerf, p.x - o.kerf - l])]), y = pull(to.y, [r.y, r.y + r.w - w, ...rest.flatMap((p) => [p.y, p.y + p.w + o.kerf, p.y - o.kerf - w])]);
  if (x < r.x - E || y < r.y - E || x + l > r.x + r.l + E || y + w > r.y + r.w + E) return { why: NO.out }; if (rest.some((p) => x < p.x + p.l + o.kerf - E && p.x < x + l + o.kerf - E && y < p.y + p.w + o.kerf - E && p.y < y + w + o.kerf - E)) return { why: NO.on };
  return remade({ ...s, laid: [...rest, { ...it, x, y, l, w, turned: to.turned ?? it.turned }] }, o);
}
/** A layout with its cuts worked out again from where the boards lie. */
export function remade(s: Sheet, o: { kerf: number; trim: number }): { sheet: Sheet } | { why: L } { const cut = slice(inside(s, o.trim), s.laid, o.kerf); return cut ? { sheet: { ...s, held: true, free: cut.free, cuts: [...trims(s, o.trim), ...cut.cuts] } } : { why: NO.saw }; }
