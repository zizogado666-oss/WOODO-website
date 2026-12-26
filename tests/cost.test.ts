import test from "node:test";
import assert from "node:assert/strict";
import { blockOf, blocks, groupOf, type Group } from "../src/components/pro/blocks.ts";
import { costs, eachOf, perPiece, priceDefaults, priced, spread, type Prices } from "../src/components/pro/costing.ts";
import { hoursOf, setRule, shopDefaults, steps } from "../src/components/pro/making.ts";
import { newBoard, newPiece, type Item, type Piece } from "../src/components/pro/project.ts";
import { importPrices, newPrice, priceCsv, priceList } from "../src/components/pro/pricelist.ts";
import { newRoom, type Room } from "../src/components/pro/room.ts";
import { rebase } from "../src/components/pro/money.ts";
import { actual, assumptions, doubles, effect, gapOf, moved, pricesOn, readSnap, roomFacts, snapOf, stages_, sums, type Paid } from "../src/components/pro/roomcost.ts";
import { roomOf } from "../src/components/pro/rooms.ts";
import { design } from "../src/components/pro/auto.ts";
import { hardware } from "../src/components/pro/workshop.ts";

/* Every expected figure here is worked out by hand from the sizes and the prices, not by the engine. */
const on = "2026-12-26", near = (a: number, b: number, by = 0.01) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`), piece = (id: string, raw = {}, n = 0): Piece => ({ ...newPiece([], id, id, raw), id: `${id}${n}` });
const with_ = (unit: Record<string, number | object>, more: Partial<Prices> = {}): Prices => ({ ...priceDefaults, ...more, unit: Object.fromEntries(Object.entries(unit).map(([k, v]) => [k, typeof v === "number" ? { v, on } : { on, ...v }])) as Prices["unit"] });
const board = (l: number, w: number, m = "mdf"): Item => ({ ...newBoard([], "box", "Shelf"), id: "b", size: [l, 18, w], grain: 0, look: { m, f: "raw" } });
const all = (items: Item[], v = 10, more: Partial<Prices> = {}, rooms: Room[] = []): Prices => with_(Object.fromEntries(costs({ items, hours: 0, rooms }, { ...priceDefaults, ...more }).lines.map((l) => [l.key, v])), more);
const line = (c: ReturnType<typeof costs>, k: string) => c.lines.find((l) => l.key === k);

test("one shelf: the sheet, its waste, labour and overheads, by hand", () => {
  const items = [board(1000, 300)], p = with_({ "sheet:mdf:18": 1200, labour: 90, pack: 50, delivery: 200, "labour:site": 150 }, { overhead: 10, rework: 5, margin: 25, vat: 14 }), c = costs({ items, hours: 2 }, p);
  assert.equal(line(c, "sheet:mdf:18")!.qty, 1); near(line(c, "sheet:mdf:18")!.waste, 1200 * (1 - (1000 * 300) / (2440 * 1220)), 3); // cut a little smaller for the banding
  near(c.direct, 1200 + 2 * 90 + 50 + 200 + 150); near(c.rework, 1780 * 0.05); near(c.overhead, (1780 + 89) * 0.1); near(c.total, 1780 + 89 + 186.9); near(c.net, 2055.9 / 0.75); near(c.vat, (2055.9 / 0.75) * 0.14); near(c.final, (2055.9 / 0.75) * 1.14); assert.equal(c.missing, 0);
  const s = sums(c), of = (b: string) => s.find((x) => x.block === b)?.v ?? 0; near(of("mdf") + of("waste"), 1200); assert.equal(of("work"), 180); assert.equal(of("delivery"), 200); assert.equal(of("install"), 150); assert.equal(of("pack"), 50); near(s.reduce((n, x) => n + x.v, 0), c.total);
  const three = stages_(s); near(three.material, 1200); near(three.making, 1200 + 180 + 89 + 186.9); near(three.total, c.total);
});
test("solid wood by volume, and other materials with something to spare", () => {
  const items = [board(2000, 200, "oak")], c = costs({ items, hours: 1 }, with_({ "solid:oak": 40000 }, { waste: 25 })), v = 2 * 0.2 * 0.018; near(line(c, "solid:oak")!.total, v * 1.25 * 40000); near(line(c, "solid:oak")!.waste, v * 0.25 * 40000);
  const stone = { ...board(1500, 600, "marble"), size: [1500, 20, 600] } as Item, d = costs({ items: [stone], hours: 1 }, with_({ "stone:marble": 3000 }, { wastes: { stone: 10 } })); near(line(d, "stone:marble")!.qty, 0.99); near(line(d, "stone:marble")!.total, 2970); near(line(d, "stone:marble")!.waste, 270);
});
test("a price in another currency, for a pack, or for a later day", () => {
  const p = with_({}, { rates: { USD: { rate: 50, on } } }); assert.equal(eachOf({ v: 3, on, cur: "USD" }, p), 150); assert.equal(eachOf({ v: 200, on, whole: true, pack: 50 }, p), 4); assert.equal(eachOf({ v: 3, on, cur: "EUR" }, p), null); assert.equal(eachOf({ v: 3, on, cur: "EUR" }, { ...p, other: { code: "EUR", rate: 55, on } }), 165);
  const later = { v: 12, on, from: "2027-01-10", was: [{ v: 10, on: "2026-10-01" }] }; assert.equal(eachOf(later, p, "2026-12-26"), 10); assert.equal(eachOf(later, p, "2027-01-10"), 12); assert.equal(eachOf({ v: 12, on, from: "2027-01-10" }, p, "2026-12-26"), null);
  const c = costs({ items: [board(1000, 300)], hours: 1 }, with_({ "sheet:mdf:18": { v: 20, cur: "EUR" } })); assert.ok(c.missing > 0 && line(c, "sheet:mdf:18")!.total === 0, "without a rate the price counts as missing and is not guessed");
});
test("work paid by station, by the day and by the operation is never paid twice", () => {
  const items = [piece("kbase")], ware = hardware(items), base = costs({ items, hours: 0 }, with_({ labour: 100 })), list = base.steps, h = (f: (s: (typeof list)[number]) => boolean) => hoursOf(list.filter(f), shopDefaults); assert.ok(ware.length && steps.length);
  const st = costs({ items, hours: 0 }, with_({ labour: 100, "labour:bench": 130 })); near(line(st, "labour:bench")!.total, h((s) => s.at === "bench") * 130); near(line(st, "labour")!.total, h((s) => s.at !== "bench") * 100);
  const op = costs({ items, hours: 0 }, with_({ labour: 100, "op:tBand": 4 })), band = list.find((s) => s.op === "tBand")!; near(line(op, "op:tBand")!.total, band.qty * 4); near(line(op, "labour")!.total, h((s) => s.op !== "tBand") * 100);
  const day = costs({ items, hours: 0 }, with_({ labour: { v: 700, way: "day" } }, { day: 7 })); near(line(day, "labour")!.total, base.hours.worked * 100); assert.equal(line(day, "labour")!.per.en, "day");
  const sand = costs({ items, hours: 0 }, with_({ labour: 100, "labour:sand": 60, "labour:finish": 90 }, { sand: 40 })), coat = h((s) => s.op === "tCoat"), up = h((s) => s.at === "finish" && s.op === "setup"); if (coat) { near(line(sand, "labour:sand")!.total, coat * 0.4 * 60); near(line(sand, "labour:finish")!.total, (coat * 0.6 + up) * 90); }
  const typed = costs({ items, hours: 10 }, with_({ labour: 100, "labour:bench": 100 })); near(typed.lines.filter((l) => l.key.startsWith("labour") && l.key !== "labour:site").reduce((n, l) => n + l.total, 0), 1000);
  const site = costs({ items: [items[0], piece("kwall")], hours: 1 }, with_({ "labour:site": { v: 80, way: "hour" } }, { site: 30 })); near(line(site, "labour:site")!.total, 80);
});
test("the room: things bought ready, its lights and its surfaces", () => {
  const r: Room = { ...newRoom("living"), pts: [[0, 0], [4000, 0], [4000, 3000], [0, 3000]], h: 2800, zones: [], patches: [], each: undefined, roof: undefined, accent: null, open: [{ id: "d", kind: "door", wall: 0, at: 1000, w: 900, h: 2100, sill: 0, hinge: "left", swing: "in" }, { id: "w", kind: "window", wall: 1, at: 1500, w: 1500, h: 1200, sill: 900, hinge: "left", swing: "in" }], lamps: [{ id: "a", kind: "spot", p: [0, 2800, 0], a: [0, 0, 0], lm: 500, k: 3000, beam: 40 }, { id: "b", kind: "strip", p: [0, 2700, 0], a: [0, 2800, 0], lm: 900, k: 3000, beam: 120, len: 3500 }, { id: "c", kind: "box", p: [0, 0, 0], a: [0, 0, 0], lm: 1, k: 3000, beam: 90 }] };
  const sofa = piece("sofa2"), items = [sofa]; const id = sofa.kind === "piece" ? sofa.tpl : "", plain = costs({ items, hours: 0, rooms: [r] }, with_({})), skin = costs({ items, hours: 0, rooms: [r] }, with_({}, { scope: { shell: true } }));
  assert.equal(line(plain, "ware:lamp:spot")!.qty, 1); near(line(plain, "ware:lamp:strip")!.qty, 3.5); assert.ok(!plain.lines.some((l) => /^(floor|wall|ceil|open|skirt):/.test(l.key))); assert.ok(!plain.lines.some((l) => l.key.includes("box")));
  near(line(skin, `floor:${r.floor.m}`)!.qty, 12); near(line(skin, `wall:${r.walls.m}`)!.qty, 14 * 2.8 - 0.9 * 2.1 - 1.5 * 1.2); near(line(skin, `ceil:${r.ceiling.m}`)!.qty, 12); if (r.skirt !== "none") near(line(skin, `skirt:${r.skirt}`)!.qty, 14 - 0.9); assert.equal(line(skin, "open:door")!.qty, 1); assert.equal(line(skin, "open:window")!.qty, 1); assert.ok(id);
});
test("bought things count once each, decoration when asked, and what is not part of the job never", () => {
  const items = ["toilet", "toilet", "olive"].map((x, i) => piece(x, {}, i)), key = "item:toilet"; const c = costs({ items, hours: 0 }, with_({ [key]: 5000 }));
  assert.equal(line(c, key)!.qty, 2); assert.equal(line(c, key)!.total, 10000); assert.equal(line(c, "item:olive"), undefined); assert.equal(line(costs({ items, hours: 0 }, with_({}, { scope: { decor: true } })), "item:olive")!.qty, 1); assert.equal(line(costs({ items, hours: 0, out: [items[0].id] }, with_({})), key)!.qty, 1);
  const f = roomFacts({ items, hours: 0, out: [items[0].id] }, priceDefaults); assert.deepEqual([f.objects, f.made, f.bought, f.out.length, f.loose], [3, 0, 1, 1, 1]);
});
test("the owner's own lines, each on its own basis", () => {
  const items = [piece("kbase"), piece("kwall")], room = { ...newRoom("kitchen"), pts: [[0, 0], [4000, 0], [4000, 3000], [0, 3000]] } as Room, X = (id: string, by: string, block = "overhead") => ({ id, name: id, by, block }) as never, extras = [X("rent", "job"), X("each", "piece"), X("power", "hour"), X("day", "day"), X("floor", "floor", "service"), X("km", "count", "delivery"), X("pct", "work"), X("mk", "make")];
  const p = with_({ labour: 100, "own:rent": 500, "own:each": 20, "own:power": 7, "own:day": 80, "own:floor": 30, "own:km": 12, "own:pct": 10, "own:mk": 2 }, { extras, day: 8 }), c = costs({ items, hours: 16, rooms: [room] }, p, {}, { buyer: "retail", off: 0, n: { km: 25 } }), v = (k: string) => line(c, `own:${k}`)?.total;
  assert.equal(v("rent"), 500); assert.equal(v("each"), 40); near(v("power")!, 112); near(v("day")!, 160); near(v("floor")!, 360); assert.equal(v("km"), 300); near(v("pct")!, 160); near(v("mk")!, 1600 * 0.02); assert.equal(line(costs({ items, hours: 16 }, p), "own:km"), undefined);
});
test("the formula: what is left out, and what overheads are counted on", () => {
  const items = [piece("kbase")], base = { ...all(items), overhead: 20, rework: 0 }, c = costs({ items, hours: 0 }, base), of = (x: typeof c, g: Group) => sums(x).filter((s) => groupOf(s.block) === g && !["overhead", "rework"].includes(s.block)).reduce((n, s) => n + s.v, 0);
  const less = costs({ items, hours: 0 }, { ...base, skip: ["delivery"] }); near(c.direct - less.direct, 30); near(less.left, 30); assert.equal(less.missing, 0); near(less.total, less.direct * 1.2);
  const dry = costs({ items, hours: 0 }, { ...base, skip: ["waste"] }); near(c.direct - dry.direct, of(c, "waste")); assert.equal(of(dry, "waste"), 0); const none = costs({ items, hours: 0 }, { ...base, skip: ["overhead"] }); assert.equal(none.total, none.direct);
  const work = costs({ items, hours: 0 }, { ...base, base: "work" }); near(work.overhead, of(c, "work") * 0.2); const make = costs({ items, hours: 0 }, { ...base, base: "make" }); near(make.overhead, (c.direct - of(c, "delivery")) * 0.2);
});
test("margin and markup give different prices for the same percentage", () => { near(priced(1000, with_({}, { margin: 40, how: "margin" })).net, 1000 / 0.6); near(priced(1000, with_({}, { margin: 40, how: "markup" })).net, 1400); });
test("in whole rooms the kinds and the objects both add up to the total", () => {
  for (const [id, style] of [["kitchen", "modern"], ["bedroom", "classic"]] as const) for (const more of [{}, { base: "make" }, { base: "work", scope: { bought: true, decor: true, shell: true } }] as Partial<Prices>[]) {
    const s = design(roomOf(id, { style }), style, [], (l) => l.en, 1), job = { items: s.items, hours: 0, rooms: [s.room!] }, p = { ...all(s.items, 37, more, [s.room!]), overhead: 12, rework: 4 }, c = costs(job, p); assert.equal(c.missing, 0, c.lines.filter((l) => l.each === null).map((l) => l.key).join()); assert.ok(c.lines.every((l) => blocks.includes(l.block)));
    near(sums(c).reduce((n, x) => n + x.v, 0), c.total, 0.05); const each = spread(s.items, c, p); near(each.reduce((n, x) => n + x.total, 0), c.total, 0.05); for (const l of c.lines) near(each.reduce((n, x) => n + (x.of.get(l.key)?.v ?? 0), 0), l.total, 0.05); assert.equal(each.some((x) => !x.it), c.lines.some((l) => /^(ware:lamp|floor|wall|ceil|skirt|open):/.test(l.key))); if (more.scope) assert.equal(each.at(-1)!.it, null); assert.ok(perPiece(s.items, c, p).every((x) => x.it));
    assert.ok(assumptions(job, c, p, shopDefaults, on).length > 1);
  }
});
test("a kept costing never changes, and two of them tell why they differ", () => {
  const items = [piece("kbase")], p = all(items), c = costs({ items, hours: 0 }, p), o = { name: "Before", room: "Kitchen", on, items, prices: p, shop: shopDefaults }, a = snapOf(c, o), kept = JSON.stringify(a); assert.deepEqual(readSnap(JSON.parse(kept)), a);
  const q = { ...p, unit: { ...p.unit, "ware:hinge": newPrice(p.unit["ware:hinge"], 25, "2027-01-02") } }, b = snapOf(costs({ items, hours: 0 }, q), { ...o, prices: q }), g = gapOf(a, b), n = line(c, "ware:hinge")!.qty; assert.equal(JSON.stringify(a), kept); assert.equal(g.lines.length, 1); near(g.lines[0].diff, 15 * n); assert.equal(g.lines[0].why.en, "price"); assert.equal(g.pieces.length, 1);
  const wide = [piece("kbase", { w: 1000 })], d = gapOf(a, snapOf(costs({ items: wide, hours: 0 }, p), { ...o, items: wide })); assert.ok(d.lines.some((l) => l.why.en === "amount"));
  // the same prices on their day, and what the change does to the job
  assert.equal(pricesOn(q, "2026-12-31").unit["ware:hinge"].v, 10); assert.equal(pricesOn(q, "2020-01-01").unit["ware:hinge"], undefined); assert.deepEqual(moved(p, q), [{ key: "ware:hinge", was: 10, now: 25 }]); const e = effect({ items, hours: 0 }, p, q); near(e.now - e.was, 15 * n); assert.equal(e.pieces.length, 1);
});
test("what was really paid against the estimate", () => {
  const items = [piece("kbase")], p = all(items), c = costs({ items, hours: 0 }, p), k = "ware:hinge", was = line(c, k)!.total, paid: Paid[] = [{ id: "1", key: k, v: was + 12, on }, { id: "2", name: "Lift hire", v: 90, on }], x = actual(c, paid); near(x.sum, was + 102); near(x.off, 12); near(x.likely, c.total + 12 + 90); assert.equal(x.other.length, 1); assert.equal(x.open, c.lines.length - 1);
});
test("money that may be counted twice is named", () => {
  assert.equal(doubles(priceDefaults, shopDefaults).length, 0); const extras = [{ id: "r", name: "Rent", by: "job", block: "overhead" }, { id: "m", name: "Saw", by: "hour", block: "machine" }] as never; const p = with_({ "own:r": 5, "own:m": 5 }, { extras, overhead: 10 }); assert.equal(doubles(p, shopDefaults).length, 1); assert.equal(doubles(p, setRule(shopDefaults, "machines", "own", on)).length, 2);
});
test("grade, notes, currency, pack and start day go out to the table and come back", () => {
  const key = "ware:hinge", p = with_({ [key]: { v: 90, cur: "USD", grade: "A", note: "ask first", from: "2027-01-01", whole: true, pack: 10 } }), list = priceList([], p), keys = new Set(list.map((l) => l.key)), back = importPrices(priceCsv(list, p, (l) => l.en), priceDefaults, keys, on)!; assert.deepEqual(back.prices.unit[key], p.unit[key]); assert.equal(back.bad.length, 0); assert.equal(importPrices("Key,Price EGP,Currency\nlabour,5,dollars\n", priceDefaults, keys, on)!.bad.length, 1);
});
test("every price key has a kind of cost", () => { for (const l of priceList([], { ...priceDefaults, scope: { shell: true } })) assert.ok(blocks.includes(blockOf(l.key)), l.key); assert.equal(blockOf("sheet:oak-mdf:18"), "veneer"); assert.equal(blockOf("sheet:mdf-mr:18"), "mdf"); assert.equal(blockOf("sheet:marine-ply:18"), "ply"); assert.equal(blockOf("sheet:melamine-white:18"), "board"); assert.equal(blockOf("ware:led-tape-std"), "light"); assert.equal(blockOf("ware:tidy-cutlery"), "acc"); assert.equal(blockOf("ware:tap:low"), "fix"); });
test("the old single price for delivery and installation keeps its total", async () => {
  const box = new Map<string, string>(); (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v), removeItem: (k: string) => box.delete(k) }; const { loadPrices, savePrices } = await import("../src/components/pro/store.ts");
  box.set("woodo-pro/prices", JSON.stringify({ unit: { delivery: { v: 700, on } }, waste: 20 })); const p = loadPrices(), c = costs({ items: [piece("kbase")], hours: 1 }, p); near(c.direct, 700); assert.ok(line(c, "labour:site")!.each === 0); const { "labour:site": _, ...unit } = p.unit; void _; savePrices({ ...p, unit }); assert.equal(loadPrices().unit["labour:site"], undefined);
  savePrices({ ...p, cur: "SAR", rates: { USD: { rate: 3.75, on } }, wastes: { stone: 12 }, base: "make", skip: ["waste"], extras: [{ id: "a", name: "Rent", by: "hour", block: "overhead" }], scope: { shell: true }, day: 9 }); const q = loadPrices(); assert.deepEqual([q.cur, q.rates!.USD.rate, q.wastes, q.base, q.skip, q.extras!.length, q.scope, q.day], ["SAR", 3.75, { stone: 12 }, "make", ["waste"], 1, { bought: true, decor: false, shell: true }, 9]);
});

test("changing the currency of the totals converts what was typed and keeps what each price was given in", () => {
  const p: Prices = { ...priceDefaults, unit: { a: { v: 100, on: "2026-01-01", was: [{ v: 80, on: "2025-01-01" }] }, b: { v: 3, on: "2026-01-01", cur: "USD" }, c: { v: 7, on: "2026-01-01", cur: "EUR" } } as Prices["unit"], rates: { USD: { rate: 50, on: "2026-01-01" }, EUR: { rate: 55, on: "2026-01-01" } } };
  const q = rebase(p, "USD", 0.02, "2026-02-01"), v = (x: Prices, k: string) => eachOf(x.unit[k], x)!; assert.equal(q.cur, "USD"); for (const k of ["a", "b", "c"]) assert.ok(Math.abs(v(q, k) - v(p, k) * 0.02) < 1e-9, k); assert.equal(q.unit.a.cur, "EGP"); assert.equal(q.unit.a.was![0].cur, "EGP"); assert.equal(q.unit.b.cur, undefined);
  const back = rebase(q, "EGP", 50, "2026-02-02"); for (const k of ["a", "b", "c"]) assert.ok(Math.abs(v(back, k) - v(p, k)) < 1e-9, `${k} back`); assert.equal(back.cur, undefined); assert.equal(rebase(p, "EGP", 9, "x"), p);
});
test("a full backup brings back what is gone, keeps what is here, and never replaces a project", async () => {
  const { backupAll, readWhole, restoreAll } = await import("../src/components/pro/store.ts"), box = new Map<string, string>(), P = "woodo-pro/p/", names = () => [...box.keys()].filter((k) => k.startsWith(P)).map((k) => JSON.parse(box.get(k)!).name).sort();
  (globalThis as { localStorage?: unknown }).localStorage = new Proxy({ getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, String(v)), removeItem: (k: string) => void box.delete(k), key: (i: number) => [...box.keys()][i] ?? null, get length() { return box.size; } }, { ownKeys: () => [...box.keys()], getOwnPropertyDescriptor: (_, k) => ({ configurable: true, enumerable: true, value: box.get(String(k)) }) });
  const one = (id: string, name: string, w = 600) => box.set(P + id, JSON.stringify({ v: 1, id, name, unit: "cm", updated: 1, hours: 0, versions: [], items: [newPiece([], "kbase", "Base", { w })] })); one("a", "One"); one("b", "Two"); box.set("woodo-pro/prices", JSON.stringify({ ...priceDefaults, margin: 33 }));
  const w = readWhole(backupAll())!; assert.equal(w.projects, 2); box.delete(P + "a"); one("b", "Two changed", 900); box.set("woodo-pro/prices", JSON.stringify({ ...priceDefaults, margin: 10 })); const r = restoreAll(w, false, (n) => `${n}, back`);
  assert.deepEqual([r.added, r.copied, r.failed], [1, 1, 0]); assert.deepEqual(names(), ["One", "Two changed", "Two, back"]); assert.equal(JSON.parse(box.get("woodo-pro/prices")!).margin, 10, "prices stay unless asked"); restoreAll(w, true, (n) => n); assert.equal(JSON.parse(box.get("woodo-pro/prices")!).margin, 33);
  assert.equal(readWhole("{}"), null); assert.equal(readWhole("not a file"), null);
});
