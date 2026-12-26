import assert from "node:assert/strict";
import test from "node:test";
import { cutList } from "../src/components/pro/workshop.ts";
import { make, newPiece } from "../src/components/pro/project.ts";
import { hingesFor, templates } from "../src/components/pro/furniture.ts";
import { form } from "../src/components/pro/shapes.ts";
import type { Part } from "../src/components/pro/kit.ts";

const parts = (id: string, raw = {}) => { const it = newPiece([], id, id); return make({ ...it, raw: { ...it.raw, ...raw } }).parts; };

test("every part of every design has a sound shape: real numbers, unit normals, no larger than its box", () => {
  const seen = new Set<string>(), bad: string[] = [];
  for (const t of templates) for (const p of parts(t.id)) {
    const key = [p.shape, p.pose, p.k, ...p.size.map(Math.round)].join(); if (seen.has(key) || p.mesh || ["leaf", "drape", "figure", "bend", "louvre"].includes(p.shape)) continue; seen.add(key);
    const g = form(p, 3), pos = g.getAttribute("position"), nor = g.getAttribute("normal"); assert.ok(pos.count > 2 && pos.count % 3 === 0 && nor.count === pos.count, `${t.id} ${p.key}`);
    g.computeBoundingBox(); const b = g.boundingBox!; for (let k = 0; k < 3; k++) if (t.gen !== "thing" && !(Math.max(b.max.getComponent(k), -b.min.getComponent(k)) <= p.size[k] / 2 + 3.2)) bad.push(`${t.id} ${p.key} ${p.shape} ${p.pose ?? ""} axis ${k}: ${b.max.getComponent(k)} against ${p.size[k] / 2}`);
    for (let i = 0; i < nor.count; i += 7) { const l = Math.hypot(nor.getX(i), nor.getY(i), nor.getZ(i)); if (!(l > 0.9 && l < 1.1)) { bad.push(`${t.id} ${p.key} ${p.shape} ${p.pose ?? ""}: normal ${l}`); break; } }
  }
  assert.deepEqual(bad, []); assert.ok(seen.size > 200);
});

test("doors carry their hinges, drawers their runners, and none of them reaches the cut list", () => {
  const robe = parts("robefull"), doors = robe.filter((p) => p.role === "front" && p.swing), of = (l: Part[], pose: string) => l.filter((p) => p.pose === pose);
  assert.ok(doors.length > 1); assert.equal(of(robe, "cups").length, doors.length); assert.equal(of(robe, "arms").length, doors.length);
  for (const d of doors) { const c = robe.find((p) => p.key === `${d.key}-cups`)!, a = robe.find((p) => p.key === `${d.key}-arms`)!; assert.equal(Math.abs(c.k!), hingesFor(d.size[1])); assert.deepEqual(c.swing, d.swing); assert.equal(a.swing, undefined); assert.ok(Math.abs(c.pos[0] - d.swing!.x) < 23 && Math.abs(a.pos[0] - d.swing!.x) < 30); }
  for (const [level, poses] of [["standard", ["rail-out", "rail-mid", "rail-in"]], ["premium", ["under", "locks"]]] as const) { const l = parts("kdrawers", { fittings: level }), n = l.filter((p) => p.key.endsWith("-face")).length; for (const q of poses) assert.equal(of(l, q).length, n, `${level} ${q}`); }
  const it = newPiece([], "robefull", "robefull"); assert.equal(cutList([it]).filter((r) => /Hinge|Shelf pin|Rail socket|runner/i.test(r.name.en)).length, 0);
});
