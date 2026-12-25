import { test } from "node:test";
import assert from "node:assert/strict";
import { templates } from "../src/components/pro/furniture.ts";
import { make, newPiece, type Item, type Piece } from "../src/components/pro/project.ts";
import { confirmRules, frameOf, hoursOf, kgOf, madeOf, readShop, RULES, rule, setRule, shopDefaults, steps, unconfirmed, type Shop } from "../src/components/pro/making.ts";
import { cutList, hardware, sheetDefaults, sheetPlan, type Scrap } from "../src/components/pro/workshop.ts";
import { changed, costs, perPiece, priceDefaults, priced, stale, type Prices } from "../src/components/pro/costing.ts";
import { fixingLines } from "../src/components/pro/making.ts";

const on = "2026-12-25", piece = (id: string, raw = {}) => newPiece([], id, id, raw) as Piece, near = (a: number, b: number, e = 0.01) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`), with_ = (k: string, v: number | string, s: Shop = shopDefaults) => setRule(s, k, v, on);
const priceAll = (items: Item[], v = 100, more: Partial<Prices> = {}): Prices => ({ ...priceDefaults, unit: Object.fromEntries(costs({ items, hours: 1 }, priceDefaults).lines.map((l) => [l.key, { v, on }])), ...more });

test("rules can be changed, confirmed and read back, and a change takes the confirmation away", () => {
  let s = confirmRules(shopDefaults, RULES.map((r) => r.key), on); assert.equal(unconfirmed(s).length, 0); s = setRule(s, "row", 40, on); assert.equal(rule(s, "row"), 40); assert.deepEqual(unconfirmed(s).map((r) => r.key), ["row"]); assert.equal(s.v, 2); assert.equal(s.log[0].from, 37);
  assert.deepEqual(readShop(JSON.parse(JSON.stringify(s))), s); assert.deepEqual(readShop({ set: { row: 9999, joint: "glue", nope: 1 }, ok: { row: 5 } }).set, {}); assert.deepEqual(setRule(s, "row", 37, on).set, {});
});
test("dowel holes meet: every hole in a face has its partner in an edge", () => {
  for (const id of ["kbase", "bookcase", "nil", "kdrawers", "desk"]) { const it = piece(id), { parts } = make(it), { works } = madeOf(it);
    const where = (w: (typeof works)[number]) => { const p = parts.find((q) => q.key === w.key)!, f = frameOf(p), at = [0, 0, 0], low = (a: number) => p.pos[a] - p.size[a] / 2; if (w.on === "front" || w.on === "back") { at[f.grain] = low(f.grain) + w.x; at[f.across] = low(f.across) + w.y; at[f.thin] = low(f.thin) + (w.on === "front" ? p.size[f.thin] : 0); } else { const long = w.on[0] === "L", a = long ? f.across : f.grain; at[long ? f.grain : f.across] = low(long ? f.grain : f.across) + w.x; at[f.thin] = low(f.thin) + w.y; at[a] = low(a) + (w.on[1] === "2" ? p.size[a] : 0); } return at; };
    const d = works.filter((w) => w.op === "dowel"), face = d.filter((w) => w.on === "front" || w.on === "back"), edge = d.filter((w) => !face.includes(w)); assert.ok(face.length > 3, id); assert.equal(face.length, edge.length); for (const w of face) assert.ok(edge.some((e) => where(e).every((v, i) => Math.abs(v - where(w)[i]) < 0.35)), `${id} ${w.key} ${w.x},${w.y}`); }
});
test("no hole lies outside its board or comes out of the far side, for every piece and every joint", () => {
  for (const joint of ["dowel", "cam", "confirmat", "screw", "pocket", "biscuit", "dado"]) { const s = with_("joint", joint); for (const t of templates) { if (t.prop) continue; const it = piece(t.id), { parts } = make(it);
    for (const w of madeOf(it, s).works) { const f = frameOf(parts.find((p) => p.key === w.key)!), edge = w.on !== "front" && w.on !== "back", X = edge && w.on[0] === "S" ? f.w : f.l, Y = edge ? f.t : f.w; assert.ok(w.x >= -0.1 && w.x <= X + 0.1 && w.y >= -0.1 && w.y <= Y + 0.1, `${t.id} ${joint} ${w.key} ${w.op} ${w.x},${w.y} on ${X}×${Y}`); if (!edge && w.op !== "runner") assert.ok(w.deep < f.t - 0.5, `${t.id} ${w.key} ${w.op} ${w.deep} in ${f.t}`); } } }
});
test("the joint decides the fixings, and all of them are in the price list", () => {
  const it = piece("kbase"), qty = (s: Shop, k: string) => hardware([it], 20, s).find((w) => w.key.startsWith(k))?.qty ?? 0;
  assert.equal(qty(shopDefaults, "dowel"), madeOf(it).works.filter((w) => w.op === "dowel" && w.on.length === 2).length); assert.ok(qty(with_("joint", "cam"), "cam-15") >= 8); assert.equal(qty(with_("joint", "confirmat"), "dowel"), 0); assert.ok(qty(with_("joint", "confirmat"), "confirmat") > 0); assert.ok(qty(with_("pitch", 64), "dowel") > qty(shopDefaults, "dowel"));
  const known = new Set(fixingLines().map((w) => w.key)); for (const j of ["dowel", "cam", "confirmat", "screw", "pocket", "biscuit"]) for (const w of madeOf(it, with_("joint", j)).ware) assert.ok(known.has(w.key), w.key);
});
test("a heavy door gets more hinges than its height alone asks for", () => {
  const light = piece("kbase"), heavy = piece("ktall", { w: 600 }), h = madeOf(heavy).hinges; assert.ok(h.length); const door = make(heavy).parts.find((p) => p.key === h[0].key)!; near(h[0].kg, kgOf(door), 0.001); assert.equal(madeOf(light).hinges[0].n, 2);
  const strict = with_("kg2", 3), n = madeOf(light, strict).hinges; assert.equal(n[0].n, 3); assert.equal(hardware([light], 20, strict).find((w) => w.key === "hinge")!.qty, hardware([light]).find((w) => w.key === "hinge")!.qty + n.length); assert.equal(hardware([light], 20, strict).find((w) => w.key === "hinge-plate")!.qty, 6);
  const never = ["kg2", "kg3", "kg4", "kg5"].reduce((s, k) => with_(k, 1, s), shopDefaults); assert.ok(madeOf(light, never).warn.some((w) => /heavier/.test(w.en)));
});
test("cut sizes leave room for the banding and reach into the grooves", () => {
  const plain = piece("kbase"), it = { ...plain, looks: { ...plain.looks, front: { m: "walnut-mdf", f: "raw" as const } } } as Piece; assert.equal(cutList([plain]).find((r) => r.name.en.includes("oor"))!.long, 0, "a painted door has no banding"); const door = (s?: Shop) => cutList([it], s).find((r) => r.name.en.includes("oor"))!; assert.deepEqual([door().l - door().cl, door().w - door().cw], [2, 2]); assert.deepEqual(door().edges, ["L1", "L2", "S1", "S2"]); near(door(with_("tape", 0.4)).cl, door().l - 0.8); near(door(with_("less", "no")).cl, door().l);
  const bottom = (s?: Shop) => cutList([it], s).find((r) => r.name.en === "Bottom")!; near(bottom(with_("joint", "dado")).cl - bottom().cl, 12); assert.ok(madeOf(it, with_("joint", "dado")).works.some((w) => w.op === "groove"));
  const own = { ...it, own: { door0: { band: ["x-" as const], note: "Keep this one", turn: true } } }, mine = cutList([own]).find((r) => r.keys[0].endsWith("/door0"))!; assert.deepEqual(mine.edges, ["L1"]); assert.equal(mine.long + mine.short, 1); assert.ok(mine.turn && mine.notes.some((n) => n.en === "Keep this one"));
});
test("work time follows the design", () => {
  const h = (items: Item[], s = shopDefaults) => costs({ items, hours: 0 }, priceDefaults, { shop: s }).hours, one = [piece("kbase")], two = [...one, { ...piece("kbase"), id: "second" }]; assert.ok(h(one).worked > 0.5 && !h(one).typed); assert.ok(h(two).worked > h(one).worked && h(two).worked < 2 * h(one).worked, "setting up is shared"); near(h(one, with_("slack", 0)).worked * 1.15, h(one).worked, 1e-6);
  assert.equal(costs({ items: one, hours: 7 }, priceDefaults).lines.find((l) => l.key === "labour")!.qty, 7); const list = steps(one, hardware(one), shopDefaults, { sheets: 2, metres: 10 }); near(list.find((s) => s.name.en === "Saw cuts")!.min, 3); near(hoursOf(list, shopDefaults) * 60, list.reduce((n, s) => n + s.min, 0) * 1.15);
});
test("machines are never paid twice", () => {
  const items = [piece("kbase")], p = priceAll(items), keys = (s: Shop) => costs({ items, hours: 0 }, p, { shop: s }).lines.map((l) => l.key).filter((k) => k.startsWith("machine:")); assert.deepEqual(keys(shopDefaults), []); assert.ok(keys(with_("machines", "own")).includes("machine:saw"));
});
test("what a job pays for its sheets: whole, shared or only its boards", () => {
  const items = [piece("kbase"), piece("kwall")], p = priceAll(items), q = (v: string) => costs({ items, hours: 1 }, p, { shop: with_("charge", v) }).lines.filter((l) => l.key.startsWith("sheet:")).reduce((n, l) => n + l.qty, 0), whole = q("sheets"), part = q("share"), used = q("used"); assert.ok(Number.isInteger(whole)); assert.ok(whole >= part && part > used);
  const plan = sheetPlan(cutList(items)); near(used, plan.reduce((n, s) => n + s.now.boards / (s.size.l * s.size.w), 0), 1e-6); near(part, plan.reduce((n, s) => n + (s.now.opened - s.now.keep) / (s.size.l * s.size.w), 0), 1e-6);
});
test("a leftover replaces a sheet, costs what is written with it, and is not offered once used", () => {
  const items = [piece("nightstand")], rows = cutList(items), s = sheetPlan(rows)[0], scrap: Scrap = { id: "R1", m: s.m, t: s.t, l: 2300, w: 1200, value: 40, on }, p = priceAll(items), c = costs({ items, hours: 1 }, p, { scraps: [scrap] }); const mine = c.plan.find((x) => x.key === s.key)!; assert.equal(mine.sheets[0].from, "R1"); assert.equal(c.lines.find((l) => l.key === "scrap")!.total, 40); assert.ok(mine.now.sheets < s.now.sheets);
  assert.ok(costs({ items, hours: 1 }, p, { scraps: [{ ...scrap, used: { on, by: "x", id: "x" } }] }).plan.every((x) => x.now.bins === 0)); assert.ok(costs({ items, hours: 1 }, p, { scraps: [{ ...scrap, t: 9 }] }).plan.every((x) => x.now.bins === 0));
});
test("a layout set by hand stays while the design keeps its boards, and goes when they change", () => {
  const it = piece("kbase"), rows = cutList([it]), s = sheetPlan(rows)[0], held = { [s.key]: [{ ...s.sheets[0], held: true as const }] }, again = sheetPlan(rows, { held })[0]; assert.ok(again.sheets[0].held); assert.equal(again.lost, 0); assert.equal(again.sheets.flatMap((x) => x.laid).length, s.sheets.flatMap((x) => x.laid).length);
  const other = sheetPlan(cutList([{ ...it, raw: { ...it.raw, w: 900 } }]), { held })[0]; assert.ok(other.lost > 0 && !other.sheets.some((x) => x.held)); assert.equal(other.sheets.flatMap((x) => x.laid).length + other.tooBig.length, other.ask.needs.length + other.tooBig.length);
});
test("two sheet sizes: the plan and the cost use the one that is chosen", () => {
  const items = [piece("wardrobe")], base = priceAll(items), key = sheetPlan(cutList(items))[0].key, p = { ...base, unit: { ...base.unit, [`${key}@2800x2070`]: { v: 1, on } } }, c = costs({ items, hours: 1 }, p, { aim: "cost" }); assert.ok(c.lines.some((l) => l.key === `${key}@2800x2070` && l.qty > 0)); assert.ok(!c.lines.some((l) => l.key === key));
});
test("price: margin, markup, fees, discount and the lowest price all agree", () => {
  const p = { ...priceDefaults, margin: 40, fee: 2, commission: 3 }, a = priced(1000, p); near(a.net, 1000 / 0.55); near(a.profit, a.net * 0.4); near(a.net - a.fees - 1000, a.profit); near(a.floor, 1000 / 0.95); const b = priced(1000, { ...p, how: "markup" }); near(b.profit, 400);
  const off = priced(1000, p, { buyer: "retail", off: 10 }); near(off.net, a.net * 0.9); assert.ok(off.profit < a.profit); near(priced(1000, p, { buyer: "retail", off: (1 - a.floor / a.net) * 100 }).profit, 0, 1e-6); near(priced(1000, { ...p, kinds: { wholesale: 20 } }, { buyer: "wholesale", off: 0 }).want, 20); assert.equal(priced(1000, { ...p, margin: 95 }).net, 0);
});
test("VAT inside material prices is taken out once, and only from what is bought", () => {
  const items = [piece("kbase")], p = priceAll(items, 114), a = costs({ items, hours: 2 }, p), b = costs({ items, hours: 2 }, { ...p, vatIn: true }), of = (c: typeof a, k: string) => c.lines.find((l) => l.key === k)!.total; near(of(b, "labour"), of(a, "labour")); near(of(b, "ware:hinge") * 1.14, of(a, "ware:hinge"));
});
test("the pieces add up to the whole, and a change is traced to its lines", () => {
  const items = [piece("kbase"), piece("ktall"), piece("dining")], p = priceAll(items, 50, { overhead: 12, rework: 3 }), c = costs({ items, hours: 0 }, p), each = perPiece(items, c, p); assert.equal(each.length, 3); near(each.reduce((n, x) => n + x.total, 0), c.total, 0.01); near(c.total, (c.direct * 1.03) * 1.12, 0.01);
  const next = costs({ items: items.slice(0, 2), hours: 0 }, p), d = changed(c, next); near(d.reduce((n, x) => n + x.diff, 0), next.direct - c.direct, 0.01); assert.equal(changed(c, c).length, 0); assert.ok(Math.abs(d[0].diff) >= Math.abs(d[d.length - 1].diff));
});
test("old prices are named", () => { const items = [piece("kbase")], c = costs({ items, hours: 1 }, priceAll(items)); assert.equal(stale(c.lines, shopDefaults, "2027-01-10").length, 0); assert.equal(stale(c.lines, shopDefaults, "2027-06-10").length, c.lines.length); assert.equal(sheetDefaults.l, 2440); });
test("the hardware level changes the runners, the drawer boxes and what they cost", () => {
  const at = (fittings: string, id = "kdrawers") => piece(id, { fittings }), side = (it: Piece) => make(it).parts.filter((p) => p.key.startsWith("drawer0-side")), inner = (it: Piece) => side(it)[1].pos[0] - side(it)[0].pos[0] - side(it)[0].size[0], usual = at("standard"), prem = at("premium");
  const room = (it: Piece) => { const b = make(it).parts; return b.find((p) => p.key === "side-r")!.pos[0] - b.find((p) => p.key === "side-l")!.pos[0] - 18; }; near(room(prem) - inner(prem), 42); near(room(usual) - inner(usual), 26 + 30); assert.deepEqual(make(piece("kdrawers")).parts, make(usual).parts, "unchanged designs stay as they were");
  const keys = (it: Piece) => hardware([it]).map((w) => w.key); assert.ok(keys(prem).some((k) => k.startsWith("runner-under-")) && keys(prem).includes("lock-under")); assert.ok(keys(at("essential")).some((k) => k.startsWith("runner-roll-"))); assert.ok(keys(at("luxury")).includes("mat")); assert.ok(keys(at("luxury", "kbase")).includes("hinge-wide")); assert.equal(hardware([at("luxury", "kbase")]).find((w) => w.key === "hinge-plate")!.qty, 4);
  const base = cutList([prem]).find((r) => r.name.en === "Drawer bottom")!; near(base.cl - base.l, 12); near(base.cw - base.w, 12);
});
