import { test } from "node:test";
import assert from "node:assert/strict";
import { aims, atLeast, inside, measure, offcuts, quick, remade, search, shift, slice, type Aim, type Ask, type Sheet } from "../src/components/pro/nest.ts";

const size = { key: "a", l: 2440, w: 1220, price: 1000 }, board = (l: number, w: number, turn = false) => (_: unknown, i: number) => ({ key: `${l}x${w}/${i}`, code: `${l}`, l, w, turn });
const ask = (over: Partial<Ask> = {}): Ask => ({ needs: [...Array.from({ length: 6 }, board(720, 560)), ...Array.from({ length: 5 }, board(764, 534)), ...Array.from({ length: 8 }, board(397, 747)), ...Array.from({ length: 9 }, board(300, 120))], sizes: [size], bins: [], kerf: 3, trim: 10, keep: 300, perSheet: 6, perMetre: 0.3, ...over });
const sound = (sheets: Sheet[], a: Ask) => { for (const s of sheets) { const r = inside(s, a.trim); s.laid.forEach((p, i) => { assert.ok(p.x >= r.x - 0.1 && p.y >= r.y - 0.1 && p.x + p.l <= r.x + r.l + 0.1 && p.y + p.w <= r.y + r.w + 0.1, "inside the sheet"); for (const q of s.laid.slice(i + 1)) assert.ok(p.x + p.l + a.kerf <= q.x + 0.1 || q.x + q.l + a.kerf <= p.x + 0.1 || p.y + p.w + a.kerf <= q.y + 0.1 || q.y + q.w + a.kerf <= p.y + 0.1, "room for the saw"); }); assert.ok(slice(r, s.laid, a.kerf), "a panel saw can cut it"); } };

test("every aim gives a sound layout with every board, and nothing beats the arithmetic", () => {
  const a = ask(), f = quick(a)!, least = atLeast(a.needs, size, a.trim); assert.ok(f.tries >= 60);
  for (const k of Object.keys(aims) as Aim[]) { const { sheets, m } = f.by[k]; sound(sheets, a); assert.deepEqual(sheets.flatMap((s) => s.laid.map((p) => p.key)).sort(), a.needs.map((n) => n.key).sort()); assert.ok(m.sheets >= least); assert.ok(Math.abs(m.opened - m.boards - m.kerf - m.trim - m.keep - m.waste) < 1, "the parts add up to the sheet"); }
  const of = (k: Aim) => f.by[k].m; for (const k of Object.keys(aims) as Aim[]) { assert.ok(of("sheets").sheets <= of(k).sheets); assert.ok(of("cuts").cuts <= of(k).cuts); assert.ok(of("time").minutes <= of(k).minutes + 1e-6); assert.ok(of("left").biggest * 1.05 >= of(k).biggest * 0.9); assert.ok(of("cost").cost! <= of(k).cost!); assert.ok(of("waste").waste + of("waste").kerf + of("waste").trim <= of(k).waste + of(k).kerf + of(k).trim + 1); }
});
test("the cuts listed free exactly the boards", () => {
  const a = ask(), { sheets } = quick(a)!.by.best;
  for (const s of sheets) { // follow the saw: every cut must cross one whole piece that exists by then
    let have = [inside(s, a.trim)]; for (const c of s.cuts.filter((c) => !c.trim)) { const i = have.findIndex((r) => (c.dir === "y" ? Math.abs(c.y - r.y) < 0.1 && Math.abs(c.len - r.w) < 0.1 && c.x > r.x - 0.1 && c.x < r.x + r.l : Math.abs(c.x - r.x) < 0.1 && Math.abs(c.len - r.l) < 0.1 && c.y > r.y - 0.1 && c.y < r.y + r.w)); assert.ok(i >= 0, `cut ${JSON.stringify(c)} crosses a piece`); const [r] = have.splice(i, 1); have.push(...(c.dir === "y" ? [{ ...r, l: c.x - r.x }, { ...r, x: c.x + a.kerf, l: r.x + r.l - c.x - a.kerf }] : [{ ...r, w: c.y - r.y }, { ...r, y: c.y + a.kerf, w: r.y + r.w - c.y - a.kerf }]).filter((q) => q.l > 0 && q.w > 0)); }
    for (const p of s.laid) assert.ok(have.some((r) => ["x", "y", "l", "w"].every((k) => Math.abs(r[k as "x"] - p[k as "x"]) < 0.1)), "the board came free at its size");
  }
});
test("grain is kept, and a board without grain may be turned", () => {
  const tall = { l: 1200, w: 2300 }, turned = quick(ask({ needs: [{ key: "a", code: "a", ...tall, turn: true }] }))!; assert.equal(turned.by.sheets.sheets[0].laid[0].turned, true); assert.equal([...search(ask({ needs: [{ key: "a", code: "a", ...tall, turn: false }] }))].length, 0, "it fits no way round, so there is no layout");
});
test("leftovers are used first, and only once", () => {
  const bins = [{ id: "R1", l: 800, w: 600, value: 50 }, { id: "R2", l: 700, w: 300, value: 0 }], a = ask({ bins }), m = quick(a)!.by.sheets, plain = quick(ask())!.by.sheets; assert.ok(m.m.bins >= 1); assert.equal(new Set(m.sheets.map((s) => s.from).filter(Boolean)).size, m.m.bins); assert.ok(m.m.sheets <= plain.m.sheets); assert.equal(m.m.cost, m.m.sheets * 1000 + (m.sheets.some((s) => s.from === "R1") ? 50 : 0)); sound(m.sheets, a);
});
test("with two sheet sizes the cheaper job wins", () => {
  const big = { key: "b", l: 2800, w: 2070, price: 1500 }, f = quick(ask({ sizes: [size, big] }))!; assert.ok(f.by.cost.m.cost! <= quick(ask())!.by.cost.m.cost!); assert.ok(f.by.cost.sheets.every((s) => s.key === f.by.cost.sheets[0].key));
});
test("searching longer never makes it worse, and gives the same answer each time", () => {
  const run = (n: number) => { let r; for (const f of search(ask(), n)) r = structuredClone(f.by.sheets.rank); return r!; }; assert.ok(run(120) <= run(0)); assert.equal(run(40), run(40));
});
test("moving a board by hand is checked, and the cuts follow", () => {
  const o = { kerf: 3, trim: 10, grain: true }, start = remade({ size: { l: 2440, w: 1220 }, key: "a", laid: [{ key: "p", code: "A1", x: 10, y: 10, l: 700, w: 500, turned: false }, { key: "q", code: "A2", x: 713, y: 10, l: 700, w: 500, turned: false }], free: [], cuts: [] }, o); assert.ok("sheet" in start); const s = start.sheet;
  const there = shift(s, "q", { x: 20, y: 520 }, o); assert.ok("sheet" in there); const q = there.sheet.laid.find((p) => p.key === "q")!; assert.deepEqual([q.x, q.y], [10, 513]); assert.ok(there.sheet.held && offcuts(there.sheet, 300).some((r) => r.l > 1700));
  assert.ok("why" in shift(s, "q", { x: 300, y: 200 }, o)); assert.ok("why" in shift(s, "q", { x: 2300, y: 10 }, o)); assert.ok("why" in shift(s, "q", { x: 713, y: 10, turned: true }, o)); assert.ok("sheet" in shift(s, "q", { x: 713, y: 10, turned: true }, { ...o, grain: false }));
  const pin = [[0, 0, 700, 300], [703, 0, 300, 700], [303, 703, 700, 300], [0, 303, 300, 700]].map(([x, y, l, w], i) => ({ x, y, l, w, key: `${i}`, code: "", turned: false })); assert.equal(slice({ x: 0, y: 0, l: 1003, w: 1003 }, pin, 3), null, "a pinwheel cannot be cut on a panel saw");
  assert.ok(Math.abs(measure([there.sheet], ask()).metres - there.sheet.cuts.reduce((n, c) => n + c.len, 0) / 1000) < 1e-9);
});
