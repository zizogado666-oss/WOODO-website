import { AddEquation, Camera, CustomBlending, FloatType, HalfFloatType, LinearFilter, Mesh, NoBlending, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Scene, ShaderMaterial, SrcAlphaFactor, Vector2, WebGLRenderTarget, type OrthographicCamera, type PerspectiveCamera, type WebGLRenderer } from "three";

/* While nothing moves, the picture is drawn again and again with the light and the camera shifted a hair each time, and averaged.
   Soft shadows, light from the sky and clean edges all come out of that average, as in a photograph with a long exposure. */
const VS = "varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
export const drops = (i: number, k = 0): [number, number] => [halton(i + 1, [2, 3, 5, 7][k]), halton(i + 1, [3, 5, 7, 11][k])];

export function createLens(renderer: WebGLRenderer) {
  const float = renderer.extensions.has("EXT_float_blend") && renderer.extensions.has("EXT_color_buffer_float");
  const make = (type: typeof FloatType | typeof HalfFloatType, depth: boolean) => new WebGLRenderTarget(4, 4, { type, depthBuffer: depth, minFilter: LinearFilter, magFilter: LinearFilter });
  const one = make(HalfFloatType, true), sum = make(float ? FloatType : HalfFloatType, false), size = new Vector2();
  const blend = new ShaderMaterial({ uniforms: { t: { value: one.texture }, k: { value: 1 } }, vertexShader: VS, fragmentShader: "uniform sampler2D t; uniform float k; varying vec2 u; void main(){ vec4 c = texture2D(t, u); gl_FragColor = (c.r >= 0. && c.g >= 0. && c.b >= 0. ? min(c, vec4(12.)) : vec4(0., 0., 0., 1.)) * k; }", depthTest: false, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, toneMapped: false });
  // Without float blending the average is kept as a running mix instead of a sum
  const mix = new ShaderMaterial({ uniforms: { t: { value: one.texture }, k: { value: 1 } }, vertexShader: VS, fragmentShader: "uniform sampler2D t; uniform float k; varying vec2 u; void main(){ vec4 c = min(texture2D(t, u), vec4(24.)); gl_FragColor = vec4(c.rgb, k); }", depthTest: false, depthWrite: false, blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor, toneMapped: false });
  const out = new ShaderMaterial({
    uniforms: { t: { value: sum.texture }, k: { value: 1 }, vig: { value: 0 } }, vertexShader: VS, depthTest: false, depthWrite: false, blending: NoBlending,
    fragmentShader: "uniform sampler2D t; uniform float k, vig; varying vec2 u; void main(){ vec4 c = texture2D(t, u) * k; float a = clamp(c.a, 0., 1.); vec2 d = u - .5; gl_FragColor = vec4(a > .001 ? c.rgb / a : vec3(0.), a); gl_FragColor.rgb *= 1. - vig * dot(d, d);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb *= a; }",
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), out), paper = new Scene(), eye = new Camera(); quad.frustumCulled = false; paper.add(quad);
  const useSum = float; let n = 0;
  return {
    get count() { return n; }, target: one,
    reset() { n = 0; },
    /** Adds one more exposure. */
    add(scene: Scene, camera: PerspectiveCamera | OrthographicCamera) {
      renderer.getDrawingBufferSize(size); const [W, H] = [size.x, size.y];
      if (one.width !== W || one.height !== H) { one.setSize(W, H); sum.setSize(W, H); n = 0; }
      const [jx, jy] = drops(n), auto = renderer.autoClear; camera.setViewOffset(W, H, jx - 0.5, jy - 0.5, W, H);
      renderer.setRenderTarget(one); renderer.autoClear = true; renderer.render(scene, camera); camera.clearViewOffset();
      const m = useSum ? blend : mix; m.uniforms.k.value = useSum ? 1 : 1 / (n + 1); quad.material = m; renderer.setRenderTarget(sum); renderer.autoClear = n === 0; renderer.render(paper, eye);
      renderer.setRenderTarget(null); renderer.autoClear = auto; n++;
    },
    show(vignette = 0) { out.uniforms.k.value = useSum ? 1 / Math.max(1, n) : 1; out.uniforms.vig.value = vignette; quad.material = out; renderer.setRenderTarget(null); renderer.render(paper, eye); },
    dispose() { one.dispose(); sum.dispose(); blend.dispose(); mix.dispose(); out.dispose(); quad.geometry.dispose(); },
  };
}
