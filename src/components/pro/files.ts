import type { L } from "@/lib/i18n";
import { material } from "./materials.ts";
import { make, type Item } from "./project.ts";
import { edgeName, frameOf, madeOf, outlineOf, works, type Plank, type Shop, type Work } from "./making.ts";
import type { Cut, Sheet } from "./nest.ts";
import type { Row, Stock } from "./workshop.ts";

/* Files the workshop opens in other programs: DXF drawings, Excel workbooks and SVG cutting maps. Written here byte by byte, so no program or service is needed. */

/* ---------- Boards with their numbers ---------- */
export type Board = { no: string; key: string; row: Row; it: Item; part: Plank; works: Work[] };
/** Every board once, with the number that is on its label and everything machined into it. */
export const boards = (rows: Row[], items: Item[], shop: Shop): Board[] => rows.flatMap((row) => row.keys.map((key, i) => { const at = key.indexOf("/"), it = items.find((x) => x.id === key.slice(0, at))!, k = key.slice(at + 1); return { no: row.qty > 1 ? `${row.code}-${i + 1}` : row.code, key, row, it, part: make(it).parts.find((p) => p.key === k)!, works: madeOf(it, shop).works.filter((w) => w.key === k) }; }));
/** "8 × dowel hole, 8 mm wide, 12 deep, front face" */
export const workLines = (b: Board, t: (l: L) => string): { what: string; at: string; n: number; list: Work[] }[] => { const by = new Map<string, Work[]>(); for (const w of b.works) { const k = `${w.on}|${w.op}|${w.d}|${w.deep}`; by.set(k, [...(by.get(k) ?? []), w]); } return [...by.values()].map((list) => { const w = list[0]; return { n: list.length, list, what: `${t(works[w.op])}${w.op === "runner" ? "" : w.op === "groove" ? ` ${Math.min(...w.run!)} × ${w.deep}` : ` ${w.d}${w.deep ? ` × ${w.deep}` : ` ${t({ en: "through", ar: "نافذ" })}`}`}`, at: t(edgeName[w.on]) }; }); };

const tidy = (v: number) => `${+v.toFixed(1)}`;
/** Evenly spaced positions are written as a run: "120 to 1816, every 32". */
const along = (v: number[], t: (l: L) => string) => { const s = [...new Set(v.map((x) => +x.toFixed(1)))].sort((a, b) => a - b), step = s[1] - s[0]; return s.length > 3 && s.every((x, i) => !i || Math.abs(x - s[i - 1] - step) < 0.11) ? t({ en: `${tidy(s[0])} to ${tidy(s[s.length - 1])}, every ${tidy(step)}`, ar: `من ${tidy(s[0])} إلى ${tidy(s[s.length - 1])} كل ${tidy(step)}` }) : s.map(tidy).join(", "); };
/** Where the holes of one line are, in mm: from short edge 1 along the board, then from long edge 1 across it. Holes in an edge need only the first. */
export function places(list: Work[], t: (l: L) => string): string {
  if (!(list[0].on === "front" || list[0].on === "back")) return along(list.map((w) => w.x), t);
  const by = new Map<string, number[]>(); for (const w of list) { const k = tidy(w.y); by.set(k, [...(by.get(k) ?? []), w.x]); } const same = new Map<string, string[]>(); for (const [y, xs] of by) { const k = along(xs, t); same.set(k, [...(same.get(k) ?? []), y]); }
  return [...same].map(([xs, ys]) => `${xs} × ${along(ys.map(Number), t)}`).join("; ");
}

/* ---------- DXF, the R12 form that every CAD and CAM program reads. Millimetres. ---------- */
const g = (...v: (string | number)[]) => { let s = ""; for (let i = 0; i < v.length; i += 2) s += `${v[i]}\n${typeof v[i + 1] === "number" ? +(v[i + 1] as number).toFixed(3) : v[i + 1]}\n`; return s; };
const plain = (s: string) => s.replace(/[^\x20-\x7e]/g, "?"), layerOf = (s: string) => plain(s).toUpperCase().replace(/[^A-Z0-9_-]/g, "_").slice(0, 31);
class Dxf {
  private body = ""; private layers = new Map<string, number>(); private far = [0, 0];
  private on(name: string, colour: number) { const l = layerOf(name); if (!this.layers.has(l)) this.layers.set(l, colour); return l; }
  private see(x: number, y: number) { this.far = [Math.max(this.far[0], x), Math.max(this.far[1], y)]; }
  shape(name: string, colour: number, pts: [number, number][]) { const l = this.on(name, colour); this.body += g(0, "POLYLINE", 8, l, 66, 1, 10, 0, 20, 0, 30, 0, 70, 1); for (const [x, y] of pts) { this.body += g(0, "VERTEX", 8, l, 10, x, 20, y, 30, 0); this.see(x, y); } this.body += g(0, "SEQEND", 8, l); }
  box(name: string, colour: number, x: number, y: number, l: number, w: number) { this.shape(name, colour, [[x, y], [x + l, y], [x + l, y + w], [x, y + w]]); }
  round(name: string, colour: number, x: number, y: number, d: number) { this.body += g(0, "CIRCLE", 8, this.on(name, colour), 10, x, 20, y, 30, 0, 40, d / 2); }
  line(name: string, colour: number, x: number, y: number, x2: number, y2: number) { this.body += g(0, "LINE", 8, this.on(name, colour), 10, x, 20, y, 30, 0, 11, x2, 21, y2, 31, 0); }
  text(name: string, x: number, y: number, h: number, s: string) { this.body += g(0, "TEXT", 8, this.on(name, 8), 10, x, 20, y, 30, 0, 40, h, 1, plain(s)); }
  done() { return g(0, "SECTION", 2, "HEADER", 9, "$ACADVER", 1, "AC1009", 9, "$EXTMIN", 10, 0, 20, 0, 30, 0, 9, "$EXTMAX", 10, this.far[0], 20, this.far[1], 30, 0, 0, "ENDSEC", 0, "SECTION", 2, "TABLES", 0, "TABLE", 2, "LAYER", 70, this.layers.size) + [...this.layers].map(([n, c]) => g(0, "LAYER", 2, n, 70, 0, 62, c, 6, "CONTINUOUS")).join("") + g(0, "ENDTAB", 0, "ENDSEC", 0, "SECTION", 2, "ENTITIES") + this.body + g(0, "ENDSEC", 0, "EOF"); }
}
/** Every board flat, one after the other, at its finished size. Holes lie on a layer named after the face, the tool and the depth; holes in an edge are short lines, as long as they are deep. */
export function boardsDxf(list: Board[]): string {
  const d = new Dxf(); let x = 0, y = 0, high = 0;
  for (const b of list) { const f = frameOf(b.part); if (x > 0 && x + f.l > 6000) { x = 0; y += high + 120; high = 0; } const round = b.part.shape === "cyl" && b.part.axis === f.thin, X = (v: number) => x + v, Y = (v: number) => y + v;
    const edge = outlineOf(b.part); if (edge) d.shape("OUTLINE", 7, edge.map(([a, c]) => [X(a), Y(c)])); else if (round) d.round("OUTLINE", 7, X(f.l / 2), Y(f.w / 2), f.l); else d.box("OUTLINE", 7, x, y, f.l, f.w); d.text("LABEL", x, y - 34, 22, `${b.no}  ${b.row.name.en}  ${b.row.l} x ${b.row.w} x ${b.row.t}  ${material(b.row.look.m).label.en}`);
    for (const e of b.row.edges) { const [a, c] = e[0] === "L" ? [[0, e === "L1" ? 6 : f.w - 6], [f.l, e === "L1" ? 6 : f.w - 6]] : [[e === "S1" ? 6 : f.l - 6, 0], [e === "S1" ? 6 : f.l - 6, f.w]]; d.line("BANDED_EDGE", 3, X(a[0]), Y(a[1]), X(c[0]), Y(c[1])); }
    for (const w of b.works) { const face = w.on === "front" || w.on === "back", side = w.on === "front" ? "face_a" : "face_b", name = `${side}_${w.op}_${w.op === "groove" ? Math.min(...w.run!) : w.d}${w.deep ? `x${w.deep}` : "_THROUGH"}`, colour = w.on === "front" ? 1 : w.on === "back" ? 5 : 6; if (!face) { const len = Math.max(w.deep, 5), end = w.on === "S1" ? [0, w.x, len, w.x] : w.on === "S2" ? [f.l, w.x, f.l - len, w.x] : w.on === "L1" ? [w.x, 0, w.x, len] : [w.x, f.w, w.x, f.w - len]; d.line(`EDGE_${w.on}_${w.op}_${w.d}x${w.deep}`, colour, X(end[0]), Y(end[1]), X(end[2]), Y(end[3])); } else if (w.run) { const [l, h] = w.run; if (l && h) d.box(name, colour, X(w.x - l / 2), Y(w.y - h / 2), l, h); else d.line(`${side}_RUNNER_LINE`, 8, X(w.x - l / 2), Y(w.y - h / 2), X(w.x + l / 2), Y(w.y + h / 2)); } else d.round(name, colour, X(w.x), Y(w.y), w.d); }
    x += f.l + 120; high = Math.max(high, f.w);
  }
  return d.done();
}
/** The cutting plan: each sheet with its boards at cut size, and the saw cuts in their order. */
export function sheetsDxf(plan: Stock[]): string { const d = new Dxf(); let y = 0; for (const s of plan) { let x = 0, high = 0; s.sheets.forEach((q, i) => { d.box("SHEET", 7, x, y, q.size.l, q.size.w); d.text("LABEL", x, y - 50, 32, `${material(s.m).label.en} ${s.t} mm, ${q.from ?? `sheet ${i + 1}`}`); for (const p of q.laid) { d.box("BOARD", 1, x + p.x, y + p.y, p.l, p.w); d.text("LABEL", x + p.x + 12, y + p.y + 12, Math.min(28, p.w / 3), `${p.code} ${+p.l.toFixed(1)} x ${+p.w.toFixed(1)}`); } q.cuts.forEach((c) => d.line(c.trim ? "TRIM_CUT" : "SAW_CUT", 5, x + c.x, y + c.y, x + c.x + (c.dir === "x" ? c.len : 0), y + c.y + (c.dir === "y" ? c.len : 0))); x += q.size.l + 200; high = Math.max(high, q.size.w); }); y += high + 250; } return d.done(); }

/* ---------- SVG ---------- */
export const midCut = (c: Cut): [number, number] => (c.dir === "x" ? [c.x + c.len / 2, c.y] : [c.x, c.y + c.len / 2]);
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export const sheetSvg = (s: Sheet, title: string) => { let n = 0; return `<svg xmlns="http://www.w3.org/2000/svg" width="${s.size.l}mm" height="${s.size.w}mm" viewBox="0 0 ${s.size.l} ${s.size.w}" font-family="sans-serif"><title>${esc(title)}</title><rect width="${s.size.l}" height="${s.size.w}" fill="#fff" stroke="#000" stroke-width="4"/>${s.laid.map((p) => `<rect x="${p.x}" y="${p.y}" width="${p.l}" height="${p.w}" fill="#eee" stroke="#000" stroke-width="2"/><text x="${p.x + p.l / 2}" y="${p.y + p.w / 2}" font-size="${Math.min(40, p.w / 2)}" text-anchor="middle" dominant-baseline="central">${esc(p.code)} ${+p.l.toFixed(1)} × ${+p.w.toFixed(1)}</text>`).join("")}${s.cuts.filter((c) => !c.trim).map((c) => { const [x, y] = midCut(c); return `<line x1="${c.x}" y1="${c.y}" x2="${c.x + (c.dir === "x" ? c.len : 0)}" y2="${c.y + (c.dir === "y" ? c.len : 0)}" stroke="#c00" stroke-width="2"/><text x="${x}" y="${y}" font-size="26" fill="#c00">${++n}</text>`; }).join("")}</svg>`; };

/* ---------- ZIP without compression, and the Excel workbook inside it ---------- */
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }), crc = (b: Uint8Array) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export function zip(files: { name: string; data: string | Uint8Array }[]): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder(), parts: Uint8Array[] = [], index: Uint8Array[] = []; let at = 0; const le = (list: [number, 2 | 4][]) => { const b = new Uint8Array(list.reduce((n, [, s]) => n + s, 0)), v = new DataView(b.buffer); let o = 0; for (const [x, s] of list) { if (s === 2) v.setUint16(o, x, true); else v.setUint32(o, x, true); o += s; } return b; };
  for (const f of files) { const name = enc.encode(f.name), data = typeof f.data === "string" ? enc.encode(f.data) : f.data, sum = crc(data), mid: [number, 2 | 4][] = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x5c21, 2], [sum, 4], [data.length, 4], [data.length, 4], [name.length, 2], [0, 2]]; parts.push(le([[0x04034b50, 4], ...mid]), name, data); index.push(le([[0x02014b50, 4], [20, 2], ...mid, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]]), name); at += 30 + name.length + data.length; }
  const size = index.reduce((n, b) => n + b.length, 0), all = [...parts, ...index, le([[0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2]])], out = new Uint8Array(all.reduce((n, b) => n + b.length, 0)); let o = 0; for (const b of all) { out.set(b, o); o += b.length; } return out;
}
const xml = (s: string) => esc(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ""), col = (n: number): string => (n >= 26 ? col(Math.floor(n / 26) - 1) : "") + String.fromCharCode(65 + (n % 26));
export type Page = { name: string; rows: (string | number)[][] };
/** A workbook with a bold first row on every page. Text stays text, so nothing typed in a project can run as a formula. */
export function xlsx(pages: Page[], rtl = false): Uint8Array<ArrayBuffer> {
  const names = pages.map((p, i) => { const n = p.name.replace(/[[\]:*?/\\']/g, " ").slice(0, 28); return pages.findIndex((q) => q.name === p.name) < i ? `${n} ${i + 1}` : n; }), head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', ns = "http://schemas.openxmlformats.org";
  const sheet = (p: Page) => { const w = (p.rows[0] ?? []).map((_, c) => Math.min(60, Math.max(8, ...p.rows.slice(0, 200).map((r) => `${r[c] ?? ""}`.length + 2)))); return `${head}<worksheet xmlns="${ns}/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"${rtl ? ' rightToLeft="1"' : ""}><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${w.length ? `<cols>${w.map((v, i) => `<col min="${i + 1}" max="${i + 1}" width="${v}" customWidth="1"/>`).join("")}</cols>` : ""}<sheetData>${p.rows.map((r, i) => `<row r="${i + 1}">${r.map((v, c) => (v === "" ? "" : typeof v === "number" && Number.isFinite(v) ? `<c r="${col(c)}${i + 1}"${i ? "" : ' s="1"'}><v>${v}</v></c>` : `<c r="${col(c)}${i + 1}" t="inlineStr"${i ? "" : ' s="1"'}><is><t xml:space="preserve">${xml(`${v}`)}</t></is></c>`)).join("")}</row>`).join("")}</sheetData></worksheet>`; };
  return zip([
    { name: "[Content_Types].xml", data: `${head}<Types xmlns="${ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${pages.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>` },
    { name: "_rels/.rels", data: `${head}<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: "xl/workbook.xml", data: `${head}<workbook xmlns="${ns}/spreadsheetml/2006/main" xmlns:r="${ns}/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${xml(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>` },
    { name: "xl/_rels/workbook.xml.rels", data: `${head}<Relationships xmlns="${ns}/package/2006/relationships">${pages.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${ns}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${pages.length + 1}" Type="${ns}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: "xl/styles.xml", data: `${head}<styleSheet xmlns="${ns}/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>` },
    ...pages.map((p, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheet(p) })),
  ]);
}
/** The first page of a workbook as rows of text. Understands what Excel, Google Sheets and LibreOffice write. */
export async function readXlsx(b: Uint8Array<ArrayBuffer>): Promise<string[][]> {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), dec = new TextDecoder(), at = new Map<string, [number, number, number]>(); let e = b.length - 22; while (e > 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  for (let i = v.getUint16(e + 10, true), o = v.getUint32(e + 16, true); i > 0; i--) { const nl = v.getUint16(o + 28, true); at.set(dec.decode(b.subarray(o + 46, o + 46 + nl)), [v.getUint16(o + 10, true), v.getUint32(o + 20, true), v.getUint32(o + 42, true)]); o += 46 + nl + v.getUint16(o + 30, true) + v.getUint16(o + 32, true); }
  const open = async (name: string) => { const f = at.get(name); if (!f) return ""; const [how, size, o] = f, from = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true), raw = b.slice(from, from + size); if (!how) return dec.decode(raw); const out = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer(); if (out.byteLength > 4e7) throw new Error("too large"); return dec.decode(out); };
  const un = (s: string) => s.replace(/&#(x?)([0-9a-f]+);/gi, (_, h, d) => String.fromCodePoint(parseInt(d, h ? 16 : 10))).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&"), said = (s: string) => un([...s.matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([^<]*)<\//g)].map((m) => m[1]).join(""));
  const shared = [...(await open("xl/sharedStrings.xml")).matchAll(/<(?:\w+:)?si>([\s\S]*?)<\/(?:\w+:)?si>/g)].map((m) => said(m[1])), page = [...at.keys()].filter((k) => /^xl\/worksheets\/[^/]+\.xml$/.test(k)).sort((x, y) => x.length - y.length || (x < y ? -1 : 1))[0], out: string[][] = [];
  for (const r of (await open(page ?? "")).matchAll(/<(?:\w+:)?row[^>]*>([\s\S]*?)<\/(?:\w+:)?row>/g)) { const row: string[] = []; for (const c of r[1].matchAll(/<(?:\w+:)?c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) { const ref = c[1].match(/r="([A-Z]+)/)?.[1] ?? "", i = ref ? [...ref].reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0) - 1 : row.length, val = c[2]?.match(/<(?:\w+:)?v>([^<]*)</)?.[1] ?? "", kind = c[1].match(/t="(\w+)"/)?.[1]; if (i > 200) continue; while (row.length < i) row.push(""); row[i] = kind === "s" ? (shared[+val] ?? "") : kind === "inlineStr" ? said(c[2] ?? "") : un(val); } if (row.some((x) => x.trim())) out.push(row); }
  return out;
}
