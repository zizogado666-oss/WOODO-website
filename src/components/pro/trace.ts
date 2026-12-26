import { AddEquation, BufferAttribute, BufferGeometry, Camera, Color, CustomBlending, DataTexture, FloatType, GLSL3, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix3, Matrix4, Mesh, NearestFilter, NoBlending, NoColorSpace, OneFactor, PlaneGeometry, RawShaderMaterial, RepeatWrapping, RGBAFormat, Scene, SRGBColorSpace, Vector2, Vector3, Vector4, WebGLArrayRenderTarget, WebGLRenderTarget, type MeshStandardMaterial, type OrthographicCamera, type PerspectiveCamera, type Texture, type WebGLRenderer } from "three";
import { MeshBVH, MeshBVHUniformStruct, SAH } from "three-mesh-bvh";
import type { Look } from "./materials.ts";
import { finest, numbers, pair, ROWS, scanOf, SKIN, type Use } from "./skin.ts";

/* The ray traced picture. Light is followed the way it really travels: from the eye to a surface, on to the lamps and the windows, and off the other surfaces in between,
   through glass, along lacquer and brushed metal. Every pass adds one more path for each point, so the picture starts grainy and grows clean.
   The surfaces are those of the live view (skin.ts); only the light is worked out differently. */

export type Lamp_ = {
  /** 1 a glowing sheet: a softbox, a window or a strip. 2 a spot with a beam. 3 a bulb. 4 the sun. */ kind: 1 | 2 | 3 | 4;
  p: Vector3; /** Half the sheet, both ways. */ u?: Vector3; v?: Vector3; /** Where it shines to. */ n: Vector3;
  /** Brightness of the sheet, strength of a spot or bulb (at one metre, in the same measure), or the light of the sun on a surface that faces it. */ rgb: [number, number, number];
  /** Cosine of half the beam; for the sun and bulbs, how large they look or are. */ cos?: number;
  /** Seen in reflections: 0 no (its cover glows instead), 1 yes, 2 a window, through which the view outside shines. */ seen?: 0 | 1 | 2;
};
export type Shot = { camera: PerspectiveCamera | OrthographicCamera; /** Radius of the lens opening, mm. */ lens: number; /** Distance that is sharp, mm. */ focus: number; /** How far the film is shifted up, share of the height. */ rise: number };

const MAX_LIGHTS = 96;
const FS = /* glsl */ `precision highp float; precision highp int; precision highp sampler2DArray; precision highp usampler2D;
struct BVH { usampler2D index; sampler2D position; sampler2D bvhBounds; usampler2D bvhContents; };
uniform BVH bvh; uniform sampler2D uV0, uV1, uMat, uLamp, uSky; uniform sampler2DArray uScanC, uScanD;
uniform mat4 uFar, uView; uniform vec3 uEye, uRight, uUp, uFwd; uniform vec4 uLens; uniform vec2 uSize; uniform float uGain, uN, uLamps, uPix, uSkyTurn, uFlat, uBig; uniform vec4 uBack, uCut[ 4 ]; uniform vec3 uSkyGain, uSkyLit, uAir; uniform int uCuts, uDeep;
layout(location = 0) out vec4 oLight; layout(location = 1) out vec4 oColour; layout(location = 2) out vec4 oShape; layout(location = 3) out vec4 oSoft;
const float PI = 3.14159265;
int gM = 0;
#define K( i ) texelFetch( uMat, ivec2( i, gM ), 0 )
vec3 scan(sampler2DArray t, vec2 p, vec2 gx, vec2 gy, float d){ float layer = K(2).w; if (layer < 0.) return d < .5 ? vec3(1.) : vec3(.5, .5, 1.); return textureLod(t, vec3(p, layer), max(0., log2(max(length(gx), length(gy)) * float(textureSize(t, 0).x)) - .35)).rgb; }
#define TAPC( p, x, y ) scan( uScanC, p, x, y, 0. )
#define TAPD( p, x, y ) scan( uScanD, p, x, y, 1. )
#define TILED
${SKIN}
vec4 at1(sampler2D t, uint i){ uint w = uint(textureSize(t, 0).x); return texelFetch(t, ivec2(i % w, i / w), 0); }
uvec4 at1(usampler2D t, uint i){ uint w = uint(textureSize(t, 0).x); return texelFetch(t, ivec2(i % w, i / w), 0); }

/* ---------- Chance, spread evenly ---------- */
uint gSeed; int gDim = 0;
uint mill(uint v){ v = v * 747796405u + 2891336453u; v = ((v >> ((v >> 28u) + 4u)) ^ v) * 277803737u; return (v >> 22u) ^ v; }
const float STEP[ 20 ] = float[ 20 ]( .41421356, .73205081, .23606798, .64575131, .31662479, .60555128, .12310563, .35889894, .79583152, .38516481, .56776436, .08276253, .40312424, .55743852, .85565460, .28010989, .68114575, .81024968, .18535277, .42614977 ); // the parts after the point of the square roots of primes: steps that never fall into step with each other
float any1(){ gSeed = mill(gSeed); float h = float(gSeed >> 8u) / 16777216.; int d = gDim++; if (d < 20) { uint s = mill(uint(gl_FragCoord.x) + 1973u * uint(gl_FragCoord.y) + 26699u * uint(d)); return fract(float(s >> 8u) / 16777216. + uN * STEP[ d ]); } return h; }
vec2 any2(){ float a = any1(); return vec2(a, any1()); }

/* ---------- Where a ray lands ---------- */
struct Hit { float t; uvec3 i; vec3 b; vec3 n; float side; float tag; };
bool box(vec3 o, vec3 inv, uint n, float far, out float d){ vec3 a = (at1(bvh.bvhBounds, n * 2u).xyz - o) * inv, b = (at1(bvh.bvhBounds, n * 2u + 1u).xyz - o) * inv, lo = min(a, b), hi = max(a, b); d = max(max(lo.x, lo.y), max(lo.z, 0.)); return min(hi.x, min(hi.y, hi.z)) >= d && d < far; }
/* The nearest surface; or, looking for shade, whether anything stands in the way: glass only takes its share. */
bool walk(vec3 o, vec3 d, float far, bool shade, bool eye, out Hit h, inout vec3 pass){
  uint stack[ 40 ]; int top = 0; stack[ 0 ] = 0u; vec3 inv = 1. / (d + vec3(equal(d, vec3(0.))) * 1e-9); h.t = far; bool found = false;
  for (int guard = 0; guard < 4096 && top >= 0; guard++) {
    uint node = stack[ top-- ]; uvec2 info = at1(bvh.bvhContents, node).xy;
    if ((info.x & 0xffff0000u) != 0u) {
      for (uint i = info.y, l = info.y + (info.x & 0xffffu); i < l; i++) {
        uvec3 q = at1(bvh.index, i).xyz; vec3 a = at1(bvh.position, q.x).xyz, e1 = at1(bvh.position, q.y).xyz - a, e2 = at1(bvh.position, q.z).xyz - a, n = cross(e1, e2), ao = o - a, dao = cross(ao, d); float det = -dot(d, n); if (abs(det) < 1e-12) continue; float id = 1. / det, t = dot(ao, n) * id; if (t <= 0. || t >= h.t) continue;
        float u = dot(e2, dao) * id, v = -dot(e1, dao) * id; if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
        if (uCuts > 0) { vec4 P = vec4(o + d * t, 1.); bool off = false; for (int c = 0; c < uCuts; c++) if (dot(P, uCut[ c ]) < 0.) off = true; if (off) continue; }
        float tag = at1(uV0, q.x).z; if (eye && mod(floor(tag / 4.), 2.) > .5) continue; // a wall taken out of the way still keeps the light in
        if (mod(tag, 4.) > 2.5 && (shade || det > 0.)) continue; // paper is met from its front only, and the softboxes shine through it
        if (shade) { gM = int(tag / 8.); if (K(6).x > 2.5 && K(6).x < 3.5) { float c = abs(det) / length(n); pass *= exp(-K(7).rgb * 2. / max(c, .15)) * (.96 - .9 * pow(1. - c, 5.)); continue; } if (K(10).w > 0.) { pass *= K(10).w; continue; } return true; }
        h.t = t; h.i = q; h.b = vec3(1. - u - v, u, v); h.n = n * sign(det); h.side = sign(det); h.tag = tag; found = true;
      }
    } else {
      uint l = node + 1u, r = node + info.y; float dl, dr; bool a = box(o, inv, l, h.t, dl), b = box(o, inv, r, h.t, dr);
      if (a && b) { bool near = dl < dr; stack[ ++top ] = near ? r : l; stack[ ++top ] = near ? l : r; } else if (a) stack[ ++top ] = l; else if (b) stack[ ++top ] = r;
      if (top > 37) return found;
    }
  }
  if (found) h.n = normalize(h.n); return found;
}
vec3 sky(vec3 d){ return textureLod(uSky, vec2(atan(d.z, d.x) * .15915494 + .5 + uSkyTurn, asin(clamp(d.y, -1., 1.)) * .31830989 + .5), 0.).rgb * uSkyGain; }
/* The light that view sends into the room. A camera takes away most of the green of a lawn or the red of a brick wall outside, as the eye does; what is left is the colour of the hour. */
vec3 skylight(vec3 d){ vec3 s = sky(d); return mix(dot(s, vec3(.3, .6, .1)) * uSkyLit, s, .25); }

/* ---------- How surfaces send light on ---------- */
struct Surf { vec3 N, C, T, B, V, col, f0; float ax, ay, coat, ca, metal, sheen; };
mat3 around(vec3 n){ float s = n.z >= 0. ? 1. : -1., a = -1. / (s + n.z), b = n.x * n.y * a; return mat3(vec3(1. + s * n.x * n.x * a, s * b, -s * n.x), vec3(b, s + n.y * n.y * a, -n.y), n); }
float five(float x){ x = clamp(1. - x, 0., 1.); float y = x * x; return y * y * x; }
float lum(vec3 c){ return dot(c, vec3(.3, .6, .1)); }
float ggx(vec3 h, float ax, float ay){ float k = h.x * h.x / (ax * ax) + h.y * h.y / (ay * ay) + h.z * h.z; return 1. / max(1e-9, PI * ax * ay * k * k); }
float hide(vec3 v, float ax, float ay){ return .5 * (-1. + sqrt(1. + (v.x * v.x * ax * ax + v.y * v.y * ay * ay) / max(1e-9, v.z * v.z))); }
vec3 half_(vec3 V, float ax, float ay, vec2 r){ // the little mirrors that can be seen from V, evenly
  vec3 v = normalize(vec3(ax * V.x, ay * V.y, V.z)); float l = v.x * v.x + v.y * v.y; vec3 t = l > 0. ? vec3(-v.y, v.x, 0.) / sqrt(l) : vec3(1., 0., 0.), b = cross(v, t); float R = sqrt(r.x), f = 2. * PI * r.y, x = R * cos(f), y = R * sin(f), s = .5 * (1. + v.z); y = (1. - s) * sqrt(max(0., 1. - x * x)) + s * y; vec3 n = x * t + y * b + sqrt(max(0., 1. - x * x - y * y)) * v; return normalize(vec3(ax * n.x, ay * n.y, max(1e-6, n.z))); }
vec3 share(Surf s){ float nv = clamp(dot(s.N, s.V), 0., 1.), c = s.coat * (.04 + .96 * five(clamp(dot(s.C, s.V), 0., 1.))), g = lum(s.f0 + (1. - s.f0) * five(nv)), d = lum(s.col) * (1. - s.metal); c = s.coat > 0. ? max(c, .08) : 0.; g = max(g, .06); d = s.metal > .5 ? 0. : max(d, .08); return vec3(c, g, d) / (c + g + d); }
/* Light from L that leaves towards the eye, times the slope of the surface, and how likely it was to have been chosen. dull: leaves out what is so polished that the lamp itself is seen in it. */
vec3 send(Surf s, vec3 L, bool dull, out float pdf){
  pdf = 0.; float nl = dot(s.N, L), nv = max(1e-4, dot(s.N, s.V)); vec3 q = share(s), o = vec3(0.), H = normalize(L + s.V); float through = 1.;
  if (s.coat > 0.) { float cl = dot(s.C, L), cv = max(1e-4, dot(s.C, s.V)); if (cl > 0.) { float F = s.coat * (.04 + .96 * five(clamp(dot(s.V, H), 0., 1.))), ch = clamp(dot(s.C, H), 0., 1.), a = s.ca, D = ggx(vec3(sqrt(max(0., 1. - ch * ch)), 0., ch), a, a), lv = hide(vec3(sqrt(1. - min(1., cv * cv)), 0., cv), a, a), ll = hide(vec3(sqrt(1. - min(1., cl * cl)), 0., cl), a, a); if (!(dull && a < .04)) o += vec3(F * D / (4. * cv * (1. + lv + ll))); pdf += q.x * D / (4. * cv * (1. + lv)); through = (1. - F) * (1. - s.coat * (.04 + .96 * five(cl))); } }
  if (nl <= 0.) return o;
  mat3 M = mat3(s.T, s.B, s.N); vec3 h = H * M, v = s.V * M, l = L * M; v.z = nv; float D = ggx(h, s.ax, s.ay), lv = hide(v, s.ax, s.ay), ll = hide(l, s.ax, s.ay); vec3 F = s.f0 + (1. - s.f0) * five(clamp(dot(s.V, H), 0., 1.));
  if (!(dull && s.ax < .04)) o += through * F * D / (4. * nv * (1. + lv + ll)); pdf += q.y * D / (4. * nv * (1. + lv));
  if (s.metal < .5) { float e = s.sheen * five(nv) * .9; o += through * (s.col * (1. - lum(F)) + mix(s.col, vec3(1.), .4) * e) * nl / PI; pdf += q.z * nl / PI; }
  return o;
}
vec3 next(Surf s, out bool sharp, out bool dull){
  vec3 q = share(s); float r = any1(); vec2 u = any2(); sharp = dull = false;
  if (r < q.x) { mat3 M = around(s.C); vec3 h = M * half_(s.V * M, s.ca, s.ca, u); sharp = s.ca < .04; return reflect(-s.V, h); }
  if (r < q.x + q.y) { mat3 M = mat3(s.T, s.B, s.N); vec3 v = s.V * M; v.z = max(v.z, 1e-4); vec3 h = M * half_(v, s.ax, s.ay, u); sharp = s.ax < .04; return reflect(-s.V, h); }
  dull = true; float a = 2. * PI * u.x, z = 1. - 2. * u.y, k = sqrt(max(0., 1. - z * z)); return normalize(s.N * 1.0001 + vec3(k * cos(a), k * sin(a), z));
}

/* ---------- The lamps ---------- */
#define LAMP( i, r ) texelFetch( uLamp, ivec2( r, i ), 0 )
/* A softbox is brightest in the middle and fades towards its edges, which gives lacquer and glass a graded highlight. On average it is as bright as it is said to be. */
float faded(vec2 q){ q = abs(q); return smoothstep(1., .3, q.x) * smoothstep(1., .5, q.y) * 2.051; }
/* One place on one lamp. gives: its light there, and the weight of the choice. */
bool lampAt(int i, vec3 P, out vec3 L, out float far, out vec3 rad, out float pdf){
  vec4 a = LAMP(i, 0), b = LAMP(i, 1), c = LAMP(i, 2), e = LAMP(i, 3), n = LAMP(i, 4); vec2 r = any2(); pdf = b.w; rad = e.rgb;
  if (a.w > 3.5) { mat3 M = around(n.xyz); float k = sqrt(r.x) * e.w, f = 2. * PI * r.y; L = normalize(M * vec3(k * cos(f), k * sin(f), 1.)); far = 1e7; return true; }
  if (a.w > 1.5) { pdf = 1.; float z = 1. - 2. * r.x, k = sqrt(max(0., 1. - z * z)), f = 2. * PI * r.y; vec3 q = a.xyz + vec3(k * cos(f), k * sin(f), z) * (a.w > 2.5 ? e.w : 16.) - P; far = length(q); L = q / far; float w = a.w > 2.5 ? 1. : smoothstep(e.w, mix(e.w, 1., .6), -dot(L, n.xyz)); rad *= w * 1e6 / max(far * far, 900.); far -= a.w > 2.5 ? e.w * 2. : 20.; return w > 0. && far > 0.; }
  if (e.w < .5) { // a strip: places are chosen by the angle they are seen at, so that the near end is asked as often as it matters
    vec3 U = b.xyz, V = c.xyz; if (dot(V, V) > dot(U, U)) { vec3 x = U; U = V; V = x; } float l = length(U), t0 = dot(P - a.xyz, U) / l, D = max(length(P - a.xyz - U * t0 / l), .5), ta = atan(-l - t0, D), tb = max(atan(l - t0, D), ta + 1e-6), t = D * tan(mix(ta, tb, r.x));
    vec3 q = a.xyz + U * (t0 + t) / l + V * (r.y * 2. - 1.) - P; float d2 = dot(q, q); far = sqrt(d2); L = q / far; float cl = -dot(L, n.xyz); if (cl <= 1e-4) return false; pdf = D / ((tb - ta) * (D * D + t * t) * 2. * length(V)) * d2 / cl; far -= .5; return true; }
  vec3 q = a.xyz + b.xyz * (r.x * 2. - 1.) + c.xyz * (r.y * 2. - 1.) - P; float d2 = dot(q, q); far = sqrt(d2); L = q / far; float cl = -dot(L, n.xyz); if (cl <= 1e-4) return false; pdf *= d2 / (cl * n.w); if (e.w > 1.5) rad *= skylight(L); else rad *= faded(r * 2. - 1.); far -= .5; return true;
}
int pick(float r){ int lo = 0, hi = int(uBig) - 1; for (int k = 0; k < 8 && lo < hi; k++) { int m = (lo + hi) / 2; if (LAMP(m, 2).w < r) lo = m + 1; else hi = m; } return lo; }
/* About how much a fitting could light a place that faces G. Never nothing where it could give a little. */
float worth(int i, vec3 P, vec3 G){
  vec4 a = LAMP(i, 0), e = LAMP(i, 3), n = LAMP(i, 4); vec3 q = a.xyz - P; float y = lum(e.rgb);
  if (a.w > 1.5) { float r = a.w > 2.5 ? e.w : 16., g = dot(G, q), d2 = max(dot(q, q), 900.), d = sqrt(d2); if (g <= -r) return 0.; return y * 1e6 / d2 * max(g / d, .05) * (a.w > 2.5 ? 1. : smoothstep(e.w - .04 - r / d, mix(e.w, 1., .6), -dot(q, n.xyz) / d)); }
  float h = -dot(q, n.xyz); if (h <= 0.) return 0.; vec3 U = LAMP(i, 1).xyz, V = LAMP(i, 2).xyz; if (dot(V, V) > dot(U, U)) { vec3 x = U; U = V; V = x; } float l2 = dot(U, U), w = length(V); if (dot(G, q) + abs(dot(G, U)) + w <= 0.) return 0.;
  q += U * clamp(-dot(q, U) / l2, -1., 1.); float d2 = dot(q, q) + w * w, d = sqrt(d2); return y * w * min(2. * sqrt(l2), PI * d) * max(dot(G, q) / d, .1) * max(h / d, .02) / d2;
}
/* Light straight from the lamps. The big ones outside (softboxes, windows, the sun) are asked by their strength, the fittings inside by what they could do right here: a few are tried, and the one that matters most is asked whether it is in sight. */
vec3 direct(vec3 P, vec3 G, Surf s){
  vec3 all = vec3(0.); const int TRY = 3; int own[ TRY ] = int[ TRY ](-1, -1, -1); float chance[ TRY ], sum = 0.; int big = int(uBig), n = int(uLamps);
  if (n > big) { float r[ TRY ] = float[ TRY ](any1(), any1(), any1()); for (int i = big; i < n; i++) { float w = worth(i, P, G); if (w <= 0.) continue; sum += w; float q = w / sum; for (int k = 0; k < TRY; k++) if (r[ k ] < q) { own[ k ] = i; chance[ k ] = w; r[ k ] /= q; } else r[ k ] = (r[ k ] - q) / max(1e-6, 1. - q); } }
  for (int g = 0; g < 2; g++) {
    if (g == 0 ? big == 0 : sum <= 0.) continue; vec3 best = vec3(0.), bestL = best; float total = 0., bestFar = 0., bestT = 0.;
    for (int k = 0; k < TRY; k++) {
      int i = g == 0 ? pick(any1()) : own[ k ]; vec3 L, rad; float far, pdf, pb; if (!lampAt(i, P, L, far, rad, pdf)) continue; if (dot(G, L) <= 0.) continue; float mark = LAMP(i, 3).w; if (g == 1) pdf *= chance[ k ] / sum; bool seen = g == 0 && LAMP(i, 0).w < 1.5;
      vec3 f = send(s, L, !seen || mark > 1.5, pb) * rad; if (seen) f *= pdf / (pdf + pb); float t = lum(f), w = t / max(pdf, 1e-9); if (!(w > 0.)) continue; total += w; if (any1() * total < w) { best = f; bestL = L; bestFar = far; bestT = t; }
    }
    if (bestT <= 0.) continue; vec3 pass = vec3(1.); Hit h; if (!walk(P, bestL, bestFar, true, false, h, pass)) all += best * pass * total / (float(TRY) * bestT);
  }
  return all;
}
/* A lamp met by chance on the way: only the large sheets can be. */
bool sheet(vec3 o, vec3 d, float far, bool first, float pb, out vec3 L){
  bool any = false; float best = far; L = vec3(0.);
  for (int i = 0; i < int(uBig); i++) { vec4 e = LAMP(i, 3); if (LAMP(i, 0).w > 1.5 || (first && e.w > 1.5)) continue; // a clear reflection sees the window itself, frame and all
    vec4 a = LAMP(i, 0), n = LAMP(i, 4), b = LAMP(i, 1); float c = -dot(d, n.xyz); if (c <= 1e-4) continue; float t = dot(o - a.xyz, n.xyz) / c; if (t <= 0. || t >= best) continue; vec3 q = o + d * t - a.xyz, v = LAMP(i, 2).xyz; if (abs(dot(q, b.xyz)) > dot(b.xyz, b.xyz) || abs(dot(q, v)) > dot(v, v)) continue;
    best = t; float pl = b.w * t * t / (c * n.w); L = e.rgb * (e.w > 1.5 ? (first ? sky(d) : skylight(d)) : vec3(faded(vec2(dot(q, b.xyz) / dot(b.xyz, b.xyz), dot(q, v) / dot(v, v))))) * (first ? 1. : pb / (pb + pl)); any = true; }
  return any;
}

/* soft: what a matt surface got from the other surfaces round it. That changes slowly from place to place, so it is kept apart and can be cleaned much harder than shadows and reflections. */
vec4 follow(vec3 o, vec3 d, out vec3 alb, out vec4 shape, out vec3 soft){
  vec3 L = vec3(0.), T = vec3(1.); float pb = 0., far = 0., cone = uPix, wide = 0., inside = 0.; bool sharp = true, told = false, eye = true, mild = false, dull, plain = true; vec3 kept = vec3(0.); alb = vec3(1.); shape = vec4(0., 0., 1., 0.); int deep = 0; float cover = 1.;
  for (int step_ = 0; step_ < uDeep + 14; step_++) {
    Hit h; vec3 none = vec3(1.); bool met = walk(o, d, 1e7, false, eye, h, none);
    if (!eye) { vec3 e; if (sheet(o, d, met && mod(h.tag, 4.) < 2.5 ? h.t : 1e7, sharp, pb, e)) { L += T * (deep > 0 ? min(e, vec3(uFlat * (mild ? .35 : 1.) / uGain)) : e); break; } }
    // The garden seen through a window is shown darker than it is, as photographers do, or it would only be white
    if (!met) { if (eye && !told) { cover = uBack.a; L += T * (uBack.a > .5 ? uBack.rgb : vec3(0.)); alb = vec3(1.); if (uBack.a > 1.5) L = T * sky(d); } else { vec3 far_ = deep == 0 ? sky(d) * .35 : skylight(d); L += T * far_; if (!told && deep == 0) alb = clamp(far_ * uGain, vec3(.02), vec3(8.)); } break; }
    gM = int(h.tag / 8.); far += h.t; wide += cone * h.t; vec3 P = o + d * h.t, V = -d; float kind = K(6).x;
    vec4 a0 = at1(uV0, h.i.x), a1 = at1(uV0, h.i.y), a2 = at1(uV0, h.i.z), w0 = at1(uV1, h.i.x), w1 = at1(uV1, h.i.y), w2 = at1(uV1, h.i.z); vec3 G = h.n;
    vec3 N = h.b.x * vec3(a0.xy, 0.) + h.b.y * vec3(a1.xy, 0.) + h.b.z * vec3(a2.xy, 0.); { vec3 n0 = vec3(a0.xy, 1. - abs(a0.x) - abs(a0.y)), n1 = vec3(a1.xy, 1. - abs(a1.x) - abs(a1.y)), n2 = vec3(a2.xy, 1. - abs(a2.x) - abs(a2.y));
      #define FOLD( n ) if ( n.z < 0. ) { vec2 s_ = vec2( n.x >= 0. ? 1. : -1., n.y >= 0. ? 1. : -1. ); n.xy = ( 1. - abs( n.yx ) ) * s_; }
      FOLD( n0 ) FOLD( n1 ) FOLD( n2 ) N = normalize(h.b.x * normalize(n0) + h.b.y * normalize(n1) + h.b.z * normalize(n2)); } N *= h.side; if (dot(N, G) < 0.) N = -N;
    vec3 p0 = at1(bvh.position, h.i.x).xyz, W = h.b.x * w0.xyz + h.b.y * w1.xyz + h.b.z * w2.xyz; mat3 R = lay(at1(bvh.position, h.i.y).xyz - p0, at1(bvh.position, h.i.z).xyz - p0, w1.xyz - w0.xyz, w2.xyz - w0.xyz);
    float px = wide / max(.12, abs(dot(G, d))) * .8;
    if (kind > 2.5 && kind < 3.5) { // glass: a thin pane that is seen by what it mirrors, and takes a little light over the way through it
      vec4 k7 = K(7); if (h.side < 0.) T *= exp(-k7.rgb * h.t); vec3 n = N; float rib = K(6).w > 0. ? fract(W.x / 12.) * 2. - 1. : 0.; if (rib != 0.) n = normalize(N + R * vec3(rib * .5 * h.side, 0., 0.)); if (dot(n, V) < .02) n = N; float F = .04 + .96 * five(abs(dot(n, V))), ro = K(0).w;
      float pick_ = eye ? clamp(F, .2, .8) : F; // seen straight on, the mirror image is asked for more often than it is strong, which keeps it free of grain
      if (any1() < pick_) { plain = false; T *= F / pick_; if (!told) { told = true; alb = vec3(0.); shape = vec4(0.); } d = reflect(d, n); if (dot(d, G) < 0.) d = reflect(d, G); o = P + G * .06; } else { T *= (1. - F) / (1. - pick_); if (h.side < 0.) { if (rib != 0.) d = normalize(d + R * vec3(rib * .34, 0., 0.)); if (ro > .1) { vec2 u = any2(); float a = 6.2831853 * u.x, z = 1. - 2. * u.y, k = sqrt(max(0., 1. - z * z)); d = normalize(d + ro * .6 * vec3(k * cos(a), k * sin(a), z)); } } o = P - G * .06; }
      eye = false; if (T.r + T.g + T.b < .01) break; continue; }
    if (K(10).w > 0. && any1() < K(10).w) { o = P - G * .06; if (deep > 0) eye = false; continue; } // sheer cloth and clear plastics let part of the light through
    Skin k = skin(W, normalize(abs(transpose(R) * N) + 1e-5), vec3(mod(h.tag, 4.), a0.w * h.b.x + a1.w * h.b.y + a2.w * h.b.z, w0.w), vec3(px), vec3(px));
    if (deep > 0 && !sharp && mod(h.tag, 4.) > 2.5) k.col *= .6; // black flags round the set, so that the paper does not wash out the shadows
    if (kind > 3.5 && kind < 4.5) { vec3 e = K(7).rgb * K(3).x; if (!told) { told = true; alb = vec3(1.); shape = vec4(N, far); } if (sharp) { L += T * e; } if (K(3).x > 2. || !sharp) break; }
    vec4 k5 = K(5); Surf s; s.V = V; s.C = N; s.N = N; if (dot(k.bump, k.bump) > 1e-8) { s.N = normalize(N + R * k.bump); }
    { float nv = dot(s.N, V); if (nv < .03) s.N = normalize(s.N + V * (.03 - nv)); nv = dot(s.C, V); if (nv < .03) s.C = normalize(s.C + V * (.03 - nv)); }
    float a = max(.0012, k.rough * k.rough), br = kind > 1.5 && kind < 2.5 ? K(6).w : 0.; mat3 M = around(s.N); s.T = M[ 0 ]; s.B = M[ 1 ]; if (br > 0.) { vec3 t = R * vec3(0., 1., 0.); t -= s.N * dot(s.N, t); if (dot(t, t) > .01) { s.T = normalize(t); s.B = cross(s.N, s.T); } }
    s.ax = a * (1. - .45 * br); s.ay = a * (1. + .75 * br); s.metal = step(.95, k5.x); s.col = s.metal > .5 ? k.col : k.col * (1. - k5.x); s.f0 = mix(vec3(K(10).z), k.col, k5.x) * (1. - k.joint); s.coat = k5.y * (1. - k.joint); s.ca = max(.0012, k5.z * k5.z); s.sheen = k5.w;
    if (!told && !(s.metal > .5 && a < .003)) { told = true; alb = s.metal > .5 ? s.f0 : s.col + .04; shape = vec4(s.N, far); }
    o = P + G * .06; vec3 e = T * direct(o, G, s); L += deep > 0 ? min(e, vec3(uFlat * (mild ? .35 : 1.) / uGain)) + T * (s.metal > .5 ? s.f0 : s.col) * uAir * .35 : e;
    if (++deep > uDeep) { L += T * (s.metal > .5 ? s.f0 : s.col) * uAir; break; } eye = false;
    d = next(s, sharp, dull); if (deep == 1 && dull && plain) { mild = true; kept = L; L = vec3(0.); } if (dot(d, G) <= 0.) break; vec3 f = send(s, d, false, pb); if (!(pb > 0.)) break; T *= f / pb; cone = sharp ? cone : max(cone, .02); if (!(T.r + T.g + T.b < 1e4)) break;
    if (deep > 2) { float q = clamp(max(T.r, max(T.g, T.b)), .05, .95); if (any1() > q) break; T /= q; }
  }
  soft = mild ? L : vec3(0.); return vec4(mild ? kept : L, cover);
}
void main(){
  gSeed = mill(uint(gl_FragCoord.x) + 7919u * uint(gl_FragCoord.y) + mill(uint(uN)) ); vec2 j = any2(), t = vec2(j.x < .5 ? sqrt(2. * j.x) - 1. : 1. - sqrt(2. - 2. * j.x), j.y < .5 ? sqrt(2. * j.y) - 1. : 1. - sqrt(2. - 2. * j.y)), c = (gl_FragCoord.xy + t * .85) / uSize * 2. - 1.;
  vec4 a = uFar * vec4(c, -1., 1.), b = uFar * vec4(c, .9, 1.); vec3 o = a.xyz / a.w, d = normalize(b.xyz / b.w - o);
  if (uLens.x > 0.) { vec2 r = any2(); float R = sqrt(r.x) * uLens.x, f = 6.2831853 * r.y; vec3 at = o + d * (uLens.y - dot(o - uEye, uFwd)) / max(.05, dot(d, uFwd)), from = o + (uRight * cos(f) + uUp * sin(f)) * R; d = normalize(at - from); o = from; }
  vec3 alb, m; vec4 shape; vec4 l = follow(o, d, alb, shape, m); m = max(m * uGain, vec3(0.)); if (!(m.r + m.g + m.b < 1e6)) m = vec3(0.); float mq = lum(m); if (mq > uFlat * 2.) { m *= uFlat * 2. / mq; mq = uFlat * 2.; } oSoft = vec4(m, mq * mq); l.rgb *= uGain; if (!(l.r + l.g + l.b < 1e6)) l = vec4(0., 0., 0., 1.); l.rgb = max(l.rgb, vec3(0.)) ;
  float q = lum(l.rgb); if (q > uFlat * 4.) l.rgb *= uFlat * 4. / q; q = min(q, uFlat * 4.); bool g = uN < 48.;
  oLight = vec4(l.rgb, q * q); oColour = g ? vec4(alb, l.a) : vec4(0.); oShape = g ? vec4(shape.xyz, shape.w * .001) : vec4(0.); // in metres, so that the sum fits a small number
}`;
const VS = "in vec3 position; out vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }";
/* Takes the last grain out: neighbours are averaged as long as they lie on the same surface, face the same way, have the same colour, and differ no more than chance allows. The colour of the material is set aside first, so grain in the wood stays and grain in the light goes. */
const CALM = /* glsl */ `precision highp float; uniform sampler2D tL, tC, tS; uniform float uN, uG, uFirst, uHop, uForce, uSoft; in vec2 u; out vec4 o;
float lum(vec3 c){ return dot(c, vec3(.3, .6, .1)); }
/* What is known of the surface at a point: only the paths that saw it count, and the summed normals say how many those were. */
void known(ivec2 p, out vec4 c, out vec4 s){ c = texelFetch(tC, p, 0) / uG; s = texelFetch(tS, p, 0) / uG; float k = 1. / max(.05, length(s.xyz)); c.rgb *= k; s.w *= k; }
void main(){ ivec2 p = ivec2(gl_FragCoord.xy), m = textureSize(tL, 0) - 1; vec4 c0, s0; known(p, c0, s0); vec4 l0 = texelFetch(tL, p, 0); vec3 a0 = max(c0.rgb, .02); vec3 n0 = normalize(s0.xyz + 1e-6);
  if (uFirst > .5) { l0 /= uN; float v = max(0., l0.a - lum(l0.rgb) * lum(l0.rgb)) / uN; // how sure we are of this point, helped by its neighbours while there are few passes
      float vs = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec4 q = texelFetch(tL, clamp(p + ivec2(x, y), ivec2(0), m), 0) / uN; vs += max(0., q.a - lum(q.rgb) * lum(q.rgb)) / uN / 9.; } l0 = vec4(l0.rgb / a0, max(v, vs) / max(.0004, lum(a0) * lum(a0))); }
  if (uForce <= 0.) { o = l0; return; }
  vec3 sum = l0.rgb, near = l0.rgb * a0 * .5; float n = 1., nn = .5, var = l0.a, sd = sqrt(max(l0.a, 0.)) * uForce + 1e-4, L0 = lum(l0.rgb); int hop = int(uHop); vec4 cx, sx, sy; known(clamp(p + ivec2(1, 0), ivec2(0), m), cx, sx); known(clamp(p + ivec2(0, 1), ivec2(0), m), cx, sy); float slope = abs(sx.w - s0.w) + abs(sy.w - s0.w) + s0.w * .0012 + .0002;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { if (x == 0 && y == 0) continue; ivec2 q = p + ivec2(x, y) * hop; if (any(lessThan(q, ivec2(0))) || any(greaterThan(q, m))) continue;
    vec4 l = texelFetch(tL, q, 0), c, s; known(q, c, s); vec3 a = max(c.rgb, .02); if (uFirst > .5) { l /= uN; l.a = max(0., l.a - lum(l.rgb) * lum(l.rgb)) / uN / max(.0004, lum(a) * lum(a)); l.rgb /= a; }
    float k = (abs(x) == 2 ? .0625 : abs(x) == 1 ? .25 : .375) * (abs(y) == 2 ? .0625 : abs(y) == 1 ? .25 : .375) / .1406; vec3 da = (a - a0) / (a0 + .03);
    float w = k * pow(max(0., dot(normalize(s.xyz + 1e-6), n0)), 90.) * exp(-abs(s.w - s0.w) / (slope * uHop * length(vec2(x, y)) + .00001)) * exp(-abs(lum(l.rgb) - L0) / sd) * exp(-dot(da, da) * (uSoft > .5 ? .15 : 1.6)) * step(abs(c.a - c0.a), .1);
    sum += l.rgb * w; var += l.a * w * w; n += w; if (abs(x) < 2 && abs(y) < 2) { float e = k * exp(-abs(lum(l.rgb) - L0) / (sd * 2. + L0 * .5)) * exp(-dot(da, da) * .3); near += l.rgb * min(a, a0) * e; nn += e; } } // never brighter than its own colour allows, or thin dark things fade into a bright wall
  // A point on an edge sees two surfaces and matches neither, so nothing like it is near: it takes the look of whatever is beside it
  vec3 r = mix(sum / n, near / nn / a0, hop < 3 ? 1. - smoothstep(1.5, 2.8, n) : 0.); o = vec4(r, var / (n * n)); }`;
/* Both layers of light, put back on the colours of the materials. */
const JOIN = /* glsl */ `precision highp float; uniform sampler2D tL, tM, tC, tS; uniform float uG; out vec4 o; void main(){ ivec2 p = ivec2(gl_FragCoord.xy); vec4 c = texelFetch(tC, p, 0) / uG; float k = 1. / max(.05, length(texelFetch(tS, p, 0).xyz / uG)); o = vec4((texelFetch(tL, p, 0).rgb + texelFetch(tM, p, 0).rgb) * max(c.rgb * k, .02), c.a); }`;

const pass = (fragmentShader: string, uniforms: Record<string, { value: unknown }>, add = false) => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...(add ? { blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, transparent: true } : { blending: NoBlending }) });
const table = (data: Float32Array, w: number, h: number) => { const t = new DataTexture(data, w, h, RGBAFormat, FloatType); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t; };
/** Whether this device can do it at all. */
export const canTrace = (r: WebGLRenderer) => r.extensions.has("EXT_color_buffer_float") && r.extensions.has("EXT_float_blend") && r.capabilities.maxTextures >= 13;

export function createTracer(renderer: WebGLRenderer) {
  const eye = new Camera(), scene = new Scene(), quad = new Mesh(new PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const struct = new MeshBVHUniformStruct(), gray = table(new Float32Array([1, 1, 1, 1]), 1, 1);
  const u = { bvh: { value: struct }, uV0: { value: gray as Texture }, uV1: { value: gray as Texture }, uMat: { value: gray as Texture }, uLamp: { value: gray as Texture }, uSky: { value: gray as Texture }, uScanC: { value: null as Texture | null }, uScanD: { value: null as Texture | null }, uFar: { value: new Matrix4() }, uView: { value: new Matrix4() }, uEye: { value: new Vector3() }, uRight: { value: new Vector3() }, uUp: { value: new Vector3() }, uFwd: { value: new Vector3() }, uLens: { value: [0, 1000, 0, 0] }, uSize: { value: new Vector2() }, uN: { value: 0 }, uLamps: { value: 0 }, uBig: { value: 0 }, uPix: { value: 0.001 }, uSkyTurn: { value: 0 }, uFlat: { value: 12 }, uGain: { value: 1 }, uBack: { value: [0, 0, 0, 0] }, uCut: { value: Array.from({ length: 4 }, () => new Vector4()) }, uCuts: { value: 0 }, uSkyLit: { value: new Vector3(1, 1, 1) }, uSkyGain: { value: new Vector3(1, 1, 1) }, uDeep: { value: 5 }, uAir: { value: [0, 0, 0] } };
  const ray = pass(FS, u, true), calm = pass(CALM, { tL: { value: null }, tC: { value: null }, tS: { value: null }, uN: { value: 1 }, uG: { value: 1 }, uFirst: { value: 1 }, uSoft: { value: 0 }, uHop: { value: 1 }, uForce: { value: 3 } }), join = pass(JOIN, { tL: { value: null }, tM: { value: null }, tC: { value: null }, tS: { value: null }, uG: { value: 1 } });
  const fill = pass("precision highp float; uniform sampler2D t; in vec2 u; out vec4 o; void main(){ o = texture(t, u); }", { t: { value: null } });
  let sum: WebGLRenderTarget | null = null, ping: WebGLRenderTarget[] = [], n = 0, tile = 0, edge = 160, arrays: WebGLArrayRenderTarget[] = [], held = "", dead = false;
  const size = new Vector2(), draw = (m: RawShaderMaterial, to: WebGLRenderTarget | null, layer = 0) => { quad.material = m; renderer.setRenderTarget(to, layer); renderer.render(scene, eye); };
  const quiet = <T,>(f: () => T): T => { const was = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.autoClear = false; try { return f(); } finally { renderer.setRenderTarget(was); renderer.autoClear = auto; } };
  const wait = () => { const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4)); };
  const free = () => { for (const t of [u.uV0, u.uV1, u.uMat]) if (t.value !== gray) { t.value.dispose(); t.value = gray; } };

  return {
    get count() { return n; }, /** Share of the pass being drawn that is done. */ get part() { const c = Math.ceil(size.x / edge) * Math.ceil(size.y / edge); return tile / Math.max(1, c); },
    /** Puts everything that is to be seen into one body and sorts it for the rays. `ghost`: kept for the light but not shown to the eye. */
    async build(things: { mesh: Mesh; ghost?: boolean; /** Its own surface, when it is wearing another. */ own?: unknown; /** Paper: seen and met from its front only. */ sheet?: boolean }[]) {
      const list = things.filter((t) => t.mesh.geometry.getAttribute("position")?.count >= 3), count = list.reduce((s, t) => { const g = t.mesh.geometry; return s + (g.index ? g.index.count : g.getAttribute("position").count); }, 0);
      const pos = new Float32Array(count * 3), wide = Math.min(4096, renderer.capabilities.maxTextureSize), high = Math.ceil(count / wide) || 1, v0 = new Float32Array(wide * high * 4), v1 = new Float32Array(wide * high * 4);
      const kinds = new Map<string, number>(), rows: { k: Float32Array; scan: string | null }[] = [], normal = new Matrix3(), p = new Vector3(), c = new Color(); let at = 0;
      for (const { mesh, ghost, own, sheet } of list) {
        const g = mesh.geometry, m = (own ?? mesh.material) as MeshStandardMaterial, d = m.userData as { look?: Look; use?: Use; one?: { k: Float32Array; scan: string | null } }, key = d.look ? `${JSON.stringify(d.look)}${d.use}` : m.uuid; let id = kinds.get(key);
        if (id === undefined) {
          id = rows.length; kinds.set(key, id); let k: Float32Array, scan: string | null = null;
          if (d.look) { const url = scanOf(d.look); const got = url ? pair(url, null, () => {}) : null; k = numbers(d.look, d.use, !!got?.ready); if (k[24] === 5) { const own = pair(photoOf(m), null, () => {}); scan = own.ready ? photoOf(m) : null; } else scan = got?.ready ? url : null; if (k[24] === 4) k[12] = m.emissiveIntensity; }
          else { k = new Float32Array(ROWS * 4); c.copy(m.color ?? c.set("#cccccc")); k.set([c.r, c.g, c.b, m.roughness ?? 0.8, 1, 1, 1, 1, 1, 1, 0, 0]); k[20] = m.metalness ?? 0; k[24] = k[20] > 0.5 ? 2 : 1; k[25] = 1; k[40] = 1; k[42] = 0.04; }
          rows.push({ k, scan });
        }
        normal.getNormalMatrix(mesh.matrixWorld); const P = g.getAttribute("position"), N = g.getAttribute("normal"), W = g.getAttribute("aW"), E = g.getAttribute("aE"), idx = g.index, tag = id * 8 + (ghost ? 4 : 0), num = idx ? idx.count : P.count, flip = mesh.matrixWorld.determinant() < 0;
        for (let q = 0; q < num; q++) { const r = flip ? q - (q % 3) + [0, 2, 1][q % 3] : q, i = idx ? idx.getX(r) : r, a = at * 4;
          p.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(mesh.matrixWorld); pos[at * 3] = p.x; pos[at * 3 + 1] = p.y; pos[at * 3 + 2] = p.z;
          if (N) p.set(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(normal); else p.set(0, 1, 0); const l = Math.abs(p.x) + Math.abs(p.y) + Math.abs(p.z) || 1; let x = p.x / l, y = p.y / l; if (p.z < 0) { const ox = x; x = (1 - Math.abs(y)) * (ox >= 0 ? 1 : -1); y = (1 - Math.abs(ox)) * (y >= 0 ? 1 : -1); }
          v0[a] = x; v0[a + 1] = y; v0[a + 2] = tag + (sheet ? 3 : E ? Math.min(2, E.getX(i)) : 0); v0[a + 3] = E ? E.getY(i) : 0; if (W) { v1[a] = W.getX(i); v1[a + 1] = W.getY(i); v1[a + 2] = W.getZ(i); } else { v1[a] = pos[at * 3]; v1[a + 1] = pos[at * 3 + 1]; v1[a + 2] = pos[at * 3 + 2]; } v1[a + 3] = E ? E.getZ(i) : 0; at++; }
      }
      await new Promise((r) => setTimeout(r)); if (dead) return;
      const geo = new BufferGeometry(); geo.setAttribute("position", new BufferAttribute(pos, 3)); const bvh = new MeshBVH(geo, { strategy: SAH, targetLeafSize: 4, verbose: false }); struct.updateFrom(bvh); free();
      u.uV0.value = table(v0, wide, high); u.uV1.value = table(v1, wide, high);
      // The photographs go side by side into two stacks; smaller ones when there are many, so that they fit
      const names = [...new Set(rows.map((r) => r.scan).filter((s): s is string => !!s))], room = renderer.capabilities.maxTextureSize, close = names.length < 4 && room >= 8192 && ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) >= 8, sign_ = names.join(), fine = close && !held.startsWith(`${sign_}|`) ? await finest(names) : null, side = close ? 4096 : Math.min(names.length > 14 ? 1024 : 2048, room), sign = `${names.join()}|${side}`; await new Promise((r) => setTimeout(r)); if (dead) return;
      if (sign !== held && names.length) { held = sign; arrays.forEach((x) => x.dispose()); arrays = [true, false].map((colour) => { const s = colour ? side : side / 2, t = new WebGLArrayRenderTarget(s, s, names.length, { depthBuffer: false, generateMipmaps: false, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, colorSpace: colour ? SRGBColorSpace : NoColorSpace }); t.texture.wrapS = t.texture.wrapT = RepeatWrapping;
        quiet(() => names.forEach((id, i) => { if (i === names.length - 1) t.texture.generateMipmaps = true; const q = pair(id, null, () => {}); fill.uniforms.t.value = fine?.get(id)?.[colour ? 0 : 1] ?? (colour ? q.colour : q.detail); draw(fill, t as unknown as WebGLRenderTarget, i); })); return t; }); u.uScanC.value = arrays[0].texture; u.uScanD.value = arrays[1].texture; fine?.forEach((l) => l.forEach((t) => t?.dispose())); }
      if (!arrays.length) { arrays = [1, 1].map(() => new WebGLArrayRenderTarget(1, 1, 1, { depthBuffer: false })); quiet(() => arrays.forEach((t) => { fill.uniforms.t.value = gray; draw(fill, t as unknown as WebGLRenderTarget, 0); })); u.uScanC.value = arrays[0].texture; u.uScanD.value = arrays[1].texture; held = ""; }
      const mat = new Float32Array(ROWS * 4 * Math.max(1, rows.length)); rows.forEach((r, i) => { r.k[11] = r.scan ? names.indexOf(r.scan) : -1; mat.set(r.k, i * ROWS * 4); }); u.uMat.value = table(mat, ROWS, Math.max(1, rows.length)); geo.dispose(); n = tile = 0;
      return { triangles: count / 3, materials: rows.length, photographs: names.length };
    },
    /** The lamps: first the big ones outside, the largest share of the tries going to the strongest, then the fittings. */
    light(all: Lamp_[]) {
      const area = (l: Lamp_) => 4 * (l.u?.length() ?? 0) * (l.v?.length() ?? 0) / 1e6, power = (l: Lamp_) => { const y = l.rgb[0] * 0.3 + l.rgb[1] * 0.6 + l.rgb[2] * 0.1; return l.kind === 1 ? Math.sqrt(area(l)) * Math.sqrt(area(l)) * y * 3 : l.kind === 4 ? y * 4 : l.kind === 2 ? y * 4 * (1 - (l.cos ?? 0)) : y * 6; }, list = all.filter((l) => power(l) > 0).sort((a, b) => power(b) - power(a)).slice(0, MAX_LIGHTS), big = (l: Lamp_) => l.kind === 4 || (l.kind === 1 && !!l.seen), first = list.filter(big), total = first.reduce((s, l) => s + power(l) ** 0.7, 0), d = new Float32Array(5 * 4 * Math.max(1, list.length)); let run = 0;
      [...first, ...list.filter((l) => !big(l))].forEach((l, i) => { const w = big(l) ? power(l) ** 0.7 / total : 1, z = new Vector3(), U = l.u ?? z, V = l.v ?? z; run += w; d.set([l.p.x, l.p.y, l.p.z, l.kind, U.x, U.y, U.z, w, V.x, V.y, V.z, i === first.length - 1 ? 1.1 : run, ...l.rgb, l.kind === 1 ? l.seen ?? 0 : l.cos ?? 0.01, l.n.x, l.n.y, l.n.z, 4 * U.length() * V.length()], i * 20); });
      if (u.uLamp.value !== gray) u.uLamp.value.dispose(); u.uLamp.value = table(d, 5, Math.max(1, list.length)); u.uLamps.value = list.length; u.uBig.value = first.length; n = tile = 0;
    },
    /** What is all around: a photograph of a sky or a soft shade of light. `back`: what the eye sees where there is nothing: a colour, nothing at all, or the surroundings themselves. */
    around(sky: Texture | null, gain: [number, number, number], turn = 0, back: [number, number, number] | "sky" | null = null, lit: [number, number, number] = [1, 1, 1]) { const y = lit[0] * 0.3 + lit[1] * 0.6 + lit[2] * 0.1; u.uSkyLit.value.set(lit[0] / y, lit[1] / y, lit[2] / y); u.uSky.value = sky ?? gray; u.uSkyGain.value.set(...gain); u.uSkyTurn.value = turn; u.uBack.value = back === "sky" ? [0, 0, 0, 2] : back ? [...back, 1] : [0, 0, 0, 0]; n = tile = 0; },
    /** Planes in front of which nothing is drawn, as [x, y, z, w]. */ cut(planes: [number, number, number, number][]) { u.uCuts.value = Math.min(4, planes.length); planes.slice(0, 4).forEach((p, i) => { u.uCut.value[i].set(...p); }); n = tile = 0; },
    look(s: Shot, W: number, H: number) {
      const cam = s.camera; cam.updateMatrixWorld(); const proj = cam.projectionMatrix.clone(); if (s.rise) { const e = proj.elements; if ((cam as PerspectiveCamera).isPerspectiveCamera) e[9] -= 2 * s.rise; else e[13] += 2 * s.rise; } u.uFar.value.copy(cam.matrixWorld).multiply(proj.invert()); const e = cam.matrixWorld.elements;
      u.uEye.value.setFromMatrixPosition(cam.matrixWorld); u.uRight.value.set(e[0], e[1], e[2]); u.uUp.value.set(e[4], e[5], e[6]); u.uFwd.value.set(-e[8], -e[9], -e[10]); u.uLens.value = [s.lens, s.focus, 0, 0]; u.uSize.value.set(W, H); u.uPix.value = (cam as PerspectiveCamera).isPerspectiveCamera ? (2 * Math.tan(((cam as PerspectiveCamera).fov * Math.PI) / 360)) / H : 1e-5;
      if (size.x !== W || size.y !== H || !sum) { sum?.dispose(); ping.forEach((t) => t.dispose()); size.set(W, H); sum = new WebGLRenderTarget(W, H, { count: 4, type: FloatType, depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter }); sum.textures[1].type = sum.textures[2].type = HalfFloatType; ping = [0, 1, 2, 3].map(() => new WebGLRenderTarget(W, H, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter })); } n = tile = 0;
    },
    /** Has the graphics card prepare the shader without holding up the page. */
    ready() { quad.material = ray; const was = renderer.getRenderTarget(); if (sum) renderer.setRenderTarget(sum); const p = renderer.compileAsync(scene, eye); renderer.setRenderTarget(was); return p; },
    /** Draws for about this many milliseconds. A pass is drawn in tiles that grow or shrink with the speed of the card, so the page never waits long. True when a whole pass came to its end. */
    step(ms: number): boolean {
      if (!sum) return false; const t0 = performance.now(), S = sum; let whole = false;
      quiet(() => { if (n === 0 && tile === 0) { renderer.setRenderTarget(S); renderer.setClearColor(0x000000, 0); renderer.clear(true, false, false); }
        while (performance.now() - t0 < ms) {
          const X = Math.ceil(size.x / edge), Y = Math.ceil(size.y / edge), x = tile % X, y = Y - 1 - Math.floor(tile / X), t = performance.now(); S.scissorTest = true; S.scissor.set(x * edge, y * edge, Math.min(edge, size.x - x * edge), Math.min(edge, size.y - y * edge)); u.uN.value = n; draw(ray, S); wait(); const took = performance.now() - t;
          if (++tile >= X * Y) { tile = 0; n++; whole = true; if (took < 12 && edge < 2048) edge *= 2; else if (took > 90 && edge > 64) edge = Math.max(64, edge / 2); if (n) break; }
        } S.scissorTest = false; });
      return whole;
    },
    /** In a room light goes round many times. After three turns it is about the same everywhere, so the rest is taken as this much from all sides; nothing given: five turns are followed and the rest is dropped. */ air(c: [number, number, number] | null) { u.uAir.value = c ?? [0, 0, 0]; u.uDeep.value = c ? 3 : 5; n = tile = 0; },
    reset() { n = tile = 0; }, /** Brightens or darkens everything by this much, and starts again. */ gain(k: number) { u.uGain.value = k; n = tile = 0; }, get gained() { return u.uGain.value; },
    /** The picture so far, linear light, with the grain taken out. `force`: how much; 0 leaves it. */
    picture(force = 3): Texture {
      const S = sum!, c = calm.uniforms, g = Math.max(1, Math.min(48, n)), J = join.uniforms; c.tC.value = J.tC.value = S.textures[1]; c.tS.value = J.tS.value = S.textures[2]; c.uN.value = Math.max(1, n); c.uG.value = J.uG.value = g;
      quiet(() => { const [first, soft] = [0, 3].map((layer, k) => { let src: Texture = S.textures[layer]; const passes = force > 0 ? (n < 24 ? 5 : n < 120 ? 4 : 3) + k : 1; c.uSoft.value = k; c.uForce.value = force * (k ? 2.5 : 1);
          for (let i = 0; i < passes; i++) { c.tL.value = src; c.uFirst.value = i ? 0 : 1; c.uHop.value = 2 ** i; const to = ping[!k && i === passes - 1 ? 2 : i % 2]; draw(calm, to); src = to.texture; } return src; });
        J.tL.value = first; J.tM.value = soft; draw(join, ping[3]); }); return ping[3].texture;
    },
    dispose() { dead = true; free(); sum?.dispose(); ping.forEach((t) => t.dispose()); arrays.forEach((t) => t.dispose()); struct.dispose(); ray.dispose(); calm.dispose(); join.dispose(); fill.dispose(); gray.dispose(); quad.geometry.dispose(); },
  };
}
/** The key under which a person's own picture is kept. */
const photoOf = (m: { userData: { photo?: string } }) => m.userData.photo ?? "";
export type Tracer = ReturnType<typeof createTracer>;
