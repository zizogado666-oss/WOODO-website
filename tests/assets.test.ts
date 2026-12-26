import assert from "node:assert/strict";
import { test } from "node:test";
import { merge, noCatalogue, readCatalogue } from "../src/components/pro/catalogue.ts";
import { templates } from "../src/components/pro/furniture.ts";
import { inspect } from "../src/components/pro/inspect.ts";
import { newPiece, worldBox } from "../src/components/pro/project.ts";

test("every product in the library meets the standard: sound surfaces, rounded edges, nothing floating, real hardware", () => {
  const bad = templates.filter((t) => !t.old && t.gen !== "model").flatMap((t) => { const r = inspect(t.id); assert.ok(r.parts > 0, `${t.id} is empty`); return r.flaws.map((f) => `${t.id}: ${f.text.en}`); });
  assert.deepEqual(bad, []);
});

test("a product added by hand starts above the floor and under the ceiling", () => {
  const bad = templates.filter((t) => t.gen !== "model" && t.id !== "stairs" && t.sub !== "stairs").filter((t) => { const b = worldBox(newPiece([], t.id, t.id)); return b.min[1] < -3 || b.max[1] > 2800; }).map((t) => t.id);
  assert.deepEqual(bad, []);
});

test("approving and rejecting survive storage, unknown products are dropped, and a rejection wins", () => {
  const c = readCatalogue({ ok: ["nil", "bed", "no-such-thing", 7], off: ["sofa3"] }); assert.deepEqual([c.ok, c.off], [["nil", "bed"], ["sofa3"]]);
  assert.deepEqual(readCatalogue({}), noCatalogue); const m = merge(c, { ...noCatalogue, off: ["bed"], ok: ["sofa3"] }); assert.deepEqual([m.ok, m.off], [["nil"], ["sofa3", "bed"]]);
});
