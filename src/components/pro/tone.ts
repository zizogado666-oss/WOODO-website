import { ShaderChunk } from "three";

/* From light to picture. The middle tones keep the true colour of the material (as Khronos' Neutral curve does for product pictures), and bright light
   loses its colour gradually and rolls off into white (as AgX does), so a lamp on oak ends in cream and not in flat orange. One curve for the live view and the finished picture.
   uFilm: the white balance, and the contrast. No contrast (0) means nothing was set; below 0 the picture is left alone, for drawings made of lines. */
export const FILM = /* glsl */ `
vec3 filmTrue(vec3 c){ float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < .76) return c; float q = 1. - .0576 / (p - .52); c *= q / p; return mix(c, vec3(q), 1. - 1. / (.15 * (p - q) + 1.)); }
vec3 filmSoft(vec3 c){
  c = mat3(.856627153, .137318973, .111898213, .095121241, .761241991, .076799419, .048251606, .101439036, .811302368) * c; c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.499999, 0., 1.); vec3 a = c * c, b = a * a;
  c = max(15.5 * b * a - 40.14 * b * c + 31.96 * b - 6.868 * a * c + .4298 * a + .1191 * c - .00232, 0.); c = pow(c, vec3(1.2)); c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1.25);
  return pow(max(mat3(1.1974411, -.1964746, -.1465574, -.1442615, 1.3540951, -.1082841, -.0531796, -.1576205, 1.2548415) * c, 0.), vec3(2.2)); }
vec3 film(vec3 c, vec4 f){
  if (f.w < 0.) return clamp(c, 0., 1.); if (f.w > 0.) c *= f.rgb; c = max(c, 0.); float l = dot(c, vec3(.2126, .7152, .0722)); if (f.w > 0. && l > 0.) c *= pow(l / .18, f.w - 1.); 
  c = clamp(mix(filmTrue(c), filmSoft(c), .3 + .7 * smoothstep(.3, 1.6, l)), 0., 1.); vec3 g = sqrt(c); g = mix(g, g * g * (3. - 2. * g), .2); return clamp(g * g, 0., 1.); }`;
ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace("vec3 CustomToneMapping( vec3 color ) { return color; }", `uniform vec4 uFilm;\n${FILM}\nvec3 CustomToneMapping( vec3 color ) { return film( color * toneMappingExposure, uFilm ); }`);
/** Linear light to the numbers a screen expects. */
export const SCREEN = "vec3 screen(vec3 c){ return mix(12.92 * c, 1.055 * pow(max(c, 1e-6), vec3(1. / 2.4)) - .055, step(.0031308, c)); }";
/** The white balance that takes away about half of a colour cast, as the eye does, from the average colour of the picture. */
export function balance([r, g, b]: readonly number[], pull = 0.5): [number, number, number] {
  const y = r * 0.2126 + g * 0.7152 + b * 0.0722, w = [r, g, b].map((v) => Math.min(1.6, Math.max(0.7, (y / Math.max(1e-6, v)) ** pull))), k = y / Math.max(1e-6, r * w[0] * 0.2126 + g * w[1] * 0.7152 + b * w[2] * 0.0722); return w.map((v) => v * k) as [number, number, number];
}
/** The photographer's own wishes on top of what the light asked for: exposure in stops, warmer or cooler, softer or harder. Drawings made of lines are left alone. */
export function graded([r, g, b, w]: readonly number[], [ev, warm, punch]: readonly number[]): [number, number, number, number] {
  if (w < 0) return [r, g, b, w]; const m = [1 + 0.16 * warm, 1, 1 - 0.24 * warm], k = 2 ** ev / (m[0] * 0.2126 + 0.7152 + m[2] * 0.0722); return [r * m[0] * k, g * k, b * m[2] * k, (w || 1) * (1 + 0.28 * punch)];
}
