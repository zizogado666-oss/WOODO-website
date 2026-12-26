import { Box3, DoubleSide, LoadingManager, Matrix4, Vector3, type BufferGeometry, type Material, type Mesh } from "three";
import type { V3 } from "./kit.ts";
import { mendMesh, tooBig } from "./mend.ts";
import type { Mend } from "./project.ts";

/* 3D files the person brings in. A GLB is read here, turned into millimetres standing on the floor, and kept in this browser's own
   database, because it is far too big for a project file. shortcut: the file stays on this device, move it to cloud storage with accounts */
const DB = "woodo-pro-models", BIG = 40e6;
export type Brought = { geo: BufferGeometry; mat: Material }[];
type Stored = { name: string; buf: ArrayBuffer };
const ask = <T,>(q: IDBRequest<T>) => new Promise<T>((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
const store = async (mode: IDBTransactionMode) => { const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => q.result.createObjectStore("files"); return (await ask(q)).transaction("files", mode).objectStore("files"); };

/** Reads a GLB. Nothing it points to on the internet is fetched. */
async function parse(buf: ArrayBuffer): Promise<{ all: Brought; size: V3; tris: number; shrunk: boolean }> {
  const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js"), only = new LoadingManager(); only.setURLModifier((u) => (/^(blob:|data:)/.test(u) ? u : "data:,"));
  const { scene } = await new GLTFLoader(only).parseAsync(buf.slice(0), ""); scene.updateMatrixWorld(true); const all: Brought = [], box = new Box3(); let tris = 0;
  scene.traverse((o) => { const m = o as Mesh; if (!m.isMesh) return; const mat = Array.isArray(m.material) ? m.material[0] : m.material, geo = m.geometry.clone().applyMatrix4(m.matrixWorld); if (m.matrixWorld.determinant() < 0) mat.side = DoubleSide; geo.computeBoundingBox(); box.union(geo.boundingBox!); tris += (geo.index ? geo.index.count : geo.getAttribute("position").count) / 3; all.push({ geo, mat }); });
  if (!all.length || box.isEmpty()) throw new Error("empty");
  const dim = box.getSize(new Vector3()), shrunk = Math.max(dim.x, dim.y, dim.z) > 50, k = shrunk ? 1 : 1000, mid = box.getCenter(new Vector3()); // GLB is in metres. A thing over 50 m was drawn in millimetres
  const to = new Matrix4().makeScale(k, k, k).multiply(new Matrix4().makeTranslation(-mid.x, -box.min.y, -mid.z)); for (const x of all) x.geo.applyMatrix4(to);
  return { all, size: [dim.x * k, dim.y * k, dim.z * k].map((v) => Math.max(1, Math.round(v))) as V3, tris: Math.round(tris), shrunk };
}
export type Taken = { file: number; name: string; size: V3; tris: number; shrunk: boolean };
export type Refused = "type" | "big" | "broken" | "size" | "store";
/** Checks a file and keeps it. The number it returns is what a piece in a project points to. */
export async function takeModel(f: File): Promise<Taken | Refused> {
  if (f.size > BIG) return "big"; const buf = await f.arrayBuffer(); if (buf.byteLength < 20 || new DataView(buf).getUint32(0, true) !== 0x46546c67) return "type"; // "glTF"
  let got; try { got = await parse(buf); } catch { return "broken"; } if (got.size.some((v) => v > 20000) || Math.max(...got.size) < 5) return "size";
  const file = 1 + Math.floor(Math.random() * 2 ** 31), name = f.name.replace(/\.glb$/i, "").slice(0, 80);
  try { await ask((await store("readwrite")).put({ name, buf } satisfies Stored, file)); } catch { return "store"; }
  ready.set(file, got.all); return { file, name, size: got.size, tris: got.tris, shrunk: got.shrunk };
}
const ready = new Map<number, Brought | null>(), asked = new Map<number, Promise<void>>();
/** What is known about a model now: its meshes, null when this device does not have it, undefined while nobody asked. */
export const modelNow = (file: number) => ready.get(file);
export const fetchModel = (file: number): Promise<void> => asked.get(file) ?? asked.set(file, (async () => { try { const s: Stored | undefined = await ask((await store("readonly")).get(file)); ready.set(file, s ? (await parse(s.buf)).all : null); } catch { ready.set(file, null); } })()).get(file)!;
const fixed = new Map<string, Brought>();
/** The meshes of a model with their repairs. Worked out once for each set of repairs; the file itself stays as it came. */
export function mended(file: number, m: Mend, from: Brought): Brought { const k = `${file} ${JSON.stringify(m)}`, old = fixed.get(k); if (old) return old; const out = from.map((x) => (tooBig(x.geo) ? x : { ...x, geo: mendMesh(x.geo, m) })); if (fixed.size > 12) fixed.delete(fixed.keys().next().value!); fixed.set(k, out); return out; }
