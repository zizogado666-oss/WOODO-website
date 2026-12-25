import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, type Material, Mesh, MeshBasicMaterial, type Object3D, Plane, Vector3 } from "three";
import { material } from "./materials.ts";

/** Where the design is cut through: the axis the cut looks along, how far across it lies (0 to 1), and which half stays. */
export type Cut_ = { axis: 0 | 1 | 2; at: number; flip: boolean };

/** Where a plane crosses the triangles of a shape: pairs of points, one pair for each triangle it crosses. */
export function crossings(pos: ArrayLike<number>, index: ArrayLike<number> | null, far: (x: number, y: number, z: number) => number): number[] {
  const out: number[] = [], n = index ? index.length : pos.length / 3, d = [0, 0, 0], v = [0, 0, 0];
  for (let i = 0; i < n; i += 3) {
    for (let k = 0; k < 3; k++) { v[k] = (index ? index[i + k] : i + k) * 3; d[k] = far(pos[v[k]], pos[v[k] + 1], pos[v[k] + 2]); }
    const ends: number[] = [];
    for (let k = 0; k < 3; k++) { const m = (k + 1) % 3; if (d[k] >= 0 === d[m] >= 0) continue; const f = d[k] / (d[k] - d[m]); for (let c = 0; c < 3; c++) ends.push(pos[v[k] + c] + (pos[v[m] + c] - pos[v[k] + c]) * f); }
    if (ends.length === 6) out.push(...ends);
  }
  return out;
}

/** Cuts the drawing open and fills the cut faces, so a cabinet shows its boards and not hollow shells. */
export function createSection() {
  const plane = new Plane(), group = new Group(), faces = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, toneMapped: false })), edges = new LineSegments(new BufferGeometry(), new LineBasicMaterial({ color: 0x1b1713 }));
  group.add(faces, edges); group.visible = false; faces.raycast = edges.raycast = () => {}; faces.frustumCulled = edges.frustumCulled = false;
  const cut = new Set<Material>(); let on = false;
  const clear = () => { for (const m of cut) { m.clippingPlanes = null; m.needsUpdate = true; } cut.clear(); };
  return {
    group, get on() { return on; }, /** The cut as a plane: what lies behind it is gone. */ plane: (): [number, number, number, number] | null => (on ? [plane.normal.x, plane.normal.y, plane.normal.z, plane.constant] : null),
    /** Joins the design up again for a moment. */ pause() { const k = plane.constant; plane.constant = 1e9; return () => { plane.constant = k; }; },
    /** True when a point is on the half that was taken away. */ gone: (p: Vector3) => on && plane.distanceToPoint(p) < 0,
    set(c: Cut_ | null, min: Vector3, max: Vector3, pieces: Mesh[], shell: Object3D) {
      on = !!c; group.visible = on; if (!c) return clear();
      const normal = new Vector3().setComponent(c.axis, c.flip ? 1 : -1), at = min.getComponent(c.axis) + (max.getComponent(c.axis) - min.getComponent(c.axis)) * c.at; plane.set(normal, -normal.getComponent(c.axis) * at);
      const wear = (o: Object3D) => { const m = (o as Mesh).material as Material | undefined; if (m && !cut.has(m)) { m.clippingPlanes = [plane]; m.clipShadows = true; m.needsUpdate = true; cut.add(m); } }; // shadows are cut as well, so light falls into the opened cabinet
      shell.traverse(wear); const tri: number[] = [], tint: number[] = [], line: number[] = [], p = new Vector3(), here = new Plane(), nudge = normal.clone().multiplyScalar(-0.4);
      for (const mesh of pieces) {
        mesh.traverse(wear); const g = mesh.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); p.copy(g.boundingSphere!.center).applyMatrix4(mesh.matrixWorld); if (Math.abs(plane.distanceToPoint(p)) > g.boundingSphere!.radius) continue;
        here.copy(plane).applyMatrix4(mesh.matrixWorld.clone().invert()); const seg = crossings(g.getAttribute("position").array, g.index?.array ?? null, (x, y, z) => here.normal.x * x + here.normal.y * y + here.normal.z * z + here.constant); if (seg.length < 12) continue;
        const pts: Vector3[] = []; for (let i = 0; i < seg.length; i += 3) pts.push(new Vector3(seg[i], seg[i + 1], seg[i + 2]).applyMatrix4(mesh.matrixWorld).add(nudge));
        for (const q of pts) line.push(q.x, q.y, q.z);
        // Boards are convex, so the points around their middle, in order, are the cut face
        const mid = pts.reduce((a, q) => a.add(q), new Vector3()).divideScalar(pts.length), [u, v] = [0, 1, 2].filter((k) => k !== c.axis), angle = (q: Vector3) => Math.atan2(q.getComponent(v) - mid.getComponent(v), q.getComponent(u) - mid.getComponent(u)), ring = pts.map((q) => ({ q, a: angle(q) })).sort((a, b) => a.a - b.a);
        const m = material(mesh.userData.look.m), look = mesh.userData.look, col = new Color(m.core === "mdf" ? "#a08763" : m.core === "chip" ? "#b79a6c" : look.c && look.f === "paint" ? look.c : m.light).lerp(new Color(m.dark), m.core ? 0 : 0.2);
        ring.forEach(({ q }, i) => { const r = ring[(i + 1) % ring.length].q; tri.push(mid.x, mid.y, mid.z, q.x, q.y, q.z, r.x, r.y, r.z); for (let k = 0; k < 3; k++) tint.push(col.r, col.g, col.b); });
      }
      faces.geometry.dispose(); faces.geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(tri, 3)).setAttribute("color", new Float32BufferAttribute(tint, 3)); edges.geometry.dispose(); edges.geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(line, 3));
    },
    dispose() { clear(); faces.geometry.dispose(); faces.material.dispose(); edges.geometry.dispose(); edges.material.dispose(); },
  };
}
