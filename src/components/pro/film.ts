import type { V3 } from "./furniture.ts";
import type { Shot } from "./views.ts";

export type Frame = { at: V3; to: V3; fov: number };
/** Once round something, seen from where the camera stands now. */
export const turntable = (from: Frame, n: number): Frame[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, x = from.at[0] - from.to[0], z = from.at[2] - from.to[2]; return { ...from, at: [from.to[0] + x * Math.cos(a) - z * Math.sin(a), from.at[1], from.to[2] + x * Math.sin(a) + z * Math.cos(a)] }; });
/** From view to view: a slow push at each one, and a clean change between them, as in a film of a house. */
export const tour = (shots: Pick<Shot, "at" | "to" | "fov">[], n: number): Frame[] => { const each = Math.max(1, Math.floor(n / Math.max(1, shots.length))); return shots.flatMap((s) => Array.from({ length: each }, (_, i) => { const k = ((i / Math.max(1, each - 1)) - 0.5) * 0.16; return { fov: s.fov, to: s.to, at: s.at.map((v, j) => v + (s.to[j] - v) * (j === 1 ? k * 0.3 : k)) as V3 }; })); };

export const filmType = (): string | null => (typeof MediaRecorder === "undefined" ? null : ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t)) ?? null);
/** Draws every frame first, however long that takes, then records them at an even pace, so the film never stutters.
    shortcut: frames wait in memory as JPEG, about 0.2 MB each, so films stay under 20 seconds; encode as they are drawn when longer ones are wanted */
export async function film(frames: Frame[], draw: (f: Frame) => string, W: number, H: number, fps: number, tell: (done: number) => void, stop: AbortSignal): Promise<Blob | null> {
  const type = filmType(); if (!type) throw new Error("no recorder"); const pics: ImageBitmap[] = [];
  try {
    for (const [i, f] of frames.entries()) { if (stop.aborted) return null; pics.push(await createImageBitmap(await (await fetch(draw(f))).blob())); tell((i + 1) / frames.length); await new Promise((r) => setTimeout(r)); }
    const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!; g.drawImage(pics[0], 0, 0, W, H);
    const rec = new MediaRecorder(c.captureStream(fps), { mimeType: type, videoBitsPerSecond: 12_000_000 }), bits: Blob[] = [], end = new Promise<Blob>((ok, no) => { rec.ondataavailable = (e) => { if (e.data.size) bits.push(e.data); }; rec.onstop = () => ok(new Blob(bits, { type: type.split(";")[0] })); rec.onerror = () => no(new Error("recording failed")); }); rec.start();
    const t0 = performance.now(); for (let last = -1; ; ) { const i = Math.floor(((performance.now() - t0) / 1000) * fps); if (i >= pics.length || stop.aborted) break; if (i !== last) g.drawImage(pics[(last = i)], 0, 0, W, H); await new Promise((r) => setTimeout(r, 4)); }
    await new Promise((r) => setTimeout(r, 1000 / fps)); rec.stop(); const out = await end; return stop.aborted ? null : out;
  } finally { for (const p of pics) p.close(); }
}
