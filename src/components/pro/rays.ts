import "./tone.ts";
import { Matrix4, ShaderChunk, Vector3, Vector4, type Material, type Texture } from "three";

/* Light that comes off other surfaces. While the picture builds up, every point sends a few rays into the scene as it was last seen: a ray that meets
   something brings back its colour (so oak warms the wall beside it and corners darken), a ray that escapes brings back the room or the sky.
   Polished surfaces send one more ray the way they reflect. All of it averages out over the exposures, so a few rays each time are enough.
   shortcut: only what the camera sees can be met by a ray; the rest comes from the photograph of the empty room, move to full ray tracing when a graphics service is paid for */
export const LINES = 8;
/** Shared by every material, by reference: change a value here and all of them follow. */
export const ray = {
  uDepth: { value: null as Texture | null }, uPast: { value: null as Texture | null }, uProj: { value: new Matrix4() }, uProjInv: { value: new Matrix4() },
  /** On or off, which exposure this is, what one exposure weighs in the past picture, and whether a room surrounds the scene. */ uRay: { value: new Vector4() },
  uBoxMin: { value: new Vector3() }, uBoxMax: { value: new Vector3() }, uEyeAt: { value: new Vector3() },
  /** White balance and contrast of the picture, see film.ts. */ uFilm: { value: new Vector4(1, 1, 1, 0) },
  /** The most one exposure may show: of light that is always there, of the lamps whose turn it is, which shine for the others too, and of a lamp itself. */ uTop: { value: new Vector3(1e4, 1e4, 1e4) },
  /** How much of the light around counts as light on a surface. 0 where lamps already stand for it, so it is not counted twice. */ uFill: { value: 1 }, /** For each spotlight: half the length of the strip it stands for, and where along it the light was put this time (1 to 3). 0 is an ordinary spot. */ uLine: { value: Array.from({ length: LINES }, () => new Vector4()) },
};

const PARS = /* glsl */ `
uniform sampler2D uDepth, uPast; uniform mat4 uProj, uProjInv; uniform vec4 uRay; uniform vec3 uBoxMin, uBoxMax, uEyeAt; uniform vec4 uLine[ ${LINES} ]; uniform float uFill; uniform vec3 uTop;
/* A line many times brighter than white would fill every pixel it only touches, and come out as steps or as a row of dots. */
vec3 under(vec3 c, float most){ return c * min(1., most / max(1e-4, max(c.r, max(c.g, c.b)))); }
float dice(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); } // neighbours differ evenly, so what grain is left is fine and regular
vec3 backAt(vec2 u){ vec4 p = uProjInv * vec4(vec3(u, texture2D(uDepth, u).r) * 2. - 1., 1.); return p.xyz / p.w; }
/* Follows a ray over the last picture. rgb: the light met, a: 1 when something was met. */
vec4 follow(vec3 P, vec3 N, vec3 D, float far, float n, float j, float top, float shy){
  float was = 0., hid = 0., own = 1. - P.z * .0008;
  for (float i = 0.; i < 16.; i++) {
    if (i >= n) break;
    float k = (i + j) / n, t = 3. + far * k * k * (.35 + .65 * k); vec3 q = P + D * t; vec4 c = uProj * vec4(q, 1.); if (c.w <= 0.) break; vec2 u = c.xy / c.w * .5 + .5;
    if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) break;
    vec3 S = backAt(u); float d = S.z - q.z;
    if (d < .5 || dot(S - P, N) < own) { was = t; continue; } // nothing there, or only the surface the ray left from
    if (d < 90. + t * .4) {
      float a = was, b = t; if (far > 5000.) for (int s = 0; s < 4; s++) { float m = (a + b) * .5; vec3 e = P + D * m; vec4 f = uProj * vec4(e, 1.); vec2 v = f.xy / f.w * .5 + .5; if (backAt(v).z - e.z > 1.) { b = m; u = v; } else a = m; }
      vec4 seen = texture2D(uPast, u) * uRay.z; return vec4(min(seen.rgb + vec3(.42) * (1. - clamp(seen.a, 0., 1.)), vec3(top)), 1.);
    }
    // Behind something nearer: its far side cannot be seen, so take it as a surface in shade
    else if (d < shy) { hid = max(hid, 1. - d / shy); }
    was = t;
  }
  if (hid > 0.) { vec4 o = texture2D(uPast, gl_FragCoord.xy / vec2(textureSize(uPast, 0))) * uRay.z; return vec4(min(o.rgb * .3, vec3(top)), hid); }
  return vec4(0.);
}
/* The photograph of the room was taken from one spot; this finds where on its walls a reflection really lands. */
vec3 landing(vec3 d){
  if (uRay.w < .5) return d;
  vec3 p = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz; if (any(lessThan(p, uBoxMin - 30.)) || any(greaterThan(p, uBoxMax + 30.))) return d;
  p = clamp(p, uBoxMin + 5., uBoxMax - 5.); vec3 s = d + vec3(equal(d, vec3(0.))) * 1e-5, m = max((uBoxMax - p) / s, (uBoxMin - p) / s); return p + d * min(m.x, min(m.y, m.z)) - uEyeAt;
}`;
/* A strip of light: the exact sum over its whole length, so it never breaks up into dots. Its shadow comes from the spotlight standing somewhere along it. */
const STRIP = /* glsl */ `
#if NUM_SPOT_LIGHTS > 0
void strip(const in SpotLight L, const in vec4 H, const in vec3 P, const in vec3 N, inout IncidentLight o){
  if (H.w < .5) return;
  vec3 hv = (viewMatrix * vec4(H.xyz, 0.)).xyz, A = L.position - hv * (H.w - 2.) - P; float len = max(1., length(hv)); vec3 u = hv / len; float b = dot(A, u), h = max(dot(A, A) - b * b, 625.), s1 = b + len, s0 = b - len, r1 = sqrt(s1 * s1 + h), r0 = sqrt(s0 * s0 + h), nu = dot(N, u);
  float E = (dot(N, A) - b * nu) / h * (s1 / r1 - s0 / r0) - nu * (1. / r1 - 1. / r0); vec3 q = normalize(A + u * clamp(-b, -len, len)); float f = smoothstep(.17, .8, dot(q, L.direction));
  o.visible = E > 0. && f > 0.; o.direction = normalize(q + N * max(0., .1 - dot(N, q))); o.color = o.visible ? L.color * E * f / max(.1, dot(N, o.direction)) : vec3(0.);
}
#endif`;
const GATHER = /* glsl */ `
// a blurred reflection of something very bright, such as a strip, is already counted by the light itself; met by chance here it would only leave specks
// a glint far brighter than white would win over every other sample of its edge and leave it jagged
reflectedLight.directSpecular = min( reflectedLight.directSpecular, vec3( 4. ) );
#ifdef USE_CLEARCOAT
clearcoatSpecularDirect = min( clearcoatSpecularDirect, vec3( 4. ) );
#endif
#if defined( RE_IndirectDiffuse ) && defined( RE_IndirectSpecular )
if (uRay.x > .5) {
  vec3 from = geometryPosition + geometryNormal * (1.5 + length(geometryPosition) * .0012); float open = 0., d0 = dice(gl_FragCoord.xy), d1 = dice(gl_FragCoord.yx + vec2(71., 113.)), d2 = dice(gl_FragCoord.xy + vec2(23., 47.)); vec3 near = vec3(0.);
  for (float i = 0.; i < 2.; i++) {
    float s = uRay.y * 2. + i, a = 6.2831853 * fract(d0 + s * .8191725), z = 2. * fract(d1 + s * .6710436) - 1., r = sqrt(max(0., 1. - z * z)); vec3 D = normalize(geometryNormal * 1.001 + vec3(r * cos(a), r * sin(a), z));
    vec4 m = follow(from, geometryNormal, D, 2600., 9., fract(d2 + s * .5497005), .8, 1100.); near += m.rgb * m.a; open += 1. - m.a;
  }
  open *= .5; irradiance = irradiance * open + near * .5 * PI;
  #ifdef GROUND // the studio floor: it hardly takes light back from the piece, and darkens towards the line where the piece stands
  irradiance *= .35; reflectedLight.directDiffuse *= mix(.45, 1., open);
  #endif
  float s = uRay.y, a = 6.2831853 * fract(d1 + s * .8191725), e = fract(d0 + s * .6710436), j = fract(d2 + s * .5497005); vec3 up = abs(geometryNormal.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.);
  #define SPREAD( N_, rough_, out_ ) { float al = (rough_) * (rough_), ct = sqrt((1. - e) / (1. + (al * al - 1.) * e)), sn = sqrt(max(0., 1. - ct * ct)); vec3 T = normalize(cross(up, N_)), B = cross(N_, T), R = reflect(-geometryViewDir, normalize(T * (sn * cos(a)) + B * (sn * sin(a)) + (N_) * ct)); if (dot(R, N_) > 0.) { vec4 m = follow(from, N_, R, 7000., 14., j, mix(6., 1.2, smoothstep(.06, .25, rough_)), 0.); out_ = mix(out_, m.rgb, m.a); } }
  if (material.roughness < .6) SPREAD( geometryNormal, material.roughness, radiance ) else radiance *= .3 + .7 * open;
  #ifdef USE_CLEARCOAT
  if (material.clearcoat > .12) SPREAD( geometryClearcoatNormal, material.clearcoatRoughness, clearcoatRadiance )
  #endif
} else irradiance *= .86;
#endif
#include <lights_fragment_end>`;

/* In the photo studio polished surfaces already mirror the softboxes in their true shape, so the points of light that stand for them must not shine a second time. */
const KEEP = ["vec3 turn = reflectedLight.directDiffuse + reflectedLight.directSpecular; vec3 specWas = reflectedLight.directSpecular;\n#ifdef USE_CLEARCOAT\nvec3 coatWas = clearcoatSpecularDirect;\n#endif", "reflectedLight.directSpecular = mix( specWas, reflectedLight.directSpecular, uFill );\n#ifdef USE_CLEARCOAT\nclearcoatSpecularDirect = mix( coatWas, clearcoatSpecularDirect, uFill );\n#endif"];
type Src = { uniforms: Record<string, unknown>; fragmentShader: string };
/** Teaches a material about bounced light, true reflections and strips of light. */
export function lit(s: Src) {
  Object.assign(s.uniforms, ray);
  // three.js spreads the samples of a soft shadow by a pattern fixed to the screen; turned a little for every exposure it averages away
  s.fragmentShader = s.fragmentShader.replace("#include <shadowmap_pars_fragment>", ShaderChunk.shadowmap_pars_fragment.replaceAll("interleavedGradientNoise( gl_FragCoord.xy ) * PI2", "( interleavedGradientNoise( gl_FragCoord.xy ) + uRay.y * .618034 ) * PI2"));
  s.fragmentShader = s.fragmentShader.replace("#include <lights_pars_begin>", `${ShaderChunk.lights_pars_begin}\n${STRIP}`)
    .replace("#include <envmap_physical_pars_fragment>", `${PARS}\n${ShaderChunk.envmap_physical_pars_fragment.replace("vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec,", "vec4 envMapColor = textureLod( envMap, envMapRotation * landing( reflectVec ),")}`)
    .replace("#include <lights_fragment_begin>", ShaderChunk.lights_fragment_begin.replace("getSpotLightInfo( spotLight, geometryPosition, directLight );", "getSpotLightInfo( spotLight, geometryPosition, directLight );\nstrip( spotLight, uLine[ i ], geometryPosition, geometryNormal, directLight );").replace("#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )", `${KEEP[0]}\n#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )`).replace("#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )", `${KEEP[1]}\n#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )`))
    .replace("#include <lights_fragment_maps>", ShaderChunk.lights_fragment_maps.replace("irradiance += getIBLIrradiance( geometryNormal );", "irradiance += getIBLIrradiance( geometryNormal ) * uFill;")).replace("#include <lights_fragment_end>", GATHER)
    .replace("#include <opaque_fragment>", "outgoingLight = under( max( outgoingLight - turn - totalEmissiveRadiance, vec3( 0. ) ), uTop.x ) + under( min( turn, outgoingLight ), uTop.y ) + under( totalEmissiveRadiance, uTop.z );\n#include <opaque_fragment>");
}
/** The ground under a single piece: its shadow, and the soft darkness right where it stands. */
export function ground(m: Material) {
  m.onBeforeCompile = (q) => { const s = q as unknown as Src & { vertexShader: string }; Object.assign(s.uniforms, ray);
    s.vertexShader = s.vertexShader.replace("void main() {", "varying vec3 vAt;\nvoid main() {").replace("#include <project_vertex>", "#include <project_vertex>\nvAt = mvPosition.xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <shadowmask_pars_fragment>", ShaderChunk.shadowmask_pars_fragment.replace("#if NUM_SPOT_LIGHT_SHADOWS > 0", "#if 0 // the strips inside a cabinet must not darken the floor under it")).replace("void main() {", `varying vec3 vAt;\n#define vViewPosition (-vAt)\n${PARS}\nvoid main() {`).replace("gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );", `float dark = 0.; vec3 N = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
      if (uRay.x > .5) for (float i = 0.; i < 2.; i++) { float k = uRay.y * 2. + i, a = 6.2831853 * fract(dice(gl_FragCoord.xy) + k * .8191725), z = 2. * fract(dice(gl_FragCoord.yx + vec2(71., 113.)) + k * .6710436) - 1., r = sqrt(max(0., 1. - z * z)); dark += .5 * follow(vAt + N * 2., N, normalize(N * 1.001 + vec3(r * cos(a), r * sin(a), z)), 900., 10., fract(dice(gl_FragCoord.xy + vec2(23., 47.)) + k * .5497005), 1., 900.).a; }
      gl_FragColor = vec4( color, opacity * ( .8 * ( 1.0 - getShadowMask() ) + 1.5 * dark ) );`); };
  m.customProgramCacheKey = () => "ground";
}
/** For materials with nothing else to add. */
export const plainly = (m: Material, key: string) => { m.onBeforeCompile = (s) => lit(s as unknown as Src); m.customProgramCacheKey = () => key; };

/** The colour of light at a temperature in kelvin (Tanner Helland's fit), softened as a camera set for indoors would show it. */
export function kelvin(k: number): [number, number, number] {
  const t = k / 100, c = (v: number) => Math.min(255, Math.max(0, v)) / 255, r = t <= 66 ? 1 : c(329.7 * (t - 60) ** -0.1332), g = c(t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * (t - 60) ** -0.0755), b = t >= 66 ? 1 : t <= 19 ? 0 : c(138.52 * Math.log(t - 10) - 305.04);
  return [r, g, b].map((v) => (0.45 + 0.55 * v) ** 1.6) as [number, number, number];
}
