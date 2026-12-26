import assert from "node:assert/strict";
import { test } from "node:test";
import { design, inStyle } from "../src/components/pro/auto.ts";
import { retile } from "../src/components/pro/bath.ts";
import { norms, normOf, sheds } from "../src/components/pro/bathcheck.ts";
import { bathLight, dim, layerIds, level, sceneIds, scenes } from "../src/components/pro/bathlight.ts";
import { bathOf, bathPresets } from "../src/components/pro/bathlook.ts";
import { check, type Finding } from "../src/components/pro/fit.ts";
import { template, type Raw } from "../src/components/pro/furniture.ts";
import { material } from "../src/components/pro/materials.ts";
import { make, newPiece, type Item, type Piece } from "../src/components/pro/project.ts";
import { inside, lookAt, readRoom, type Room } from "../src/components/pro/room.ts";
import { roomKinds, roomOf } from "../src/components/pro/rooms.ts";
import { shots } from "../src/components/pro/views.ts";

const kinds = roomKinds.filter((k) => k.group === "bath"), en = (l: { en: string }) => l.en, gen = (i: Item) => (i.kind === "piece" ? template(i.tpl)!.gen : ""), has = (items: Item[], ...g: string[]) => items.some((i) => g.includes(gen(i)));
const made = new Map<string, { room: Room; items: Item[] }>(), of = (kind: string, style = kinds.find((k) => k.id === kind)!.styles[0]) => { const key = kind + style; if (!made.has(key)) made.set(key, design(roomOf(kind, { style }), style, [], en, 0)); return made.get(key)!; };
/** A bare, tiled room of 3 × 3 m with a window, and pieces put exactly where a test wants them: from the left, from the back, turned. */
const room = (more: Partial<Room> = {}): Room => ({ ...roomOf("squarebath", { style: "minimal", w: 3000, d: 3000 }), walls: { m: "porcelain", f: "raw" }, floor: { m: "porcelain", f: "raw" }, patches: [], zones: [], ...more });
const at = (tpl: string, x: number, z: number, rot = 0, raw: Raw = {}, y?: number): Piece => { const it = newPiece([], tpl, tpl, raw); return { ...it, id: `${tpl}${x}${z}`, pos: [x - 1500, y ?? it.pos[1], z - 1500], rot: [0, rot, 0] }; };
const keys = (items: Item[], r: Room, start: string): Finding[] => check(items, r).filter((f) => f.key.startsWith(start));
/** Every way out of a finding makes it go away, and brings nothing worse. */
const cured = (items: Item[], r: Room, start: string) => { const f = keys(items, r, start)[0]; assert.ok(f, `${start} is found`); assert.ok(f.guide, `${start} is marked as guidance`); assert.ok(f.fixes.length > 0, `${start} has a way out`); for (const x of f.fixes) { const next = x.run(items); assert.ok(next, x.label.en); const q = x.room ? x.room(next) : r, left = keys(next, q, f.key)[0]; assert.ok(!left || left.level === "idea" && f.level !== "idea", `${start} after “${x.label.en}”: ${left?.text.en}`); assert.equal(check(next, q).filter((y) => y.level === "stop").length, check(items, r).filter((y) => y.level === "stop").length); } };

test("all seventeen kinds of bathroom are laid out with what their name promises and without a mistake", () => {
  assert.equal(kinds.length, 17);
  for (const k of kinds) {
    const { room: r, items } = of(k.id), bad = check(items, r).filter((f) => f.level !== "idea"); assert.deepEqual(bad.map((f) => f.text.en), [], k.id);
    assert.ok(has(items, "wc"), `${k.id}: toilet`); assert.ok(has(items, "vanity", "basin"), `${k.id}: basin`); assert.ok(has(items, "glowmirror", "frame") || items.some((i) => /mirror|^m|magstand/.test((i as Piece).tpl)), `${k.id}: mirror`);
    if (k.id !== "guestbath") assert.ok(has(items, "shower", "tub"), `${k.id}: shower or bathtub`);
    if (k.id === "tubbath") assert.ok(has(items, "tub")); if (k.id === "showerbath") assert.ok(has(items, "shower"));
    if (k.id === "doublebath") { const bowls = items.filter((i) => gen(i) === "vanity").reduce((n, i) => n + make(i).parts.filter((p) => /^bowl\d$/.test(p.key)).length, 0); assert.equal(bowls, 2, "two basins"); }
    if (k.id === "accessbath") assert.ok(items.filter((i) => /^agrab/.test((i as Piece).tpl)).length >= 2, "grab rails");
    if (has(items, "shower")) { assert.ok((r.patches ?? []).some((q) => q.use === "wet"), `${k.id}: tiles in the shower`); assert.ok((r.zones ?? []).some((z) => z.use === "pan"), `${k.id}: floor of the shower`); }
  }
});

test("a bathroom keeps its fixtures when its size is changed", () => {
  for (const [id, w, d] of [["bathroom", 2400, 2100], ["bathroom", 4200, 3400], ["masterbath", 4000, 3000], ["longbath", 5600, 2100], ["narrowbath", 3600, 1450]] as const) { const x = design(roomOf(id, { style: "minimal", w, d }), "minimal", [], en, 1); assert.deepEqual(check(x.items, x.room).filter((f) => f.level !== "idea").map((f) => f.text.en), [], `${id} ${w}×${d}`); assert.ok(has(x.items, "wc") && has(x.items, "vanity", "basin") && has(x.items, "shower", "tub"), `${id} ${w}×${d}`); }
});

test("the thirteen presets differ, use real materials, keep water out, and leave every piece where it is", () => {
  assert.equal(bathPresets.length, 13); assert.equal(new Set(bathPresets.map(([id]) => JSON.stringify([bathOf(id).walls, bathOf(id).wet, bathOf(id).floor, bathOf(id).wood, bathOf(id).metal]))).size, 13);
  const { room: r, items } = of("masterbath");
  for (const [id] of bathPresets) {
    const b = bathOf(id), x = inStyle(items, r, id); for (const l of [b.walls, b.wet, b.floor, b.pan, b.niche, b.top, b.wood]) assert.ok(material(l.m).id === l.m, `${id}: ${l.m}`); assert.ok(sheds(b.wet.m) && sheds(b.pan.m), id);
    for (const l of [b.walls, b.wet, b.floor, b.pan, b.niche, b.top]) if (l.lay) assert.ok(l.lay.w >= 20 && l.lay.w <= 3300 && l.lay.j >= 0 && l.lay.j <= 12, `${id} ${l.m}: a real tile size`);
    assert.deepEqual(x.items.map((i) => [i.id, i.pos, i.rot]), items.map((i) => [i.id, i.pos, i.rot])); assert.deepEqual(x.room.patches!.map((q) => q.look), x.room.patches!.map((q) => (q.use === "niche" ? b.niche : b.wet))); assert.deepEqual(x.room.floor, b.floor); assert.equal(x.room.style, id);
  }
});

test("a toilet too near a wall is found and moved, but never into something else", () => {
  const r = room(), tight = [at("wcback", 280, 330)]; cured(tight, r, "side:"); assert.equal(keys(tight, r, "side:")[0].level, "warn");
  assert.equal(keys([at("wcback", 1500, 330)], r, "side:").length, 0);
  const walled = [at("wcback", 330, 330), at("vplinth", 1290, 270)]; for (const f of keys(walled, r, "side:wc")) for (const x of f.fixes) { const n = x.run(walled); if (n) assert.equal(check(n, r).filter((q) => q.level === "stop").length, check(walled, r).filter((q) => q.level === "stop").length); }
});

test("too little floor in front, a way in that is blocked, and a shower that is too small are all said", () => {
  const r = room(); assert.ok(keys([at("wcback", 1500, 330), at("vplinth", 1500, 1300)], r, "space:").length > 0);
  assert.equal(keys([at("wcback", 1500, 330)], r, "space:").length, 0);
  const shower = at("shcorner", 460, 460); assert.ok(keys([shower, at("vplinth", 700, 1200)], r, "entry:").length + check([shower, at("vplinth", 700, 1200)], r).filter((f) => f.level !== "idea").length > 0);
  assert.ok(keys([{ ...shower, raw: { ...shower.raw, w: 750, d: 750 } }], r, "small:").length > 0);
});

test("a painted wall in the shower is found and tiled exactly where the water runs", () => {
  const r = room({ walls: { m: "plaster", f: "raw" }, style: "minimal" }), items = [at("shcorner", 460, 460)]; cured(items, r, "dry:");
  const q = retile(r, items), wet = q.patches!.filter((p) => p.use === "wet"); assert.ok(wet.length >= 2); assert.ok(sheds(lookAt(q, 0, 400, 1500).m)); assert.equal(lookAt(q, 0, 2600, 1500).m, "plaster", "the rest of the wall stays painted"); assert.ok(wet.every((p) => p.w < 1200));
  assert.equal(retile(q, items).patches!.length, q.patches!.length, "tiling twice changes nothing");
});

test("sockets and lights near water are found, and the light is asked for with protection", () => {
  const r = room(), tub = at("tubfree", 1500, 1500); assert.ok(keys([tub, at("e-socket", 1500, 1000, 0, {}, 400)], r, "shock:").length > 0); assert.equal(keys([tub, at("e-socket", 100, 20, 0, {}, 400)], r, "shock:").length, 0);
  cured([at("shcorner", 460, 460), at("bathlamp", 1150, 40, 0, { ip: "0" }, 1500)], r, "ip:");
  cured([tub], room({ lamps: [{ id: "a", kind: "globe", p: [0, 1900, 0], a: [0, 0, 0], lm: 600, k: 3000, beam: 120, wid: 200 }] }), "iplamp:");
});

test("a room for a wheelchair is checked for its turning circle, its step and its rails, and only then", () => {
  const items = [at("wchungs", 1500, 330), at("shcorner", 460, 2540, 180, { tray: "low" })], r = room(); assert.equal(["turn", "grab:", "step:"].flatMap((k) => keys(items, r, k)).length, 0);
  const c = { ...r, guide: { chair: 1 } }; assert.ok(keys(items, c, "grab:").length > 0); assert.ok(keys([...items, at("vplinth", 1500, 1500)], { ...c, guide: { chair: 1, turn: 2200 } }, "turn").length > 0);
  const step = keys(items, c, "step:")[0]; if (step) cured(items, c, "step:");
});

test("every figure can be changed for one room, and says where it comes from", () => {
  const items = [at("wcback", 420, 330)], r = room(); assert.ok(norms.every((n) => n.from && n.min < n.def && n.def < n.max)); assert.equal(keys(items, r, "side:")[0].level, "idea"); assert.equal(keys(items, { ...r, guide: { side: 500, sideGood: 550 } }, "side:")[0].level, "warn"); assert.equal(keys(items, { ...r, guide: { side: 300, sideGood: 350 } }, "side:").length, 0); assert.equal(normOf(r, "side"), 380);
});

test("wood on a wet floor and a room without air are mentioned once", () => {
  const items = [at("wcback", 1500, 330)]; cured(items, room({ floor: { m: "oak-euro", f: "oil" } }), "wetfloor"); assert.equal(keys(items, room({ open: room().open.filter((o) => o.kind === "door") }), "air").length, 1); assert.equal(keys(items, room(), "air").length, 0);
});

test("lights hang inside the room over their fixtures, and scenes dim them", () => {
  for (const k of kinds) { const { room: r, items } = of(k.id), l = r.lamps!; assert.ok(l.length > 2 && l.length <= 40, k.id); for (const x of l) { assert.ok(inside(r.pts, [x.p[0], x.p[2]]), `${k.id} ${x.part}`); assert.ok(x.p[1] > 0 && x.p[1] <= r.h + 1); assert.ok((x.ip ?? 0) >= 44); if (x.part === "shower") assert.equal(x.ip, 65); } if (has(items, "shower") && items.some((i) => gen(i) === "shower" && String(make(i).p?.kind) !== "screen")) assert.ok(l.some((x) => x.part === "shower"), k.id); assert.ok(l.some((x) => x.part === "basin"), k.id); }
  const { room: r, items } = of("spabath"), night = bathLight(r, items, "night"); assert.equal(level(night, "room")!.share, 0); assert.ok(level(night, "under")!.share > 0.2); assert.ok(level(bathLight(r, items, "mirror"), "basin")!.share > 1.5);
  for (const s of sceneIds) for (const id of layerIds) { const v = level(bathLight(r, items, s), id); if (v) assert.ok(Math.abs(v.share - scenes[s].of[id]) < 0.02, `${s} ${id}`); }
  assert.ok(Math.abs(level(dim(r, "room", 0.5, 4200), "room")!.share - 0.5) < 0.01); assert.equal(level(dim(r, "room", 0.5, 4200), "room")!.k, 4200);
  // A light somebody moved stays where they put it, whatever scene comes next
  const own = r.lamps!.find((x) => x.part === "room")!, moved = { ...r, lamps: r.lamps!.map((x) => { if (x !== own) return x; const { auto: _, ...q } = x; void _; return { ...q, p: [q.p[0] + 40, q.p[1], q.p[2]] as typeof q.p }; }) }, next = bathLight(moved, items, "spa").lamps!.filter((x) => x.part === "room"); assert.equal(next.length, 1); assert.equal(next[0].p[0], own.p[0] + 40); assert.ok(next[0].off);
});

test("there is a view of every fixture, taken from inside the room", () => {
  for (const k of kinds) { const { room: r, items } = of(k.id), v = shots(items, r), ids = v.map((x) => x.id); assert.equal(new Set(ids).size, ids.length, k.id); for (const [g, id] of [["vanity", "vanity"], ["tub", "tub"], ["wc", "wc"]] as const) if (has(items, g)) assert.ok(ids.includes(id), `${k.id} ${id}`); assert.ok(ids.includes("lights")); for (const x of v) { assert.ok(inside(r.pts, [x.at[0], x.at[2]]), `${k.id} ${x.id}`); assert.ok(x.at[1] > 200 && x.at[1] < r.h); assert.ok(x.fov >= 20 && x.fov <= 76, `${k.id} ${x.id} ${x.fov}`); } }
});

test("tiles, niches, figures and lights of a bathroom survive saving", () => {
  const { room: r } = of("masterbath"), q = { ...r, guide: { side: 420, chair: 1 } }, back = readRoom(JSON.parse(JSON.stringify(q)))!; for (const k of ["patches", "zones", "guide", "lamps", "light", "open", "kind"] as const) assert.deepEqual(back[k], JSON.parse(JSON.stringify(q[k])), k);
});
