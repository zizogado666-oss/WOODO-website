// node --test tests/lights.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { allLights, hasLight, lit, place, places } from "../src/components/pro/glow.ts";
import { circuits, lightLines, lightWare, tape, tapes } from "../src/components/pro/lights.ts";
import { template, templates } from "../src/components/pro/furniture.ts";
import { priceList } from "../src/components/pro/pricelist.ts";
import { blank, make, newPiece, readProject, type Item, type Piece } from "../src/components/pro/project.ts";
import { newRoom } from "../src/components/pro/room.ts";
import { cutList, hardware } from "../src/components/pro/workshop.ts";
import { costs, priceDefaults } from "../src/components/pro/costing.ts";

const piece = (tpl: string, raw = {}, y = 0): Piece => { const it = newPiece([], tpl, template(tpl)!.label.en, raw); return { ...it, pos: [0, y || it.pos[1], 0] }; };
const seen = (items: Item[]) => items.map((i) => ({ id: i.id, parts: make(i).parts })), P = (id: string) => places.find((p) => p.id === id)!;
const strips = (i: Item) => make(i).parts.filter((p) => p.lamp?.fit);

test("one press lights the places it names and a second press takes the light out", () => {
  const items = [piece("kwall", { w: 600 }, 1400), piece("kbase", { w: 600 })], on = place(items, P("under"));
  assert.ok(on.on && on.n === 1); assert.equal(strips(on.items[0]).length > 0, true); assert.equal(strips(on.items[1]).length, 0); assert.ok(lit(on.items[0], P("under")));
  const off = place(on.items, P("under")); assert.ok(!off.on); assert.equal(strips(off.items[0]).length, 0);
});
test("a locked piece keeps its lights as they are, and a choice limits the press", () => {
  const a = { ...piece("kwall", { w: 600 }, 1400), locked: true }, b = piece("kwall", { w: 800 }, 1400), c = piece("kwall", { w: 900 }, 1400), r = place([a, b, c], P("under"), [a.id, b.id]);
  assert.equal(r.n, 1); assert.deepEqual(r.items.map(hasLight), [false, true, false]);
});
test("every place works on some piece in the library, and every strip stays inside its piece", () => {
  const all = templates.filter((t) => !t.old).map((t) => piece(t.id));
  for (const q of places) {
    const mine = [...all, ...["kwall", "kglass"].filter((id) => template(id)).map((id) => piece(id, {}, 1400))].filter(q.of); assert.ok(mine.length, q.id);
    const done = place(mine, q).items.map(strips); assert.ok(done.some((s) => s.length), `${q.id} gives light`);
    for (const s of done.flat()) assert.ok(s.size.every((v) => v > 0 && v < 6000), `${q.id} ${s.key}`);
  }
});
test("the list counts the strip by the metre, cut to its step, with a channel, cover and driver that carries the load", () => {
  const it = place([piece("kwall", { w: 900 }, 1400)], P("under")).items, s = strips(it[0]), f = s[0].lamp!.fit!, w = lightWare(seen(it)), of = (k: string) => w.find((x) => x.key.startsWith(k));
  const t = tape(f.tape), run = of("led-tape")!; assert.equal(run.per, "m"); assert.ok(run.qty >= f.mm / 1000 && run.qty < (f.mm + t.cut) / 1000 + 1e-9); assert.ok(Math.abs((run.qty * 1000) % t.cut) < 1e-6 || Math.abs((run.qty * 1000) % t.cut - t.cut) < 1e-6);
  assert.ok(of("led-channel") && of("led-cover") && of("led-driver"));
  const c = circuits(seen(it), 20)[0]; assert.ok(c.drivers.reduce((n, d) => n + d.w * d.qty, 0) * 0.8 >= c.watts - 1e-6);
});
test("drivers never carry more than the reserve allows, and every size is one that is sold", () => {
  const many = place(Array.from({ length: 14 }, () => piece("kwall", { w: 1000, tape: "strong" }, 1400)), P("under")).items;
  for (const spare of [0, 20, 40]) for (const c of circuits(seen(many), spare)) { const cap = c.drivers.reduce((n, d) => n + d.w * d.qty, 0); assert.ok(cap * (1 - spare / 100) >= c.watts - 1e-6, `${spare}% ${cap} W for ${c.watts}`); assert.ok(c.drivers.every((d) => [20, 40, 60, 90].includes(d.w))); assert.ok(c.drivers.reduce((n, d) => n + d.qty, 0) > 1); }
});
test("lights on one circuit with different switches are pointed out", () => {
  const a = place([piece("kwall", { w: 600 }, 1400)], P("under")).items[0] as Piece, b = { ...a, id: "b", raw: { ...a.raw, ctrl: "dimmer" } }; assert.ok(circuits(seen([a, b]))[0].mixed); assert.ok(!circuits(seen([a, { ...a, id: "c" }]))[0].mixed);
});
test("a channel let into a board is written on its cut-list row, and light never becomes a board", () => {
  const plain = piece("kwall", { w: 600 }, 1400), it = place([plain], P("under")).items; const rows = cutList(it); assert.ok(rows.some((r) => r.notes.some((n) => /groove|channel/i.test(n.en))), JSON.stringify(rows.map((r) => r.notes)));
  assert.equal(rows.reduce((n, r) => n + r.qty, 0), cutList([plain]).reduce((n, r) => n + r.qty, 0));
});
test("one change reaches every fitted light and leaves the rest alone", () => {
  const items = [...place([piece("kwall", { w: 600 }, 1400)], P("under")).items, piece("kbase")], r = allLights(items, { tone: "3000", tape: "cob" }) as Piece[]; assert.equal(strips(r[0])[0].lamp!.fit!.tape, "cob"); assert.equal(r[1], items[1]);
});
test("everything the lights need has a line in the price list, and prices reach the cost", () => {
  const items = place([piece("kwall", { w: 900 }, 1400)], P("under")).items, lines = new Set(lightLines().map((l) => l.key));
  for (const t of tapes) for (const chan of ["recess", "surface", "corner", "slim"]) for (const w of lightWare(seen(allLights(items, { tape: t.id, chan })))) assert.ok(lines.has(w.key), w.key);
  const tapeLine = hardware(items).find((w) => w.key.startsWith("led-tape"))!, key = costs({ items, hours: 0 }, priceDefaults).lines.find((l) => l.key.endsWith(tapeLine.key))!.key, c = costs({ items, hours: 0 }, { ...priceDefaults, unit: { [key]: { v: 100, on: "2026-12-25" } } });
  assert.equal(c.lines.find((l) => l.key === key)!.total, tapeLine.qty * 100); assert.ok(priceList);
});
test("dimmer level and switched-off circuits are kept with the project, and bad values are not", () => {
  const room = newRoom("kitchen"), p = { ...blank("x", "cm"), room: { ...room, light: { ...room.light, leds: 0.4, off: [2] } } }; const back = readProject(JSON.parse(JSON.stringify(p)))!; assert.equal(back.room!.light.leds, 0.4); assert.deepEqual(back.room!.light.off, [2]);
  const bad = readProject(JSON.parse(JSON.stringify({ ...p, room: { ...p.room, light: { ...p.room.light, leds: 9, off: ["x", 99] } } })))!; assert.ok((bad.room!.light.leds ?? 1) <= 1); assert.ok(!(bad.room!.light.off ?? []).some((n) => typeof n !== "number"));
});
