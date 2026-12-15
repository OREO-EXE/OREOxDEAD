/**
 * Sea sound for the voyage, synthesised with the Web Audio API.
 *
 * - Off by default. Nothing is created, let alone played, until the visitor
 *   turns sound on with the button in the nav.
 * - The choice is remembered in localStorage ("oreo-sound"). If it was on
 *   last time, the button shows "on" and the sea starts on the visitor's
 *   first click or key press (browsers forbid starting audio before that).
 * - No audio files: the ocean, wind and ship's creaks are filtered noise and
 *   oscillators, so there is nothing to download.
 */

const KEY = "oreo-sound"

type Ambience = { ocean: number; wind: number; tone: number; creak: number }

// each chapter sounds like where it is
const AMBIENCE: Record<string, Ambience> = {
  top: { ocean: 0.55, wind: 0.1, tone: 750, creak: 0.6 },
  about: { ocean: 0.7, wind: 0.3, tone: 520, creak: 1 },
  work: { ocean: 0.35, wind: 0.08, tone: 600, creak: 0.3 },
  experiments: { ocean: 0.6, wind: 0.14, tone: 820, creak: 0.6 },
  stack: { ocean: 0.16, wind: 0.02, tone: 320, creak: 1.4 },
  voyage: { ocean: 0.4, wind: 0.05, tone: 440, creak: 0.8 },
  contact: { ocean: 0.45, wind: 0.07, tone: 640, creak: 0.4 },
}

let ctx: AudioContext | null = null
let master: GainNode | null = null
let oceanGain: GainNode | null = null
let windGain: GainNode | null = null
let oceanTone: BiquadFilterNode | null = null
let creakRate = 0.6
let creakTimer = 0
let on = readPref()
const listeners = new Set<(on: boolean) => void>()

function readPref() {
  try {
    return localStorage.getItem(KEY) === "on"
  } catch {
    return false
  }
}

export const soundOn = () => on

export function onSoundChange(fn: (on: boolean) => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

function noise(c: AudioContext, seconds: number, brown: boolean) {
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate)
  const d = buf.getChannelData(0)
  let last = 0
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1
    if (brown) {
      last = (last + 0.02 * w) / 1.02
      d[i] = last * 3.5
    } else d[i] = w
  }
  return buf
}

function loop(c: AudioContext, buf: AudioBuffer) {
  const s = c.createBufferSource()
  s.buffer = buf
  s.loop = true
  s.start()
  return s
}

/** an LFO that sways an AudioParam around its value */
function sway(c: AudioContext, param: AudioParam, rate: number, depth: number) {
  const o = c.createOscillator()
  const g = c.createGain()
  o.frequency.value = rate
  g.gain.value = depth
  o.connect(g).connect(param)
  o.start()
}

function build() {
  const c = new AudioContext()
  ctx = c
  master = c.createGain()
  master.gain.value = 0
  master.connect(c.destination)

  // the sea: brown noise, low-passed, swelling every ~12 seconds
  oceanTone = c.createBiquadFilter()
  oceanTone.type = "lowpass"
  oceanTone.frequency.value = 700
  const swell = c.createGain()
  swell.gain.value = 0.6
  sway(c, swell.gain, 0.085, 0.38)
  oceanGain = c.createGain()
  loop(c, noise(c, 6, true)).connect(oceanTone).connect(swell).connect(oceanGain).connect(master)

  // wind: white noise through a wandering band-pass
  const band = c.createBiquadFilter()
  band.type = "bandpass"
  band.frequency.value = 900
  band.Q.value = 0.7
  sway(c, band.frequency, 0.05, 420)
  windGain = c.createGain()
  loop(c, noise(c, 4, false)).connect(band).connect(windGain).connect(master)

  setAmbience("top", true)
  scheduleCreak()
}

/** the ship's timbers, now and then */
function scheduleCreak() {
  clearTimeout(creakTimer)
  creakTimer = window.setTimeout(
    () => {
      if (on && ctx && ctx.state === "running") creak()
      scheduleCreak()
    },
    (7000 + Math.random() * 9000) / Math.max(0.2, creakRate),
  )
}

function creak() {
  if (!ctx || !master) return
  const c = ctx
  const t = c.currentTime
  const o = c.createOscillator()
  o.type = "sawtooth"
  o.frequency.setValueAtTime(70 + Math.random() * 30, t)
  o.frequency.linearRampToValueAtTime(120 + Math.random() * 60, t + 0.5)
  const f = c.createBiquadFilter()
  f.type = "bandpass"
  f.frequency.value = 420
  f.Q.value = 8
  const g = c.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(0.05, t + 0.12)
  g.gain.linearRampToValueAtTime(0, t + 0.7)
  o.connect(f).connect(g).connect(master)
  o.start(t)
  o.stop(t + 0.75)
}

export function setAmbience(chapter: string, immediate = false) {
  const a = AMBIENCE[chapter] ?? AMBIENCE.top
  creakRate = a.creak
  if (!ctx || !oceanGain || !windGain || !oceanTone) return
  const t = ctx.currentTime
  const ramp = immediate ? 0.01 : 2.5
  oceanGain.gain.setTargetAtTime(a.ocean, t, ramp / 3)
  windGain.gain.setTargetAtTime(a.wind, t, ramp / 3)
  oceanTone.frequency.setTargetAtTime(a.tone, t, ramp / 3)
}

function resumeOnGesture() {
  const go = () => {
    removeEventListener("pointerdown", go)
    removeEventListener("keydown", go)
    if (!on) return
    if (!ctx) build()
    void ctx?.resume()
    fadeMaster(0.55)
  }
  addEventListener("pointerdown", go, { once: true })
  addEventListener("keydown", go, { once: true })
}

function fadeMaster(to: number) {
  if (!ctx || !master) return
  master.gain.cancelScheduledValues(ctx.currentTime)
  master.gain.setTargetAtTime(to, ctx.currentTime, 0.35)
}

/** called from a click: safe to create and resume the context here */
export function setSound(next: boolean) {
  on = next
  try {
    localStorage.setItem(KEY, next ? "on" : "off")
  } catch {
    /* storage blocked: the choice lasts for this visit only */
  }
  if (next) {
    if (!ctx) build()
    void ctx?.resume()
    fadeMaster(0.55)
  } else {
    fadeMaster(0)
    window.setTimeout(() => {
      if (!on) void ctx?.suspend()
    }, 1200)
  }
  listeners.forEach((fn) => fn(on))
}

// a returning visitor who left the sound on gets it back on their first input
if (typeof window !== "undefined" && on) resumeOnGesture()

/* ---------- one-shot effects ---------- */

export type Sfx = "whoosh" | "thunder" | "ring" | "pickup" | "pop"

export function sfx(name: Sfx) {
  if (!on || !ctx || !master || ctx.state !== "running") return
  const c = ctx
  const out = master
  const t = c.currentTime
  const env = (peak: number, attack: number, decay: number) => {
    const g = c.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(peak, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
    g.connect(out)
    return g
  }
  if (name === "whoosh") {
    const s = c.createBufferSource()
    s.buffer = noise(c, 1.2, false)
    const f = c.createBiquadFilter()
    f.type = "bandpass"
    f.Q.value = 1.2
    f.frequency.setValueAtTime(300, t)
    f.frequency.exponentialRampToValueAtTime(1800, t + 0.45)
    f.frequency.exponentialRampToValueAtTime(500, t + 1)
    s.connect(f).connect(env(0.18, 0.3, 0.8))
    s.start(t)
  } else if (name === "thunder") {
    const s = c.createBufferSource()
    s.buffer = noise(c, 3, true)
    const f = c.createBiquadFilter()
    f.type = "lowpass"
    f.frequency.value = 260
    s.connect(f).connect(env(0.9, 0.03, 2.6))
    s.start(t)
  } else if (name === "ring") {
    // "puru puru puru": a trilled tone in three bursts
    for (let k = 0; k < 3; k++) {
      const o = c.createOscillator()
      o.type = "square"
      o.frequency.value = 880
      const trill = c.createGain()
      trill.gain.value = 0
      const lfo = c.createOscillator()
      lfo.type = "square"
      lfo.frequency.value = 18
      const depth = c.createGain()
      depth.gain.value = 0.5
      lfo.connect(depth).connect(trill.gain)
      const g = c.createGain()
      const s0 = t + k * 0.42
      g.gain.setValueAtTime(0, s0)
      g.gain.linearRampToValueAtTime(0.05, s0 + 0.02)
      g.gain.setValueAtTime(0.05, s0 + 0.28)
      g.gain.linearRampToValueAtTime(0, s0 + 0.32)
      o.connect(trill).connect(g).connect(out)
      o.start(s0)
      lfo.start(s0)
      o.stop(s0 + 0.34)
      lfo.stop(s0 + 0.34)
    }
  } else if (name === "pickup") {
    // "gacha": a click and a short clunk
    const s = c.createBufferSource()
    s.buffer = noise(c, 0.2, false)
    const f = c.createBiquadFilter()
    f.type = "highpass"
    f.frequency.value = 1500
    s.connect(f).connect(env(0.25, 0.002, 0.08))
    s.start(t)
    const o = c.createOscillator()
    o.frequency.setValueAtTime(180, t + 0.05)
    o.frequency.exponentialRampToValueAtTime(90, t + 0.2)
    o.connect(env(0.2, 0.06, 0.18))
    o.start(t + 0.05)
    o.stop(t + 0.3)
  } else {
    const o = c.createOscillator()
    o.type = "sine"
    o.frequency.setValueAtTime(520, t)
    o.frequency.exponentialRampToValueAtTime(980, t + 0.08)
    o.connect(env(0.12, 0.005, 0.15))
    o.start(t)
    o.stop(t + 0.2)
  }
}
