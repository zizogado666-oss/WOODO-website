import assert from "node:assert/strict";
import { test } from "node:test";
import { angles, fovOf, mmOf, moved, opening, plainCam, standing, subject } from "../src/components/pro/camera.ts";
import { make, newPiece, worldBox, type Item } from "../src/components/pro/project.ts";
import { graded } from "../src/components/pro/tone.ts";

const piece = (tpl: string, at: [number, number, number] = [0, 0, 0], round = 0): Item => ({ ...newPiece([], tpl, tpl), pos: at, rot: [0, round, 0] }) as Item;
/** Where a point lands in the picture: 0, 0 is the middle, 1 the edge. */
const lands = (v: { at: number[]; to: number[]; fov: number }, p: number[], shape: number) => {
  const sub = (a: number[], b: number[]) => a.map((x, i) => x - b[i]), dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0), unit = (a: number[]) => a.map((x) => x / Math.hypot(...a)), cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const f = unit(sub(v.to, v.at)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), d = sub(p, v.at), z = dot(d, f), k = Math.tan((v.fov * Math.PI) / 360) * z; return { x: dot(d, r) / (k * shape), y: dot(d, u) / k, z };
};
const corners = (it: Item) => { const b = worldBox(it); return [0, 1, 2, 3, 4, 5, 6, 7].map((n) => [n & 1 ? b.max[0] : b.min[0], n & 2 ? b.max[1] : b.min[1], n & 4 ? b.max[2] : b.min[2]]); };

test("nine places to photograph a piece from, each with all of it, or the right part of it, in the picture", () => {
  for (const [tpl, at, round] of [["wardrobe", [0, 0, 0], 0], ["drawersbase", [1500, 0, -700], 90], ["nightstand", [-400, 0, 900], 180], ["coffee", [0, 0, 0], 0]] as [string, [number, number, number], number][]) {
    const it = piece(tpl, at, round), all = angles([it], [], null, 1.6); assert.equal(all.length, 9, tpl);
    for (const a of all) {
      assert.ok(a.at[1] >= 30, `${tpl} ${a.id}: above the floor`); assert.ok(a.at.concat(a.to, a.fov).every(Number.isFinite));
      if (["full", "product", "front", "side", "wide"].includes(a.id)) for (const p of corners(it)) { const s = lands(a, p, 1.6); assert.ok(s.z > 0 && Math.abs(s.x) < 1 && Math.abs(s.y) < 1, `${tpl} ${a.id}: ${s.x.toFixed(2)}, ${s.y.toFixed(2)}`); }
    }
    const turn = all.find((a) => a.id === "front")!, r = standing(turn.at, turn.to).round; assert.ok(Math.abs(((r - round + 540) % 360) - 180) < 0.01, `${tpl}: the front is seen from the front (${r})`);
  }
});
test("the close-up of the hardware looks at a handle", () => {
  const it = piece("wardrobe"), a = angles([it], [], null).find((x) => x.id === "hardware")!, m = make(it), mid = [0, 1, 2].map((i) => (m.box.min[i] + m.box.max[i]) / 2), w = worldBox(it), real = [0, 1, 2].map((i) => (w.min[i] + w.max[i]) / 2);
  assert.ok(m.parts.some((p) => /-h$/.test(p.key) && p.pos.every((v, i) => Math.abs(v - mid[i] + real[i] - a.to[i]) < 0.01)));
});
test("the pictures are about what is chosen, or else about the largest thing made", () => {
  const all = [piece("nightstand"), piece("wardrobe", [2000, 0, 0]), piece("person", [4000, 0, 0])]; assert.equal(subject(all, [])[0], all[1]); assert.equal(subject(all, [all[0].id])[0], all[0]); assert.deepEqual(angles([], [], null), []);
});
test("moving the camera by its numbers", () => {
  const at: [number, number, number] = [1000, 1500, 2000], to: [number, number, number] = [0, 800, 0], back = moved(at, to, {}); back.forEach((v, i) => assert.ok(Math.abs(v - at[i]) < 1e-6));
  const s = standing(moved(at, to, { round: 90 }), to); assert.ok(Math.abs(s.round - 90) < 1e-6 && Math.abs(s.up - 1500) < 1e-6 && Math.abs(s.far - standing(at, to).far) < 1e-6);
  assert.ok(Math.abs(standing(moved(at, to, { up: 9000 }), to).far - standing(at, to).far) < 1e-6, "too high for the distance: as high as it goes"); assert.equal(mmOf(fovOf(50)), 50);
  assert.equal(opening(plainCam, 30), 0); assert.ok(Math.abs(opening({ ...plainCam, f: 2 }, fovOf(50)) - 12.5) < 1e-9);
});
test("developing: one stop doubles the light, warmth keeps the brightness, drawings are left alone", () => {
  const y = (c: readonly number[]) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722; assert.deepEqual(graded([1, 1, 1, 1], [0, 0, 0]).map((v) => +v.toFixed(6)), [1, 1, 1, 1]); assert.ok(Math.abs(y(graded([1, 1, 1, 1], [1, 0, 0])) - 2) < 1e-9);
  const w = graded([1, 1, 1, 1], [0, 1, 0]); assert.ok(w[0] > 1 && w[2] < 1 && Math.abs(y(w) - 1) < 1e-9); assert.deepEqual(graded([1, 1, 1, -1], [2, 1, 1]), [1, 1, 1, -1]);
});
