import { useEffect, useRef } from "react"
import { docTop, prefersReducedMotion, useScrollDriver } from "../motion"

/*
 * THE STAGE: one fixed canvas behind the whole page, and the one clock that
 * moves everything tied to scroll.
 *
 *   data-scene="name"        a chapter that is one place
 *   data-steps="a,b,c"       a pinned chapter that travels through several
 *                            (see chapters/Journey.tsx)
 *
 * Between chapters, the next place rises behind a waterline that tracks the
 * real boundary in the document. Inside a pinned chapter, crossing a step
 * starts one timed passage: the camera pushes on through sea mist and the
 * next place opens behind it, while CSS swaps the words on the same cue. The
 * cue has hysteresis, so resting on a boundary can never flicker.
 *
 * Each place is a path-traced still (tools/world) plus a small data map:
 * R nearness, G open water, B lamps. The shader uses it for camera parallax,
 * moving water, drifting sky and lamps that breathe.
 *
 * Scrolling paints inside the shared scroll frame (motion.ts), so scenery and
 * text are never a frame apart. Idle life runs at 30fps and stops with the
 * tab. Textures decode off the main thread and upload in strips. Nothing here
 * touches React state.
 */

const files = import.meta.glob<string>("../assets/world/*.webp", { eager: true, query: "?url", import: "default" })
export const sceneUrl = (name: string, shape = "wide", aux = false) => files[`../assets/world/${name}-${shape}${aux ? "-aux" : ""}.webp`]

// shown for the moment before a place has loaded
const TONE: Record<string, [number, number, number]> = {
  hero: [0.1, 0.4, 0.78], deck: [0.2, 0.5, 0.82], chart: [0.08, 0.34, 0.6], odin: [0.12, 0.45, 0.8], tekmerion: [0.12, 0.45, 0.8],
  apkxdead: [0.08, 0.16, 0.36], rigel: [0.1, 0.16, 0.42], security: [0.11, 0.13, 0.36], route: [0.2, 0.32, 0.56], harbour: [0.12, 0.35, 0.7], cove: [0.12, 0.45, 0.8], workshop: [0.1, 0.05, 0.03],
}
const NIGHT: [number, number, number] = [0.02, 0.1, 0.26]

/*
 * The night-blue shade that keeps words readable, on the side they are on.
 * Drawn in the shader, not as CSS layers: full-screen CSS masks were the main
 * cause of dropped frames, and here the shade follows the waterline exactly.
 * [direction x, y, from, to, strength]; `late` deepens as the words arrive.
 */
type Shade = { d: [number, number, number, number]; k: number; late?: boolean }
const LEFT: Shade = { d: [-1, 0, 0.34, 0.68], k: 0.82 }
const RIGHT: Shade = { d: [1, 0, 0.34, 0.64], k: 0.82 }
const ALL: Shade["d"] = [0, 0, -2, -1]
const WIDE: Record<string, Shade> = {
  hero: { d: [-1, 0, 0.36, 1], k: 0.5 }, deck: { d: [1, 0, 0.24, 0.48], k: 0.82 }, chart: { d: [0, -1, 0.46, 1], k: 0.78 },
  odin: RIGHT, apkxdead: RIGHT, workshop: { d: [1, 0, 0.3, 0.54], k: 0.9 }, route: { d: ALL, k: 0.44 }, harbour: { d: ALL, k: 0.54 }, cove: { d: [0, 1, 0.45, 1], k: 0.42 },
}
const LOW: Shade = { d: [0, -1, 0.42, 0.72], k: 0.9 }
const SMALL: Record<string, Shade> = {
  hero: { d: [0, 1, 0.46, 0.8], k: 0.45 }, chart: { d: [0, 1, 0.7, 0.95], k: 0.6 }, cove: { d: [0, 1, 0.5, 1], k: 0.4 },
  deck: { d: ALL, k: 0.84, late: true }, workshop: { d: ALL, k: 0.86, late: true }, route: { d: ALL, k: 0.56 }, harbour: { d: ALL, k: 0.5 },
}
const ALLOFF: Shade = { d: ALL, k: 0 }
const NAVY = [0.016, 0.078, 0.227], UMBER = [0.063, 0.031, 0.024]

const VERT = `attribute vec2 p; varying vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`
const FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D uA,uAx,uB,uBx,uP,uPx;
uniform vec3 uToneA,uToneB,uToneP;
uniform vec4 uDA,uDB,uDP,uSA,uSB,uSP; // shade: direction + range, colour + strength
uniform vec2 uRes,uPtr;
uniform float uT,uLine,uInA,uInB,uInP,uPA,uPB,uPP,uZA,uZP,uMix,uImg,uLive;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
// object-fit: cover, with a slow push-in as you pass through
vec2 fit(vec2 s,float p,float z){ float a=uRes.x/uRes.y; vec2 k=a>uImg?vec2(1.,uImg/a):vec2(a/uImg,1.); return (s-.5)*k/((1.07+.07*p)*z)+.5+vec2(0.,(p-.5)*.02); }
vec3 shade(vec3 c,vec4 d,vec4 s){ return mix(c,s.rgb,s.a*smoothstep(d.z,d.w,dot(v-.5,d.xy)+.5)); }
vec3 place(sampler2D c,sampler2D x,vec2 s,float p,float z,vec3 tone,float in_){
  if(in_<=0.) return tone*(.75+.4*s.y);
  // the camera rides the ship: a slow sway, plus the pointer
  vec2 b=fit(s,p,z), o=(uPtr*vec2(.014,.008)+vec2(sin(uT*.31)*.005,sin(uT*.47)*.004+(.5-p)*.03))*uLive, u=b;
  for(int i=0;i<4;i++) u=b+o*(texture2D(x,u).r-.28);
  vec4 d=texture2D(x,u);
  if(d.g>.5){ // open water: ripples shrink toward the horizon, highlights twinkle
    float q=d.r+.04; vec2 w=vec2(u.x*26./q,u.y*95./q);
    vec2 r=vec2(n(w*.5+vec2(uT*.5,uT*.9))-.5,n(w*.5+vec2(-uT*.4,uT*.7)+9.)-.5)*vec2(.011,.0055)*min(q*1.5,1.)*uLive;
    vec2 u2=u+r; if(texture2D(x,u2).g>.6) u=u2;
    vec3 k=texture2D(c,u).rgb; float l=dot(k,vec3(.3,.6,.1));
    k+=k*smoothstep(.45,.95,l)*(n(w*.9+uT*1.6)-.45)*.5*uLive; return mix(tone,k,in_);
  }
  if(d.r<.012&&d.b<.2){ vec2 u2=u+vec2(sin(uT*.045)*.007*uLive,0.); if(texture2D(x,u2).r<.012) u=u2; }
  vec3 k=texture2D(c,u).rgb; k*=1.+d.b*.12*sin(uT*2.3+u.x*40.)*uLive;
  return mix(tone,k,in_);
}
void main(){
  float e=uLine;
  if(uLine>0.) e+=smoothstep(0.,.05,uLine)*smoothstep(1.,.95,uLine)*(sin(v.x*7.+uT*.9)*.008+sin(v.x*17.-uT*1.3)*.004+(n(vec2(v.x*30.,uT*.8))-.5)*.006);
  float d=e-v.y; vec3 c;
  if(d>0.){ // below the waterline: the next place
    c=shade(place(uB,uBx,v+vec2((n(vec2(v.x*18.,v.y*18.-uT))-.5)*.03*exp(-d*28.),0.),uPB,1.,uToneB,uInB),uDB,uSB);
    c=mix(c,vec3(.75,.95,1.),.55*exp(-d*90.)); c=mix(c,vec3(1.),smoothstep(.0065,.0,d)*.9);
  } else {
    if(uMix<1.){ // a passage: the far distance opens first, mist covers the seam
      c=shade(place(uP,uPx,v,uPP,uZP,uToneP,uInP),uDP,uSP); float g=n(v*vec2(3.,5.)+vec2(uT*.1,0.)), k=smoothstep(0.,.5,uMix*1.5-g*.6-length(v-vec2(.5,.55))*.3);
      if(k>0.) c=mix(c,shade(place(uA,uAx,v,uPA,uZA,uToneA,uInA),uDA,uSA),k);
      float f=sin(uMix*3.1416); c=mix(c,mix(uToneP,uToneA,uMix)*1.5+.08,f*f*.5*(.35+.65*n(v*vec2(4.,7.)-vec2(uT*.3,uMix*2.))));
    } else c=shade(place(uA,uAx,v,uPA,1.,uToneA,uInA),uDA,uSA);
    c*=1.-.28*exp(d*26.)*step(-.1,uLine); }
  vec2 q=v-.5; c*=1.-.32*dot(q,q);
  gl_FragColor=vec4(c,1.);
}`

type Block = {
  el: HTMLElement
  names: string[]
  top: number
  h: number
  at: number
  prev: string
  dir: number
  t0: number
  live: boolean
  panels: HTMLElement[]
  stops: HTMLElement[]
  mark: HTMLElement | null
  run: number
}
type Tex = { c: WebGLTexture; x: WebGLTexture; at: number } | "loading" | "failed"

const PASSAGE = 950 // ms; the words use the same beat (journey.css)
const view = { blocks: [] as Block[], i: 0, vw: 1, vh: 1, img: 16 / 9, y: 0 }
const eased = new Map<string, number>()
const name = (b: Block) => b.names[b.at]
const local = (b: Block) => (b.names.length > 1 ? Math.min(b.names.length - 1, Math.max(0, ((view.y - b.top) / Math.max(1, b.h - view.vh)) * (b.names.length - 1))) : 0)
/** how far through a place the camera is, 0..1 */
const through = (b: Block, i: number) => Math.min(1, Math.max(0, b.names.length > 1 ? 0.5 + (local(b) - i) * 0.5 : (view.y - b.top + view.vh) / (b.h + view.vh)))

/** Where a point of a place (0..1 from its top left) sits in its chapter's pinned view */
export function locate(scene: string, u: number, v: number) {
  const b = view.blocks.find((x) => x.names.includes(scene))
  if (!b) return null
  const p = eased.get(scene) ?? through(b, b.names.indexOf(scene))
  const a = view.vw / view.vh
  const kx = a > view.img ? 1 : a / view.img
  const ky = a > view.img ? view.img / a : 1
  const z = 1.07 + 0.07 * p
  const held = Math.min(Math.max(view.y, b.top), b.top + b.h - view.vh)
  return { x: (((u - 0.5) * z) / kx + 0.5) * view.vw, y: (((v - 0.5 + (p - 0.5) * 0.02) * z) / ky + 0.5) * view.vh + view.y - held }
}

/** Put a pinned chapter on a step: words, rail and scenery take the same cue */
function cue(b: Block, at: number, now: number) {
  if (at !== b.at) {
    b.prev = name(b)
    b.dir = at > b.at ? 1 : -1
    b.at = at
    b.t0 = now
    b.el.dispatchEvent(new Event("step"))
  }
  b.panels.forEach((p, i) => p.classList.toggle("is-on", b.live && i === at))
  b.stops.forEach((s, i) => (i === at ? s.setAttribute("aria-current", "step") : s.removeAttribute("aria-current")))
}

export default function Stage() {
  const ref = useRef<HTMLCanvasElement>(null)
  const back = useRef<HTMLDivElement>(null)
  const api = useRef<{ paint: (now: number) => void; size: () => void } | null>(null)

  useScrollDriver({
    measure() {
      view.vw = innerWidth
      view.vh = ref.current?.parentElement?.offsetHeight || innerHeight
      const old = new Map(view.blocks.map((b) => [b.el, b]))
      view.blocks = Array.from(document.querySelectorAll<HTMLElement>("[data-scene],[data-steps]")).map((el) => {
        const o = old.get(el)
        const mark = el.querySelector<HTMLElement>("[data-mark]")
        return {
          at: 0, prev: "", dir: 1, t0: -1e9, live: false, ...o,
          el, mark,
          names: (el.dataset.steps ?? el.dataset.scene!).split(","),
          top: docTop(el),
          h: el.offsetHeight,
          panels: Array.from(el.querySelectorAll<HTMLElement>("[data-panel]")),
          stops: Array.from(el.querySelectorAll<HTMLElement>("[data-stop]")),
          run: mark?.parentElement?.offsetWidth ?? 0,
        }
      })
      api.current?.size()
    },
    frame(y) {
      const b = view.blocks
      const now = performance.now()
      view.y = y
      let i = 0
      while (i < b.length - 1 && y >= b[i + 1].top) i++
      view.i = i
      for (const c of b) {
        if (c.names.length < 2) continue
        const l = local(c)
        const arrived = !c.live && y + view.vh * 0.5 > c.top
        if (arrived) c.live = true
        // hysteresis: leave a step only once clearly past the halfway mark
        if (arrived || Math.abs(l - c.at) > 0.56) cue(c, Math.abs(l - c.at) > 0.56 ? Math.round(l) : c.at, now)
        if (c.mark) c.mark.style.transform = `translate3d(${((l / (c.names.length - 1)) * c.run).toFixed(1)}px,0,0)`
      }
      api.current?.paint(now)
    },
  })

  // tabbing to something on another step takes you there
  useEffect(() => {
    const onFocus = (e: FocusEvent) => {
      const p = (e.target as Element).closest<HTMLElement>("[data-panel]")
      const b = p && view.blocks.find((x) => x.panels.includes(p))
      if (!p || !b) return
      const i = b.panels.indexOf(p)
      if (i !== b.at) scrollTo({ top: b.top + (i / (b.names.length - 1)) * (b.h - view.vh), behavior: "instant" })
    }
    document.addEventListener("focusin", onFocus)
    return () => document.removeEventListener("focusin", onFocus)
  }, [])

  useEffect(() => {
    const cv = ref.current!
    const still = prefersReducedMotion()
    const shape = () => (innerWidth / innerHeight < 0.8 ? "tall" : "wide")
    let kind = shape()
    view.img = kind === "tall" ? 864 / 1600 : 1920 / 1080

    const plain = () => {
      // no WebGL: the same stills, cut instead of animated
      let shown = ""
      const paint = () => {
        const b = view.blocks[view.i]
        if (!b || name(b) === shown || !back.current) return
        shown = name(b)
        back.current.style.backgroundImage = `url(${sceneUrl(shown, kind)})`
      }
      api.current = { paint, size: paint }
      paint()
    }
    const gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" })
    if (!gl) {
      cv.style.display = "none"
      plain()
      return
    }
    const prog = gl.createProgram()!
    for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const sh = gl.createShader(t)!
      gl.shaderSource(sh, s)
      gl.compileShader(sh)
      gl.attachShader(prog, sh)
    }
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      cv.style.display = "none"
      plain()
      return
    }
    gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.bindAttribLocation(prog, 0, "p")
    gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 2, gl.FLOAT, false, 0, 0)
    const U = Object.fromEntries(["uA", "uAx", "uB", "uBx", "uP", "uPx", "uToneA", "uToneB", "uToneP", "uRes", "uPtr", "uT", "uLine", "uInA", "uInB", "uInP", "uPA", "uPB", "uPP", "uZA", "uZP", "uDA", "uDB", "uDP", "uSA", "uSB", "uSP", "uMix", "uImg", "uLive"].map((k) => [k, gl.getUniformLocation(prog, k)]))
    ;["uA", "uAx", "uB", "uBx", "uP", "uPx"].forEach((k, i) => gl.uniform1i(U[k], i))

    let dead = false
    const tex = new Map<string, Tex>()
    const beat = () => new Promise<void>((r) => requestAnimationFrame(() => r()))
    let lane = Promise.resolve() // one strip per frame, one texture at a time
    const upload = async (url: string) => {
      const blob = await (await fetch(url)).blob()
      const bmp = await createImageBitmap(blob, { imageOrientation: "flipY", colorSpaceConversion: "none", premultiplyAlpha: "none" })
      const { width: w, height: h } = bmp
      const n = Math.ceil(h / 180)
      const strips = await Promise.all(Array.from({ length: n }, (_, i) => createImageBitmap(bmp, 0, i * 180, w, Math.min(180, h - i * 180))))
      bmp.close()
      const t = gl.createTexture()!
      const turn = lane.then(async () => {
        for (let i = 0; i < n; i++) {
          if (i) await beat()
          if (dead) return
          gl.activeTexture(gl.TEXTURE7)
          gl.bindTexture(gl.TEXTURE_2D, t)
          if (!i) {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, w, h, 0, gl.RGB, gl.UNSIGNED_BYTE, null)
            for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
          }
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, i * 180, gl.RGB, gl.UNSIGNED_BYTE, strips[i])
          strips[i].close()
        }
      })
      lane = turn.catch(() => {})
      await turn
      if (dead) throw new Error("gone")
      return t
    }
    const want = (n: string) => {
      const key = `${n}-${kind}`
      if (tex.has(key)) return
      tex.set(key, "loading")
      Promise.all([upload(sceneUrl(n, kind)), upload(sceneUrl(n, kind, true))]).then(
        ([c, x]) => {
          tex.set(key, { c, x, at: performance.now() })
          if (still) paint(performance.now())
        },
        () => tex.set(key, "failed"),
      )
    }
    // keep the next places ready, let distant ones go
    let last = ""
    const tend = () => {
      const b = view.blocks
      if (!b.length) return
      const here = `${view.i}/${b[view.i].at}/${kind}`
      if (here === last) return
      last = here
      const all = b.flatMap((x, i) => x.names.map((n, j) => ({ n, on: i === view.i && j === x.at })))
      const k = all.findIndex((x) => x.on)
      for (const d of [0, 1, -1, 2, 3]) if (all[k + d]) want(all[k + d].n)
      const keep = new Set(all.slice(Math.max(0, k - 4), k + 7).map((x) => `${x.n}-${kind}`))
      for (const [key, t] of tex) if (!keep.has(key) && typeof t === "object") {
        gl.deleteTexture(t.c)
        gl.deleteTexture(t.x)
        tex.delete(key)
      }
    }
    let px = 0, py = 0, tx = 0, ty = 0
    let busy = false // something is still easing: keep painting every frame
    const bind = (slot: 0 | 1 | 2, b: Block | undefined, n: string | undefined, target: number, now: number) => {
      const s = "ABP"[slot]
      const t = n ? tex.get(`${n}-${kind}`) : undefined
      const ok = typeof t === "object"
      if (ok) {
        gl.activeTexture(gl.TEXTURE0 + slot * 2)
        gl.bindTexture(gl.TEXTURE_2D, t.c)
        gl.activeTexture(gl.TEXTURE1 + slot * 2)
        gl.bindTexture(gl.TEXTURE_2D, t.x)
      }
      let p = 0.5
      if (n && !still) {
        // ease the camera so stepped wheel input reads as one glide
        const was = eased.get(n) ?? target
        p = was + (target - was) * 0.16
        if (Math.abs(target - p) < 0.0004) p = target
        else busy = true
        eased.set(n, p)
      }
      const fade = ok ? (still ? 1 : Math.min(1, (now - t.at) / 500 + 0.01)) : 0
      if (ok && fade < 1) busy = true
      gl.uniform1f(U[`uIn${s}`], fade)
      gl.uniform3fv(U[`uTone${s}`], (n && TONE[n]) || NIGHT)
      gl.uniform1f(U[`uP${s}`], p)
      const small = view.vw < 900 || (b && b.names.length > 1 && view.vh < 700)
      const sh = n ? ((small ? SMALL[n] ?? LOW : WIDE[n] ?? LEFT)) : ALLOFF
      const open = b?.el.classList.contains("is-open") && n !== "chart"
      const goal = open ? 0.92 : sh.late ? sh.k * Math.min(1, Math.max(0.15, (p - 0.27) / 0.13)) : sh.k
      let k = still ? goal : eased.get(`k-${n}`) ?? goal
      if (Math.abs(goal - k) > 0.004) {
        k += (goal - k) * 0.18
        busy = true
      }
      eased.set(`k-${n}`, k)
      gl.uniform4fv(U[`uD${s}`], open ? ALL : sh.d)
      gl.uniform4f(U[`uS${s}`], ...((n === "workshop" ? UMBER : NAVY) as [number, number, number]), k)
      return ok
    }
    let drawn = 0
    const paint = (now: number) => {
      const b = view.blocks, a = b[view.i], z = b[view.i + 1]
      if (!a) return
      drawn = now
      busy = false
      tend()
      px += (tx - px) * 0.07
      py += (ty - py) * 0.07
      const ready = bind(0, a, name(a), through(a, a.at), now)
      if (z) bind(1, z, name(z), through(z, z.at), now)
      // hold the passage until the place it leads to has arrived
      if (!ready && a.prev && now - a.t0 < 1500) a.t0 = Math.max(a.t0, now - 60)
      const t = still || !a.prev ? 1 : Math.min(1, Math.max(0, (now - a.t0) / PASSAGE))
      if (t < 1) {
        busy = true
        bind(2, a, a.prev, eased.get(a.prev) ?? 0.5, now)
        const out = t * t, in_ = (1 - t) ** 3
        gl.uniform1f(U.uZP, a.dir > 0 ? 1 + out * 0.32 : 1 + out * 0.04)
        gl.uniform1f(U.uZA, a.dir > 0 ? 1 + in_ * 0.06 : 1 + in_ * 0.28)
      }
      gl.uniform1f(U.uMix, t < 1 ? t * t * (3 - 2 * t) : 1)
      const line = z ? (view.y + view.vh - z.top) / view.vh : -1
      gl.uniform1f(U.uLine, line <= 0 ? -1 : line)
      gl.uniform2f(U.uRes, cv.width, cv.height)
      gl.uniform2f(U.uPtr, px, py)
      gl.uniform1f(U.uT, (now / 1000) % 3600)
      gl.uniform1f(U.uImg, view.img)
      gl.uniform1f(U.uLive, still ? 0 : 1)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    const size = () => {
      const k = shape()
      if (k !== kind) {
        kind = k
        view.img = k === "tall" ? 864 / 1600 : 1920 / 1080
      }
      const r = Math.min(devicePixelRatio || 1, 1.5, 1920 / view.vw)
      const w = Math.round(view.vw * r), h = Math.round(view.vh * r)
      if (cv.width !== w || cv.height !== h) {
        cv.width = w
        cv.height = h
        gl.viewport(0, 0, w, h)
      }
    }
    api.current = { paint, size }
    size()
    paint(performance.now())
    let raf = 0
    const loop = () => {
      raf = requestAnimationFrame(loop)
      // the scroll frame may already have painted this one
      const gap = performance.now() - drawn
      if (gap < (busy || Math.abs(tx - px) + Math.abs(ty - py) > 0.01 ? 8 : 30)) return
      paint(performance.now())
    }
    if (!still) raf = requestAnimationFrame(loop)
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || still) return
      tx = (e.clientX / innerWidth) * 2 - 1
      ty = 1 - (e.clientY / innerHeight) * 2
    }
    const lost = () => {
      cancelAnimationFrame(raf)
      cv.style.display = "none"
      plain()
    }
    addEventListener("pointermove", move, { passive: true })
    cv.addEventListener("webglcontextlost", lost)
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      removeEventListener("pointermove", move)
      cv.removeEventListener("webglcontextlost", lost)
      api.current = null
      for (const t of tex.values()) if (typeof t === "object") {
        gl.deleteTexture(t.c)
        gl.deleteTexture(t.x)
      }
      gl.deleteProgram(prog)
    }
  }, [])

  return (
    <div className="stage" aria-hidden="true">
      <div className="stage-plain" ref={back} />
      <canvas ref={ref} />
    </div>
  )
}
