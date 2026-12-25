import { AddEquation, Camera, DataUtils, CustomBlending, DepthTexture, FloatType, HalfFloatType, LinearFilter, Mesh, NoBlending, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Scene, ShaderMaterial, SrcAlphaFactor, UnsignedByteType, Vector2, WebGLRenderTarget, type OrthographicCamera, type PerspectiveCamera, type Texture, type WebGLRenderer } from "three";
import { FILM, SCREEN } from "./tone.ts";
import { ray } from "./rays.ts";

/* While nothing moves, the picture is drawn again and again with the light and the camera shifted a hair each time, and averaged.
   Soft shadows, light from the sky and clean edges all come out of that average, as in a photograph with a long exposure. */
const VS = "varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
/** Turns an even spread over one pixel into one that is thickest in the middle and reaches into the neighbours, as film does. Lines thinner than a pixel then come out as lines, not as rows of dots. */
const spread = (t: number) => (t < 0.5 ? Math.sqrt(2 * t) - 1 : 1 - Math.sqrt(2 - 2 * t)) * 0.85;
export const drops = (i: number, k = 0): [number, number] => [halton(i + 1, [2, 3, 5, 7][k]), halton(i + 1, [3, 5, 7, 11][k])];

export function createLens(renderer: WebGLRenderer) {
  const float = renderer.extensions.has("EXT_float_blend") && renderer.extensions.has("EXT_color_buffer_float");
  const make = (type: typeof FloatType | typeof HalfFloatType | typeof UnsignedByteType, depth: boolean) => new WebGLRenderTarget(4, 4, { type, depthBuffer: depth, minFilter: LinearFilter, magFilter: LinearFilter });
  const pair = [0, 1].map(() => { const t = make(HalfFloatType, true); t.depthTexture = new DepthTexture(4, 4, FloatType); return t; }), one = pair[0], sum = make(float ? FloatType : HalfFloatType, false), size = new Vector2();
  const top = { value: 4 }, blend = new ShaderMaterial({ uniforms: { t: { value: one.texture }, k: { value: 1 }, top }, vertexShader: VS, fragmentShader: "uniform sampler2D t; uniform float k, top; varying vec2 u; void main(){ vec4 c = texture2D(t, u); gl_FragColor = (c.r >= 0. && c.g >= 0. && c.b >= 0. ? min(c, vec4(top)) : vec4(0., 0., 0., 1.)) * k; }", depthTest: false, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, toneMapped: false });
  // Without float blending the average is kept as a running mix instead of a sum
  const mix = new ShaderMaterial({ uniforms: { t: { value: one.texture }, k: { value: 1 }, top }, vertexShader: VS, fragmentShader: "uniform sampler2D t; uniform float k, top; varying vec2 u; void main(){ vec4 c = min(texture2D(t, u), vec4(top)); gl_FragColor = vec4(c.rgb, k); }", depthTest: false, depthWrite: false, blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor, toneMapped: false });
  const out = new ShaderMaterial({
    uniforms: { t: { value: sum.texture }, k: { value: 1 }, ev: { value: 1 }, vig: { value: 0 }, halo: { value: null }, soft: { value: 0 }, calm: { value: 0 }, crisp: { value: 0 }, px: { value: new Vector2() }, uFilm: ray.uFilm }, vertexShader: VS, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false,
    // Neighbours that differ only by the grain of the light are averaged, less and less as the picture builds up. Then the lens (light that spills, darker corners), the film, and a little sharpening; the last grain of noise keeps soft gradients free of steps.
    fragmentShader: `uniform sampler2D t, halo; uniform float k, ev, vig, soft, calm, crisp; uniform vec2 px; varying vec2 u; ${FILM.replace("vec3 filmTrue", "uniform vec4 uFilm;\nvec3 filmTrue")} ${SCREEN}
      vec3 at(vec2 p){ vec4 q = texture2D(t, p) * k; return q.rgb / max(q.a, .001); }
      void main(){ vec4 c = texture2D(t, u) * k;
      if (calm > .002) { vec4 s = c; float n = 1.; for (float y = -2.; y <= 2.; y++) for (float x = -2.; x <= 2.; x++) { if (x == 0. && y == 0.) continue; vec4 q = texture2D(t, u + vec2(x, y) * px) * k; vec3 e = abs(q.rgb - c.rgb) / (c.rgb + .02); float w = exp(-dot(e, e) / (calm * calm)) * step(abs(q.a - c.a), .02); s += q * w; n += w; } c = s / n; }
      float a = clamp(c.a, 0., 1.); vec2 d = u - .5; vec3 v = a > .001 ? c.rgb / a : vec3(0.);
      if (crisp > 0. && a > .99) { vec3 m = (at(u + vec2(px.x, 0.)) + at(u - vec2(px.x, 0.)) + at(u + vec2(0., px.y)) + at(u - vec2(0., px.y))) * .25; float l = dot(v, vec3(.3, .6, .1)), b = dot(m, vec3(.3, .6, .1)), r = (l + .01) / (b + .01); v *= clamp(1. + crisp * (r - 1.), .8, 1.25); }
      if (soft > 0.) v += texture2D(halo, u).rgb * soft; v *= ev * (1. - vig * dot(d, d));
      v = screen(film(v, uFilm)) + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; gl_FragColor = vec4(clamp(v, 0., 1.) * a, a); }`,
  });
  // Bright light spills over its edges in a lens: the brightest parts, blurred on a small copy
  const haze = [0, 1].map(() => make(HalfFloatType, false)), blur = new ShaderMaterial({ uniforms: { t: { value: null }, k: { value: 1 }, by: { value: new Vector2() }, first: { value: 1 } }, vertexShader: VS, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false,
    fragmentShader: "uniform sampler2D t; uniform float k, first; uniform vec2 by; varying vec2 u; void main(){ vec3 s = vec3(0.); float n = 0.; for (float i = -6.; i <= 6.; i++) { float w = exp(-i * i / 14.); vec3 c = texture2D(t, u + by * i).rgb * k; if (first > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(1.2, 2.6, l) * min(1., 5. / max(l, .001)); } s += c * w; n += w; } gl_FragColor = vec4(s / n, 1.); }" });
  const dot = make(HalfFloatType, false), copy = new ShaderMaterial({ uniforms: { t: { value: sum.texture }, k: { value: 1 } }, vertexShader: VS, fragmentShader: "uniform sampler2D t; uniform float k; varying vec2 u; void main(){ gl_FragColor = texture2D(t, u) * k; }", depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false }); dot.setSize(32, 24);
  const quad = new Mesh(new PlaneGeometry(2, 2), out), paper = new Scene(), eye = new Camera(); quad.frustumCulled = false; paper.add(quad);
  const useSum = float; let n = 0, laps = 1;
  function develop(to: WebGLRenderTarget | null, W: number, H: number, vignette: number, glow: number) {
    const g = out.uniforms, k = g.k.value * g.ev.value; g.px.value.set(1 / W, 1 / H); g.vig.value = vignette; g.soft.value = 0;
    if (glow > 0) { const [w, h] = [Math.max(2, W >> 2), Math.max(2, H >> 2)]; for (const t of haze) if (t.width !== w || t.height !== h) t.setSize(w, h); quad.material = blur; let src = g.t.value as Texture; for (const [i, r] of [1, 1, 3.2, 3.2].entries()) { blur.uniforms.t.value = src; blur.uniforms.k.value = i ? 1 : k; blur.uniforms.first.value = i ? 0 : 1; blur.uniforms.by.value.set(i % 2 ? 0 : r / w, i % 2 ? r / h : 0); const to_ = haze[i % 2]; renderer.setRenderTarget(to_); renderer.render(paper, eye); src = to_.texture; } g.halo.value = haze[1].texture; g.soft.value = glow / g.ev.value; }
    quad.material = out; renderer.setRenderTarget(to); renderer.render(paper, eye); if (to) return; renderer.setRenderTarget(null);
  }
  return {
    get count() { return n; }, target: one, /** Bounced light can be switched off, as on a slow device. */ bounce: true,
    reset() { n = 0; },
    /** Among how many exposures the lamps take turns, each shining that much brighter in its own. */
    turns(v: number) { laps = v; },
    /** Adds one more exposure. */
    add(scene: Scene, camera: PerspectiveCamera | OrthographicCamera, rise = 0, shift: [number, number] = [0, 0]) { // rise: how far the film is shifted up, to keep walls upright; shift: moved sideways and down, both as shares of the height
      // Lights take turns, so every tenth exposure, say, must by itself cover the whole pixel. These two steps do that at any interval.
      renderer.getDrawingBufferSize(size); const [W, H] = [size.x, size.y];
      if (one.width !== W || one.height !== H) { for (const t of pair) t.setSize(W, H); sum.setSize(W, H); n = 0; }
      const jx = spread((n * 0.7548776662 + 0.5) % 1), jy = spread((n * 0.5698402910 + 0.5) % 1), auto = renderer.autoClear, now = pair[n % 2], before = pair[(n + 1) % 2]; camera.setViewOffset(W, H, jx + shift[0] * H, jy + (rise + shift[1]) * H, W, H);
      const white = 1 / Math.max(0.35, renderer.toneMappingExposure); ray.uTop.value.set(1.5 * white, 1.2 * laps * white, 6 * white); top.value = (8 + 1.2 * laps) * white;
      // The first exposure has nothing to look back at
      ray.uDepth.value = n ? before.depthTexture : null; ray.uPast.value = n ? sum.texture : null; // never bound before it has been drawn at this size
      ray.uProj.value.copy(camera.projectionMatrix); ray.uProjInv.value.copy(camera.projectionMatrixInverse); ray.uRay.value.set(this.bounce && n > 0 ? 1 : 0, n, useSum ? 1 / Math.max(1, n) : 1, ray.uRay.value.w);
      renderer.setRenderTarget(now); renderer.autoClear = true; renderer.render(scene, camera); camera.clearViewOffset(); ray.uRay.value.x = 0; ray.uDepth.value = ray.uPast.value = null; blend.uniforms.t.value = mix.uniforms.t.value = now.texture;
      const m = useSum ? blend : mix; m.uniforms.k.value = useSum ? 1 : 1 / (n + 1); quad.material = m; renderer.setRenderTarget(sum); renderer.autoClear = n === 0; renderer.render(paper, eye);
      renderer.setRenderTarget(null); renderer.autoClear = auto; n++;
    },
    /** `glow`: how much bright light spills over, 0 for none. */
    show(vignette = 0, glow = 0) { const g = out.uniforms; g.t.value = sum.texture; g.k.value = useSum ? 1 / Math.max(1, n) : 1; g.ev.value = renderer.toneMappingExposure; g.calm.value = this.bounce && n > 1 ? Math.min(0.07, 0.34 / Math.sqrt(n)) : 0; g.crisp.value = 0; develop(null, sum.width, sum.height, vignette, glow); },
    /** How bright the picture is so far, the way a camera meters: the middle of the tones, leaving out the darkest and the brightest. */
    meter(from?: Texture): [number, number, number] | null {
      copy.uniforms.t.value = from ?? sum.texture; copy.uniforms.k.value = !from && useSum ? 1 / Math.max(1, n) : 1; quad.material = copy; renderer.setRenderTarget(dot); renderer.render(paper, eye); renderer.setRenderTarget(null); copy.uniforms.t.value = sum.texture;
      const px = new Uint16Array(32 * 24 * 4), l: number[][] = []; renderer.readRenderTargetPixels(dot, 0, 0, 32, 24, px); for (let i = 0; i < px.length; i += 4) { const [r, g, b, a] = [0, 1, 2, 3].map((j) => DataUtils.fromHalfFloat(px[i + j])); if (a > 0.5 && Number.isFinite(r + g + b)) l.push([r, g, b, r * 0.25 + g * 0.65 + b * 0.1]); }
      if (l.length < 40) return null; l.sort((a, b) => a[3] - b[3]); const mid = l.slice(Math.floor(l.length * 0.12), Math.ceil(l.length * 0.88)); return [0, 1, 2].map((k) => mid.reduce((a, b) => a + b[k], 0) / mid.length) as [number, number, number];
    },
    /** Develops a finished picture of any size without touching the screen. It already has its exposure. */
    print(t: Texture, W: number, H: number, o: { vignette?: number; glow?: number }): HTMLCanvasElement {
      const px = new Uint8ClampedArray(W * H * 4), to = make(UnsignedByteType, false), g = out.uniforms; to.setSize(W, H); g.t.value = t; g.k.value = g.ev.value = 1; g.calm.value = 0; g.crisp.value = 0.35; develop(to, W, H, o.vignette ?? 0, o.glow ?? 0);
      renderer.readRenderTargetPixels(to, 0, 0, W, H, px); renderer.setRenderTarget(null); to.dispose(); const sheet = document.createElement("canvas"); sheet.width = W; sheet.height = H; const ink = sheet.getContext("2d")!, row = W * 4, im = ink.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(px.subarray((H - 1 - y) * row, (H - y) * row), y * row); ink.putImageData(im, 0, 0); return sheet;
    },
    /** The finished picture on the screen itself, stretched to fit. */
    cast(t: Texture, vignette = 0, glow = 0) { const g = out.uniforms; g.t.value = t; g.k.value = g.ev.value = 1; g.calm.value = 0; g.crisp.value = 0.25; const im = t.image as { width: number; height: number }; develop(null, im.width, im.height, vignette, glow); },
    dispose() { for (const t of pair) { t.depthTexture?.dispose(); t.dispose(); } sum.dispose(); for (const t of haze) t.dispose(); dot.dispose(); copy.dispose(); blur.dispose(); blend.dispose(); mix.dispose(); out.dispose(); quad.geometry.dispose(); },
  };
}
