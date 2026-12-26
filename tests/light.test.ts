// node --test tests/light.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { adjusted, lookKey, readLook, sameLook, type Look } from "../src/components/pro/materials.ts";
import { rigOf, rigs } from "../src/components/pro/modes.ts";
import { answer, coves, lampKinds, lightAs, moodIds, moods, newLamp } from "../src/components/pro/moods.ts";
import { formats, patterns, readLay } from "../src/components/pro/patterns.ts";
import { blank, make, newPiece, readProject } from "../src/components/pro/project.ts";
import { inside, lampAxes, MAX_LAMPS, newRoom, outline, readRoom, roomTypes, type LampKind } from "../src/components/pro/room.ts";
import { numbers, ROWS, SKIN } from "../src/components/pro/skin.ts";

test("a surface keeps what was changed on it, and only that", () => {
  const plain: Look = { m: "walnut", f: "oil" }, rough = adjusted(plain, "rough", 0.8); assert.deepEqual(rough.adj, { rough: 0.8 }); assert.ok(!sameLook(plain, rough)); assert.deepEqual(adjusted(rough, "rough", undefined), plain);
  assert.deepEqual(readLook(JSON.parse(JSON.stringify(rough))), rough); const bad = readLook({ ...plain, adj: { rough: 99, scale: "x", nonsense: 1 }, lay: { p: "nothing" } })!; assert.ok((bad.adj?.rough ?? 0) <= 1); assert.ok(!bad.adj || !("nonsense" in bad.adj)); assert.equal(bad.adj?.scale, undefined); assert.equal(bad.lay, undefined);
  assert.equal(readLook({ m: "no such wood", f: "oil" }), undefined); assert.equal(readLook(null), undefined); assert.equal(lookKey({ m: "a", f: "raw" }) === lookKey({ m: "a", f: "raw", lay: formats[0].lay }), false);
});
test("the renderer reads those changes, and an untouched surface is as before", () => {
  const plain = numbers({ m: "walnut", f: "oil" }), all = numbers(readLook({ m: "walnut", f: "oil", adj: { rough: 0.9, turn: 90, see: 0.5, metal: 1 }, lay: formats[0].lay })!); assert.equal(plain.length, ROWS * 4); assert.equal(all.length, ROWS * 4);
  assert.ok(Math.abs(all[3] - 0.9) < 0.001 || all[3] > plain[3]); assert.ok(Math.abs(all[40]) < 1e-6 && Math.abs(Math.abs(all[41]) - 1) < 1e-6); assert.equal(plain[40], 1); assert.equal(plain[41], 0); assert.equal(plain[32], 0); assert.ok(all[32] > 0); assert.ok(all[43] > 0.4); assert.ok([...all, ...plain].every(Number.isFinite));
});
test("every tile format can be saved and read back, and each pattern is used", () => {
  for (const f of formats) assert.deepEqual(readLay(JSON.parse(JSON.stringify(f.lay))), f.lay, f.id); assert.equal(new Set(formats.map((f) => JSON.stringify(f.lay))).size, formats.length); for (const p of patterns) assert.ok(formats.some((f) => f.lay.p === p.id) || p.id === "third", p.id);
});
test("ten kinds of light and two for photographs, none like another", () => {
  assert.equal(moodIds.length, 12); const r = newRoom("living"), key = (id: (typeof moodIds)[number]) => JSON.stringify([moods[id].sky, moods[id].contrast, moods[id].pull, moods[id].expose, moods[id].lights(r)]); assert.equal(new Set(moodIds.map(key)).size, 12); assert.equal(new Set(moodIds.map((m) => JSON.stringify(rigs[m === "natural" ? "day" : m].softs))).size, 12);
  assert.equal(answer(null).contrast, 1); assert.equal(answer(lightAs(r, "cinema")).contrast, moods.cinema.contrast);
});
test("in every room and shape the lights hang inside it, under the ceiling, and survive saving", () => {
  for (const t of roomTypes) for (const m of moodIds) { const r = lightAs(newRoom(t.id), m), back = readRoom(JSON.parse(JSON.stringify(r)))!; assert.ok(r.lamps!.length <= 12, `${t.id} ${m} ${r.lamps!.length}`); for (const l of r.lamps!) { assert.ok(inside(r.pts, [l.p[0], l.p[2]]), `${t.id} ${m} ${l.kind}`); assert.ok(l.p[1] <= r.h && l.p[1] > 0); assert.ok(l.lm > 0); } assert.deepEqual(back.lamps, r.lamps); assert.equal(back.light.mood, m); }
  for (const s of ["rect", "square", "L", "U"] as const) { const r = lightAs({ ...newRoom("living"), pts: outline(s, 6000, 5000), open: [] }, "warm"); assert.ok(r.lamps!.length > 0); assert.ok(r.lamps!.every((l) => inside(r.pts, [l.p[0], l.p[2]])), s); }
});
test("another kind of light replaces its own lights and leaves the person's", () => {
  const r = lightAs(newRoom("bedroom"), "warm"), mine = newLamp(r, "globe"), next = lightAs({ ...r, lamps: [...r.lamps!, mine] }, "natural"); assert.deepEqual(next.lamps, [mine]);
});
test("new lights of every kind, and every place for a line of light", () => {
  const r = newRoom("living"); for (const k of Object.keys(lampKinds) as LampKind[]) { const l = newLamp(r, k); assert.ok(inside(r.pts, [l.p[0], l.p[2]]), k); assert.ok(l.p[1] <= r.h); const [u, v, z] = lampAxes(l), dot = (a: number[], b: number[]) => a.reduce((n, x, i) => n + x * b[i], 0); for (const q of [u, v, z]) assert.ok(Math.abs(dot(q, q) - 1) < 1e-6); assert.ok(Math.abs(dot(u, z)) < 1e-6 && Math.abs(dot(u, v)) < 1e-6); }
  for (const [k, , f] of coves) for (let i = 0; i < r.pts.length; i++) { const c = f(r, i); assert.ok(inside(r.pts, [c.p[0], c.p[2]]), k); assert.ok(c.len! > 0); assert.ok(Number.isFinite(c.turn!)); }
});
test("a damaged list of lights cannot break a room", () => {
  const r = newRoom("living"), q = readRoom({ ...r, lamps: [null, 5, { kind: "laser" }, { kind: "spot", p: [0, 1], a: [0, 0, 0] }, { kind: "spot", id: 7, p: [0, 2500, 0], a: [0, 0, 0], lm: 1e9, k: -4, beam: "wide", c: "red" }] })!; assert.equal(q.lamps!.length, 1); const l = q.lamps![0]; assert.ok(l.lm <= 20000 && l.k >= 1800 && l.beam === 40 && l.c === undefined);
  assert.equal(readRoom({ ...r, lamps: Array(200).fill(newLamp(r, "spot")) })!.lamps!.length, MAX_LAMPS); assert.equal(readRoom(r)!.lamps, undefined); const p = readProject(JSON.parse(JSON.stringify({ ...blank("x", "cm"), room: lightAs(r, "luxury") })))!; assert.equal(p.room!.light.mood, "luxury"); assert.ok(p.room!.lamps!.length > 3);
});
test("the studio lights can be turned and dimmed round a piece", () => {
  assert.equal(rigOf({ back: "", light: "day" }), rigs.day); const r = rigOf({ back: "", light: "day", turn: 90, power: 1 }); assert.equal(r.softs[0].az, rigs.day.softs[0].az + 90); assert.equal(r.expose, rigs.day.expose * 2);
});
test("a strip of light takes the figures from its packet", () => {
  const it = newPiece([], "kwall", "kwall", { w: 1000, under: true, lunder: true, tape: "own", ownw: 20, ownlm: 2000, tone: "own", kelv: 3450 }), lamp = make(it).parts.find((p) => p.lamp?.fit?.tape === "own")?.lamp; if (lamp) { assert.equal(lamp.k, 3450); assert.ok(Math.abs(lamp.fit!.w / (lamp.fit!.mm / 1000) - 20) < 0.5); } else assert.fail(JSON.stringify(Object.keys(it.raw)));
});

test("a last digit that wavers does not give each point of a surface another part of the photograph", () => {
  const F = Math.fround, fr = (v: number) => F(v - Math.floor(v)), hsh = (v: number[]) => { const [x, y, z] = v.map((c) => F(fr(F(F(c * F(0.3183099)) + F(0.1))) * 17)); return fr(F(F(F(x * y) * z) * F(F(x + y) + z))); }; // hsh() as a graphics card counts it
  const rule = /e\.z = floor\(e\.z \* (\d+)\. \+ \.5\) \/ \1\.;/.exec(SKIN); assert.ok(rule, "the number of the piece is rounded first"); const k = +rule[1], steady = (v: number) => Math.floor(v * k + 0.5) / k;
  let raw = 0; for (let i = 0; i < 200; i++) { const a = F(i * 0.4513 + 0.3), b = F(a + a * 1.2e-7), at = (v: number) => hsh([F(v + 0.71), 3.7, 9.1]); raw = Math.max(raw, Math.abs(at(a) - at(b))); if (Math.abs((a * k) % 1 - 0.5) > 0.01) assert.equal(at(steady(a)), at(steady(b)), `piece ${a}`); }
  assert.ok(raw > 0.05, `without rounding the place jumps by ${raw}`);
});
