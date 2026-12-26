import { readProject, type Project } from "./project.ts";

/* A share link carries the design itself, after the #, which browsers never send to a server. Nobody can open a design without its link, and nothing is stored online.
   Pictures of the person's own materials are too large for a link, so those arrive as their average colour. A project file carries them whole. */
const pipe = async (b: Uint8Array, s: CompressionStream | DecompressionStream, max = Infinity) => {
  const reader = new Blob([b as BlobPart]).stream().pipeThrough(s as unknown as ReadableWritablePair<Uint8Array, Uint8Array>).getReader(), parts: Uint8Array[] = []; let n = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; n += value.length; if (n > max) { await reader.cancel(); throw new Error("too large"); } parts.push(value); } // a tiny link must not unpack into gigabytes
  const out = new Uint8Array(n); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out;
};
/** Shorter numbers, and no workshop notes: those are for the maker, and a link goes to a customer. */
const tidy = (k: string, v: unknown) => (k === "note" ? undefined : typeof v === "number" ? Math.round(v * 100) / 100 : v);
export async function pack(p: Project): Promise<string> {
  const { v, name, unit, items, room, spaces, here } = p, mats = p.mats.map(({ img, mm, ...m }) => (void img, void mm, m)), z = await pipe(new TextEncoder().encode(JSON.stringify({ v, name, unit, items, room, spaces, here, ...(mats.length ? { mats } : {}) }, tidy)), new CompressionStream("deflate-raw"));
  let s = ""; for (const b of z) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export async function unpack(code: string): Promise<Project | null> {
  try { const raw = Uint8Array.from(atob(code.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)); return readProject(JSON.parse(new TextDecoder().decode(await pipe(raw, new DecompressionStream("deflate-raw"), 4e6)))); } catch { return null; }
}
