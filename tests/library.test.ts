import assert from "node:assert/strict";
import { test } from "node:test";
import { Euler, Quaternion, Vector3 } from "three";
import { build, template, templates } from "../src/components/pro/furniture.ts";
import { make, newPiece, resize, type Piece } from "../src/components/pro/project.ts";
import { material } from "../src/components/pro/materials.ts";
import { costs, priceDefaults } from "../src/components/pro/costing.ts";
import { boards, cutList, sheetDefaults } from "../src/components/pro/workshop.ts";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { draw, solid } from "../src/components/pro/solid.ts";
import { cats, subOf, subs } from "../src/components/pro/taxonomy.ts";
import { entries, noCatalogue } from "../src/components/pro/catalogue.ts";
import { priceOf } from "../src/components/pro/pricing.ts";
import { shopDefaults } from "../src/components/pro/making.ts";
import { tally, variantOf } from "../src/components/pro/library/tally.ts";

const piece = (id: string) => newPiece([], id, id), top = (p: { pos: number[]; size: number[] }, a: number) => p.pos[a] + p.size[a] / 2, low = (p: { pos: number[]; size: number[] }, a: number) => p.pos[a] - p.size[a] / 2;

test("a table made longer and taller keeps its thicknesses, its rails still end at the legs and its top still lies on them", () => {
  const t = template("td-extend")!; for (const raw of [{ w: 2200, h: 750, d: 950 }, { w: 3000, h: 1000, d: 1300 }, { w: 1500, h: 600, d: 700 }]) {
    const { parts, p } = build(t, raw, t.looks), legs = parts.filter((x) => x.name.en === "Leg"), rail = parts.find((x) => x.name.en === "Rail" && x.size[0] > x.size[2])!, lid = parts.find((x) => x.name.en === "Top")!;
    assert.equal(legs.length, 4); assert.ok(Math.abs(lid.size[1] - 28) < 0.01); assert.ok(Math.abs(top(lid, 1) - p.h) < 0.6, "top"); for (const l of legs) { assert.ok(Math.abs(top(l, 1) - low(lid, 1)) < 0.6, `leg ${top(l, 1)} against ${low(lid, 1)}`); assert.ok(Math.abs(low(l, 1)) < 0.6); assert.ok(Math.abs(l.size[0] - 74) < 0.01); }
    assert.ok(Math.abs(top(rail, 0) - Math.min(...legs.map((l) => (low(l, 0) > 0 ? low(l, 0) : Infinity)))) < 0.6, "rail"); assert.ok(Math.abs(top(rail, 1) - low(lid, 1)) < 0.6);
  }
});
test("no board of a workshop piece is thicker than a workshop could cut: thick bodies become cases and shells", () => {
  for (const t of templates) { if (t.prop || t.gen !== "thing") continue; for (const r of cutList([piece(t.id)])) if (["solid", "sheet"].includes(material(r.look.m).kind)) assert.ok(r.t <= 160 || r.w <= 220, `${t.id}: ${r.name.en} ${r.l} × ${r.w} × ${r.t}`); }
  const it = piece("kn-seat") as Piece, body = make(it).parts.find((p) => p.name.en === "Panel")!, six = boards(body), [w, h, d] = body.size; assert.equal(six.length, 6); // the six boards fill the outside of the block and leave the middle empty
  const full = w * h * d - (w - 36) * (h - 36) * (d - 36); assert.ok(Math.abs(six.reduce((n, b) => n + b.size[0] * b.size[1] * b.size[2], 0) - full) < 1);
  const wide = resize(it, 0, 2600) as Piece; assert.ok(cutList([wide]).some((r) => r.name.en === "Panel: face" && Math.abs(r.l - (make(wide).parts.find((p) => p.name.en === "Panel")!.size[0] - 36)) < 0.2));
});
test("drawers that would leave only a slit under them share the whole height", () => {
  const { parts } = make(piece("sb-3d3")), fronts = parts.filter((p) => /b1-dr\d-face/.test(p.key)); assert.equal(fronts.length, 3); assert.ok(!parts.some((p) => p.key === "b1-door0"));
});
test("metal work, foam and cloth of a made piece each get a line in the cost, and are named as missing while they have no price", () => {
  const it = piece("td-tulip"), metal = make(it).parts.filter((p) => material(p.look.m).kind === "metal"); assert.ok(metal.length); const c = costs({ items: [it], hours: 0 }, priceDefaults), line = c.lines.find((l) => l.key.startsWith("metal:"))!;
  assert.ok(line && !line.price && line.per.en === "kg"); const solid = metal.reduce((n, p) => n + (p.size[0] * p.size[1] * p.size[2] * material(p.look.m).density) / 1e9, 0); assert.ok(line.qty > 5 && line.qty < solid / 4, `${line.qty} kg of ${solid}`); // a hollow base, not a block
  const sofa = template("be-tuft")!, s = costs({ items: [piece(sofa.id)], hours: 0 }, priceDefaults), soft = make(piece(sofa.id)).parts.filter((p) => !p.decor && !p.hidden && material(p.look.m).kind === "fabric" && Math.min(...p.size) > 25), foam = soft.reduce((n, p) => n + (p.size[0] * p.size[1] * p.size[2]) / 1e9, 0);
  assert.ok(foam > 0.1); assert.ok(Math.abs(s.lines.find((l) => l.key === "foam")!.qty - foam) < foam * 0.01); assert.ok(s.lines.some((l) => l.key.startsWith("fabric:")));
});
test("a raised field or an inlaid line on a door is cut once for each face, never as a block through the door", () => {
  const door = make(piece("dl-two")).parts.filter((p) => p.faces); assert.equal(door.length, 2); const rows = cutList([piece("dl-two")]).filter((r) => r.name.en === "Moulding"); assert.equal(rows.reduce((n, r) => n + r.qty, 0), 4); for (const r of rows) assert.equal(r.t, 10);
  const line = cutList([piece("dl-lines")]).filter((r) => material(r.look.m).kind === "metal"); assert.ok(line.length); for (const r of line) assert.ok(r.t <= 5, `${r.name.en} ${r.t}`);
});

type Row = { id: string; name: string; ar: string; category: string; subcategory: string; tags: string[]; size: number[]; parts: number; faces: number; drawing: string; picture: boolean; usable: boolean; variantOf?: string; optionOf?: string };
test("the manifest lists every product as it really is, and at least 2,001 of them are different models", () => {
  const m: { tally: typeof tally; products: Row[] } = JSON.parse(readFileSync(new URL("../docs/library-manifest.json", import.meta.url), "utf8")), all = templates.filter((t) => !t.old), rows = m.products;
  assert.deepEqual(rows.map((r) => r.id).sort(), all.map((t) => t.id).sort()); assert.deepEqual(m.tally, tally);
  // The numbers are counted again from the lines, not read from the top of the file
  assert.equal(rows.filter((r) => r.usable).length, tally.usable); assert.equal(rows.filter((r) => r.usable && !r.variantOf).length, tally.models); assert.ok(tally.strict <= tally.models && tally.strict >= 2001, `strict ${tally.strict}`);
  assert.deepEqual(Object.fromEntries(rows.flatMap((r) => (r.variantOf ? [[r.id, r.variantOf]] : []))), variantOf); assert.equal(new Set(rows.filter((r) => !r.variantOf).map((r) => r.drawing)).size, rows.filter((r) => !r.variantOf).length);
  for (const r of rows) { const at = subOf(template(r.id)!); assert.equal(r.category, at.cat, r.id); assert.equal(r.subcategory, at.key, r.id); assert.ok(r.name && r.ar && r.tags.length && r.parts && (r.faces || r.id === "person") && r.size.every((v) => v > 0), r.id); assert.equal(r.picture, existsSync(new URL(`../public/images/studio/t-${r.id}.webp`, import.meta.url)), `${r.id}: picture`); }
  for (const t of templates) assert.ok(subOf(t).key, t.id); // earlier products and brought-in models too: a saved product may be made from one
  for (const s of subs) assert.ok(s.key === "brought" || rows.some((r) => r.subcategory === s.key), `${s.key} is empty`); for (const c of Object.keys(cats)) assert.ok(subs.some((s) => s.cat === c), `${c} is empty`);
  // One in twelve is drawn again: the fingerprint in the file must come from the shape itself
  for (const r of rows.filter((_, i) => i % 12 === 5)) assert.equal(createHash("sha1").update(draw(solid(newPiece([], r.id, "x")))).digest("hex").slice(0, 12), r.drawing, r.id);
});

test("a product can be found by price only when every price it needs is known", () => {
  const all = entries(noCatalogue), desk = { shop: shopDefaults, sheet: sheetDefaults, aim: "sheets" as const }, one = (id: string) => all.find((e) => e.id === id)!, on = "2026-01-01"; assert.equal(priceOf(one("kbase"), priceDefaults, desk, noCatalogue), null);
  const need = costs({ items: [newPiece([], "kbase", "x")], hours: 0 }, priceDefaults).lines.map((l) => l.key), unit = Object.fromEntries(need.map((k) => [k, { v: 100, on }])), prices = { ...priceDefaults, margin: 0, unit }, cost = costs({ items: [newPiece([], "kbase", "x")], hours: 0 }, prices).total, got = priceOf(one("kbase"), prices, desk, noCatalogue)!;
  assert.ok(Math.abs(cost - got - 300 * (1 + prices.overhead / 100)) < 0.01, `packing, delivery and fitting belong to the job: ${cost} ${got}`); assert.ok(Math.abs(priceOf(one("kbase"), { ...prices, margin: 50 }, desk, noCatalogue)! - got * 2 * (1 + prices.vat / 100)) < 0.01);
  assert.equal(priceOf(one("rug"), { ...prices, unit: { "item:rug": { v: 900, on } } }, desk, noCatalogue)! >= 900, true); const { [need.find((k) => k.startsWith("sheet"))!]: _, ...less } = unit; void _; assert.equal(priceOf(one("kbase"), { ...prices, unit: less }, desk, noCatalogue), null);
});

// Sets, things that are fixed to a wall or a worktop one by one, and parts that lie inside the wall
const APART = new Set("bk1-mags ar-gal ar-trip bathshelf bm-slats bmm-pebble by-gem by-wallcross clothes dk-keyboard dk-speaker e-water float fp-long fp-module kfiller ki-blocks ki-train kx-two mrectlit plinths sc-bookhorse sc-books settings shgrid shhidden shjets shwalk2 tapcross tapwall tc-quad tc-twolevel tp-stone tvwall tvwalldark tw-carafe tw-jars tw-jarsglass tw-napkin tw-ricebowl tw-shaker tw-tumblers tw-wine vdoublebowl vflute vguest vslim vthick wcframe".split(" "));
test("no part of a product hangs in the air: every part touches another, unless the product is a set", () => {
  const loose = templates.filter((t) => !t.old && t.gen !== "model" && !APART.has(t.id)).filter((t) => {
    const all = make(newPiece([], t.id, t.id)).parts.filter((p) => !p.hidden).map((p) => { const h = p.size.map((v) => v / 2), q = p.tilt && new Quaternion().setFromEuler(new Euler(...(p.tilt.map((v) => (v * Math.PI) / 180) as [number, number, number]))), far = [0, 1, 2].map((i) => (q ? Math.max(...[[1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1]].map((s) => Math.abs(new Vector3(h[0] * s[0], h[1] * s[1], h[2] * s[2]).applyQuaternion(q).getComponent(i)))) : h[i]) + 5); return { lo: p.pos.map((c, i) => c - far[i]), hi: p.pos.map((c, i) => c + far[i]) }; });
    const seen = new Set([0]), next = [0]; for (let i; (i = next.pop()) !== undefined; ) for (const [j, b] of all.entries()) if (!seen.has(j) && [0, 1, 2].every((k) => all[i!].lo[k] <= b.hi[k] && b.lo[k] <= all[i!].hi[k])) { seen.add(j); next.push(j); }
    return seen.size < all.length;
  });
  assert.deepEqual(loose.map((t) => t.id), []);
});
