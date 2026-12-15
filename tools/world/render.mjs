// Usage: node render.mjs <scene|all> <outDir> [spp=256] [wide|tall|both] [scale=1]
// Needs playwright-core (set PW to its folder) and a Chromium (CHROME).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { createRequire } from "node:module"
import { pathToFileURL } from "node:url"
const here = new URL(".", import.meta.url).pathname
const { chromium } = createRequire((process.env.PW ?? here) + "/")("playwright-core")
const { scenes } = await import(pathToFileURL(here + "scenes.mjs"))
const [, , which = "all", out = ".", spp = "256", shape = "both", scale = "1"] = process.argv
mkdirSync(out, { recursive: true })
const sky = here + "../../src/assets/sky/"
const tex = ["cloud-tower-a", "cloud-tower-b", "cloud-puff-3", "cloud-puff-9"].map((n) => "data:image/webp;base64," + readFileSync(sky + n + ".webp").toString("base64"))
const kit = readFileSync(here + "kit.glsl", "utf8"), places = readFileSync(here + "places.glsl", "utf8"), tracer = readFileSync(here + "tracer.glsl", "utf8")
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ["--use-gl=angle", "--use-angle=gl-egl", "--ignore-gpu-blocklist"] })
const p = await b.newPage()
p.on("console", (m) => console.log(m.text()))
await p.evaluate((tex) => {
  const vs = "#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }"
  const cv = document.createElement("canvas")
  const g = cv.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false })
  g.getExtension("EXT_color_buffer_float"); g.getExtension("EXT_float_blend")
  const prog = (fs) => { const pr = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const sh = g.createShader(t); g.shaderSource(sh, s); g.compileShader(sh); if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(sh).slice(0, 900)); g.attachShader(pr, sh) } g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(pr)); return pr }
  const texs = Promise.all(tex.map(async (src) => { const im = new Image(); im.src = src; await im.decode(); const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.SRGB8_ALPHA8, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t }))
  const show = prog(`#version 300 es
precision highp float; uniform sampler2D a; uniform float n; uniform bool raw; out vec4 o;
// film curve (ACES fit) with a little extra saturation
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec3 c=texelFetch(a,ivec2(gl_FragCoord.xy),0).rgb/n; if(!raw){ vec3 gl=vec3(0); float w=0.; vec2 s=1./vec2(textureSize(a,0)); for(int i=0;i<90;i++){ float r=sqrt(float(i)+.5)*.0062, t=float(i)*2.39996; vec2 d=r*vec2(cos(t),sin(t))*vec2(s.x/s.y,1.); vec3 q=texture(a,gl_FragCoord.xy*s+d).rgb/n; float k=exp(-r*r*700.); gl+=max(q-1.6,0.)*k; w+=k; } c+=gl/w*.55;
  c*=.82; float l=dot(c,vec3(.25,.6,.15)); c=max(mix(vec3(l),c,1.12),0.); c=aces(c); c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); } o=vec4(c,1.); }`)
  window.shoot = async (fs, w, h, spp, tall) => {
    const T = await texs, pr = prog(fs); cv.width = w; cv.height = h
    const acc = g.createTexture(); g.activeTexture(g.TEXTURE5); g.bindTexture(g.TEXTURE_2D, acc); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, w, h); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST)
    const fb = g.createFramebuffer()
    const run = async (mode, n) => {
      g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, acc, 0); g.viewport(0, 0, w, h); g.disable(g.SCISSOR_TEST); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT)
      g.useProgram(pr); const U = (n) => g.getUniformLocation(pr, n); g.uniform2f(U("uRes"), w, h); g.uniform2f(U("uJit"), 0, 0); g.uniform1i(U("uMode"), mode); g.uniform1i(U("uTall"), tall ? 1 : 0)
      T.forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(U("uC" + i), i) })
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.enable(g.SCISSOR_TEST); const S = 270
      for (let f = 0; f < n; f++) { g.uniform1i(U("uFrame"), f); for (let y = 0; y < h; y += S) for (let x = 0; x < w; x += S) { g.scissor(x, y, S, S); g.drawArrays(g.TRIANGLES, 0, 3) } g.finish(); g.readPixels(0, 0, 1, 1, g.RGBA, g.FLOAT, new Float32Array(4)); if (f % 8 === 7) await new Promise((r) => setTimeout(r)) }
      g.disable(g.BLEND); g.disable(g.SCISSOR_TEST); g.bindFramebuffer(g.FRAMEBUFFER, null); g.useProgram(show); g.uniform1i(g.getUniformLocation(show, "a"), 5); g.uniform1f(g.getUniformLocation(show, "n"), n); g.uniform1i(g.getUniformLocation(show, "raw"), mode); g.drawArrays(g.TRIANGLES, 0, 3)
      return cv.toDataURL("image/png")
    }
    const c = await run(0, spp), a = await run(1, 1); g.deleteTexture(acc); g.deleteFramebuffer(fb); g.deleteProgram(pr); return [c, a]
  }
}, tex)
const names = which === "all" ? Object.keys(scenes) : which.split(",")
for (const n of names) for (const s of shape === "both" ? ["wide", "tall"] : [shape]) {
  const [w, h] = (s === "wide" ? [1920, 1080] : [864, 1600]).map((v) => Math.round(v * +scale)), t0 = Date.now()
  try {
    const [c, a] = await p.evaluate(([fs, w, h, spp, tall]) => window.shoot(fs, w, h, spp, tall), [kit + places + scenes[n] + tracer, w, h, +spp, s === "tall"])
    writeFileSync(`${out}/${n}-${s}.png`, Buffer.from(c.split(",")[1], "base64")); writeFileSync(`${out}/${n}-${s}-aux.png`, Buffer.from(a.split(",")[1], "base64"))
    console.log(n, s, `${w}x${h}`, ((Date.now() - t0) / 1000).toFixed(1) + "s")
  } catch (e) { console.log(n, s, "FAILED", e.message.slice(0, 900)) }
}
await b.close()
