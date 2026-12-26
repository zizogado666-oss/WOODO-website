// node --test tests/pro.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { build, defsOf, resolve, sag, template, templates, type Raw } from "../src/components/pro/furniture.ts";
import { material } from "../src/components/pro/materials.ts";
import { mirror } from "../src/components/pro/arrange.ts";
import { align, blank, breakApart, clashes, copies, fromSpec, make, newBoard, newPiece, patch, readProject, record, redo, resize, saw, setValue, sizeOf, turn, undo, worldBox, type Item, type Piece } from "../src/components/pro/project.ts";
import { evaluate, show } from "../src/components/pro/units.ts";
import { chains, csv, cutList, flat, hardware, sheetDefaults, sheetPlan, type SheetSet } from "../src/components/pro/workshop.ts";
import { costs, priceDefaults } from "../src/components/pro/costing.ts";
import { parseSpec } from "../src/components/studio/model.ts";

const near = (a: number, b: number, e = 0.01) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const piece = (tpl: string, raw: Raw = {}) => newPiece([], tpl, tpl, raw);

test("typed lengths: units, sums, formulas and nonsense", () => {
  assert.equal(evaluate("1200", "mm"), 1200);
  assert.equal(evaluate("120", "cm"), 1200);
  assert.equal(evaluate("1.2m", "mm"), 1200);
  near(evaluate('10"', "mm")!, 254);
  assert.equal(evaluate("2*18+1200", "mm"), 1236);
  assert.equal(evaluate("2*60cm + 5mm", "m"), 1205);
  assert.equal(evaluate("w/2 - 2", "cm", { w: 1600 }), 780);
  assert.equal(evaluate("w/cols", "mm", { w: 1600, cols: 4 }, ["cols"]), 400);
  assert.equal(evaluate("١٢٠", "cm"), 1200);
  for (const s of ["", "abc", "1200 mm mm", "5/0", "(3", "w*w", "constructor", "1;2"]) assert.equal(evaluate(s, "mm", { w: 5 }), null, s);
  assert.equal(show(1605, "cm"), "160.5");
});

test("linked dimensions follow each other, and loops are caught", () => {
  const t = template("nil")!;
  assert.equal(resolve(t, { w: 2000, d: { f: "w/4", u: "mm" } }).p.d, 500);
  const loop = resolve(t, { w: { f: "h*2", u: "mm" }, h: { f: "w/2", u: "mm" } });
  assert.ok(loop.bad.length > 0 && Number.isFinite(loop.p.w) && Number.isFinite(loop.p.h));
  assert.equal(resolve(t, { w: 99999 }).p.w, 4000);
  assert.equal(resolve(t, { base: "<script>" }).p.base, "legs");
});

test("every template, at its limits and in between, builds boards that stay inside its outside size", () => {
  for (const t of templates) {
    const lens = defsOf(t).filter((d) => d.type === "len" || d.type === "int");
    const tries: Raw[] = [{}, ...lens.flatMap((d): Raw[] => [{ [d.key]: d.min }, { [d.key]: d.max }, { [d.key]: (d.min + d.max) / 2 }]), ...defsOf(t).flatMap((d): Raw[] => (d.type === "bool" ? [{ [d.key]: true }, { [d.key]: false }] : d.type === "pick" ? d.of.map(([v]) => ({ [d.key]: v })) : []))];
    for (const raw of tries) {
      const { parts, p, issues } = build(t, raw, t.looks), id = `${t.id} ${JSON.stringify(raw)}`;
      assert.ok(parts.length > 0, id);
      assert.equal(new Set(parts.map((x) => x.key)).size, parts.length, `${id}: two boards share a key`);
      for (const x of parts) assert.ok(x.size.every((v) => v > 0 && Number.isFinite(v)) && x.pos.every(Number.isFinite), `${id}: ${x.key}`);
      if (issues.some((i) => i.level === "stop") || ["bed", "kidbed"].includes(t.gen) || t.prop) continue; // beds are sized by their mattress
      const slack = t.gen === "thing" ? 0.15 : 0.01; for (const x of parts) {
        if (x.role === "metal" || x.decor || x.tilt || x.shape === "cast" || x.key.startsWith("screen")) continue; // handles stand proud of the doors, cushions sit on top; shaped parts are measured by their surface in library.test.ts
        assert.ok(Math.abs(x.pos[0]) + x.size[0] / 2 <= p.w / 2 + slack, `${id}: ${x.key} is too wide`);
        if (t.gen !== "wallShelf" && x.key !== "upstand") assert.ok(x.pos[1] + x.size[1] / 2 <= p.h + slack && x.pos[1] - x.size[1] / 2 >= -slack, `${id}: ${x.key} is too tall`);
        if (t.gen === "cabinet") assert.ok(Math.abs(x.pos[2]) + x.size[2] / 2 <= p.d / 2 + 0.01, `${id}: ${x.key} is too deep`);
      }
    }
    assert.ok(!build(t, {}, t.looks).issues.some((i) => i.level === "stop"), `${t.id} starts out impossible`);
  }
});

test("boards of one piece never occupy the same space", () => {
  for (const t of templates) {
    if (t.gen === "frame" || t.prop || ["chair", "lounge"].includes(t.gen)) continue; // the panel sits in a rebate, inside the frame; chair joints are tenoned into each other
    const joint = t.gen === "thing" ? 50 : 0.6, parts = build(t, {}, t.looks).parts.filter((x) => !x.decor && !x.tilt?.[1] && !x.tilt?.[0] && !(joint > 1 && (x.shape === "cast" || x.tilt || x.role === "soft" || Math.min(...x.size) > 100))); // turned fronts have a check of their own in fitting.test.ts; furniture written as text is drawn with its tenons and laps, up to 50 mm deep, and thick bodies become boards in the cut list
    for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
      const flat = (q: (typeof parts)[number]) => (Math.abs(Math.abs(q.tilt?.[2] ?? 0) - 90) < 0.1 ? { ...q, size: [q.size[1], q.size[0], q.size[2]] } : q), a = flat(parts[i]), b = flat(parts[j]); if (`${a.key}-pane` === b.key || [a, b].some((q) => /^(Halved|Mitred|Set into)/.test(q.note?.en ?? ""))) continue; const over = [0, 1, 2].map((k) => (a.size[k] + b.size[k]) / 2 - Math.abs(a.pos[k] - b.pos[k]));
      assert.ok(over.some((v) => v <= joint), `${t.id}: ${a.key} runs into ${b.key} by ${over.map((v) => v.toFixed(1))}`);
    }
  }
});

test("a wider cabinet gets longer shelves and doors, never thicker boards", () => {
  const a = piece("nil"), b = resize(a, 0, 2000) as Piece, find = (it: Item, k: string) => make(it).parts.find((p) => p.key === k)!;
  assert.equal(sizeOf(b)[0], 2000);
  assert.equal(find(a, "side-l").size[0], 18); assert.equal(find(b, "side-l").size[0], 18);
  near(find(b, "b0-shelf1").size[0] - find(a, "b0-shelf1").size[0], 50);
  near(find(b, "b0-door0").size[0] - find(a, "b0-door0").size[0], 50, 1);
  assert.equal(find(b, "b0-door0").size[2], 18);
  // changes to one board survive a resize
  const c = resize({ ...a, own: { "b0-door0": { look: { m: "walnut", f: "oil" } } } }, 0, 1700);
  assert.equal(find(c, "b0-door0").look.m, "walnut");
});

test("a dining table matches a hand-worked cut list", () => {
  const rows = cutList([piece("dining", { w: 1800, d: 900, h: 750, tt: 30, leg: 70, inset: 55, ah: 100, at: 20 })]), by = (n: string) => rows.find((r) => r.name.en === n)!;
  const is = (n: string, qty: number, l: number, w: number, t: number) => { const r = by(n); assert.deepEqual([r.qty, r.l, r.w, r.t], [qty, l, w, t], n); };
  is("Top", 1, 1800, 900, 30); is("Leg", 4, 720, 70, 70); is("Long apron", 2, 1550, 100, 20); is("Short apron", 2, 650, 100, 20);
  near(by("Top").kg, 1.8 * 0.9 * 0.03 * material("oak-euro").density);
});

test("cut list for the Nil sideboard: counts, banding, hardware", () => {
  const it = piece("nil"), rows = cutList([it]), q = (n: string) => rows.filter((r) => r.name.en === n).reduce((s, r) => s + r.qty, 0);
  assert.deepEqual([q("Side"), q("Upright"), q("Shelf"), q("Door"), q("Leg")], [2, 3, 4, 4, 6]); // six legs: a case over 1600 wide gets a middle pair
  const door = rows.find((r) => r.name.en === "Door")!, shelf = rows.find((r) => r.name.en === "Shelf")!;
  assert.deepEqual([door.long, door.short, door.notes.length], [2, 2, 1]);
  assert.deepEqual([shelf.long, shelf.short], [1, 0]);
  assert.equal(hardware([it]).find((w) => w.key === "hinge")!.qty, 8);
  assert.equal(rows.reduce((n, r) => n + r.qty, 0), make(it).parts.filter((x) => !x.decor).length); // hinges, pins and sockets are drawn, not cut
});

test("sheet layouts: every board placed once, inside the sheet, apart by the saw cut, grain kept", () => {
  const items = ["wardrobe", "shelving", "dresser", "base", "files"].map((t) => piece(t)), rows = cutList(items), sets: SheetSet[] = [sheetDefaults, { l: 2800, w: 2070, kerf: 4, trim: 15, keep: 300 }];
  for (const o of sets) for (const s of sheetPlan(rows, { sheet: o })) {
    const mine = rows.filter((r) => r.look.m === s.m && r.t === s.t), left = new Map(mine.map((r) => [r.code, r.qty]));
    for (const sheet of s.sheets) {
      for (const a of sheet.laid) {
        const r = mine.find((x) => x.keys.includes(a.key))!; left.set(r.code, left.get(r.code)! - 1);
        if (material(s.m).grain) assert.ok(!a.turned && a.l === r.cl, "grain was turned");
        assert.ok(a.x >= o.trim - 1e-6 && a.y >= o.trim - 1e-6 && a.x + a.l <= o.l - o.trim + 1e-6 && a.y + a.w <= o.w - o.trim + 1e-6, "off the sheet");
        for (const b of sheet.laid) if (a !== b) assert.ok(a.x + a.l + o.kerf <= b.x + 1e-6 || b.x + b.l + o.kerf <= a.x + 1e-6 || a.y + a.w + o.kerf <= b.y + 1e-6 || b.y + b.w + o.kerf <= a.y + 1e-6, `${a.code} touches ${b.code}`);
      }
    }
    for (const r of mine) assert.equal(left.get(r.code), s.tooBig.includes(r) ? r.qty : 0, `${r.code} is missing`);
    assert.ok(s.used <= 1);
  }
});

test("costs: nothing invented, gaps reported, margin and VAT add up", () => {
  const project = { items: [piece("nil")], hours: 10 }, none = costs(project, priceDefaults);
  assert.equal(none.total, 0); assert.equal(none.missing, none.lines.length);
  const unit = Object.fromEntries(none.lines.map((l) => [l.key, { v: 100, on: "2026-12-24" }]));
  const full = costs(project, { unit, waste: 20, overhead: 10, margin: 50, vat: 14 });
  assert.equal(full.missing, 0);
  near(full.total, full.lines.reduce((n, l) => n + l.qty * 100, 0) * 1.1);
  near(full.net, full.total * 2); near(full.profit, full.total); near(full.final, full.net * 1.14);
});

test("shelf sag matches the standard beam formula", () => {
  near(sag(850, 300, 18, 3000), 4.66, 0.02);
  assert.ok(build(template("bookcase")!, { w: 1400, t: 16 }, { body: { m: "mdf", f: "raw" } }).issues.some((i) => /bend/.test(i.text.en)));
});

test("sawing, copying, mirroring, breaking apart", () => {
  const b = { ...newBoard([], "box", "Board"), rot: [0, 90, 0] as [number, number, number] }, two = saw(b, 0, 300, (n) => `B${n}`)!;
  assert.deepEqual([two[0].size[0], two[1].size[0]], [300, 497]);
  const box = [worldBox(two[0]), worldBox(two[1])], whole = worldBox(b);
  near(Math.min(box[0].min[2], box[1].min[2]), whole.min[2]); near(Math.max(box[0].max[2], box[1].max[2]), whole.max[2]);
  assert.equal(saw(b, 0, 799, String), null);
  const row = copies([b], [b.id], 3, 2, 50);
  assert.equal(row.length, 3); near(row[2].pos[2] - b.pos[2], 3 * 850);
  assert.equal(new Set([b, ...row].map((x) => x.name)).size, 4);
  const m = mirror([b], [b.id], { copy: true }).items[1]; near(worldBox(m).max[2], worldBox(b).min[2]); // at its own right-hand end: this board is turned a quarter
  const n = piece("desk"), loose = breakApart(n, (l) => l.en), sum = (rows: ReturnType<typeof cutList>) => rows.reduce((s, r) => s + r.qty * r.l * r.w * r.t, 0);
  near(sum(cutList(loose)), sum(cutList([n])), 1);
  near(turn([1, 0, 0], [0, 90, 0])[2], -1);
});

test("clashes are found, neighbours are not", () => {
  const a = piece("nil"), b = { ...newPiece([a], "nil", "nil"), pos: [1800, 0, 0] as [number, number, number] };
  assert.equal(clashes([a, b]).length, 0);
  assert.equal(clashes([a, { ...b, pos: [1700, 0, 0] }]).length, 1);
  assert.equal(patch([{ ...a, locked: true }], [a.id], (i) => setValue(i as Piece, "w", 900))[0].pos, a.pos);
});

test("saved files come back the same, and damaged ones do no harm", () => {
  const p = { ...blank("Test"), items: [piece("nil", { d: { f: "w/4", u: "cm" } }), newBoard([], "cyl", "Leg")] };
  const back = readProject(JSON.parse(JSON.stringify(p)))!;
  assert.deepEqual(cutList(back.items).map((r) => [r.l, r.w, r.t]), cutList(p.items).map((r) => [r.l, r.w, r.t]));
  assert.equal(readProject({ v: 2, items: [] }), null); assert.equal(readProject("x"), null);
  const odd = readProject({ v: 1, items: [null, 5, { kind: "piece", tpl: "constructor", pos: [0, 0, 0], rot: [0, 0, 0] }, { kind: "board", pos: [0, 0, 0], rot: [0, 0, 0], size: [1e9, NaN, 3], look: {} }, { kind: "piece", tpl: "nil", pos: [0, 0, 0], rot: [0, 0, 0], raw: { w: "wide", h: null }, looks: { body: { m: "gold", f: "oil" } } }] })!;
  assert.equal(odd.items.length, 1); assert.ok(cutList(odd.items).length > 5);
});

test("customer designs open at the same size", () => {
  for (const q of ["t=shelf&w=100&h=200&d=30&n=5&top=arch&wood=oak", "t=side&w=180&h=75&d=45&n=4&wood=walnut", "t=table&w=140&h=75&d=65&wood=oak", "t=bench&w=150&h=45&d=40&wood=painted"]) {
    const s = parseSpec(new URLSearchParams(q)), { item, arch } = fromSpec(s, "x"), z = sizeOf(item);
    near(z[0], s.w * 10); near(z[1], s.h * 10); near(z[2], s.d * 10, 0.5); assert.equal(arch, s.top === "arch");
  }
});

test("flat views have the true size, and CSV cells cannot run as formulas", () => {
  const it = piece("bookcase"), f = flat([it], "front"), s = flat([it], "side"), z = sizeOf(it);
  near(f.w, z[0]); near(f.h, z[1]); near(s.w, z[2]);
  assert.ok(flat([piece("nil")], "open").polys.length < flat([piece("nil")], "front").polys.length);
  assert.ok(csv([["=1+1", 5, 'a "b", c']]).includes(`'=1+1,5,"a ""b"", c"`));
});

test("undo steps back through changes and groups typing in one field", () => {
  const a = piece("nil"), h0: Parameters<typeof record>[0] = { past: [], items: [a], room: null, future: [], tag: "" };
  const typed = [1700, 1750, 1800].reduce((h, w) => record(h, [setValue(h.items[0] as Piece, "w", w)], "w"), h0);
  assert.equal(typed.past.length, 1);
  assert.equal(undo(typed).items[0], a); assert.equal(sizeOf(redo(undo(typed)).items[0])[0], 1800);
  assert.equal(undo(h0), h0); assert.equal(record(typed, [a], "x").future.length, 0);
});

test("aligning, and the running measurements of a cabinet", () => {
  const a = piece("nil"), b = newPiece([a], "desk", "desk"), its = align([a, b], [a.id, b.id], 2, "min");
  near(worldBox(its[0]).min[2], worldBox(its[1]).min[2]);
  const c = chains(piece("bookcase"));
  assert.deepEqual([c.x[0], c.x[1], c.x.at(-1)], [0, 25, 900]); assert.equal(c.y.at(-1), 2100);
  assert.equal(chains(piece("nil")).x.length, 10);
});
