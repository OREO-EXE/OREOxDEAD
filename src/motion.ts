/**
 * Motion engine for the voyage.
 *
 * Performance rules this file exists to enforce:
 *  - Nothing reads layout while scrolling. Geometry is measured once, and again
 *    only when the page resizes; every frame is pure arithmetic on scrollY.
 *  - Every frame writes transforms (and the odd opacity) on a handful of
 *    elements, never CSS variables on big subtrees, never width/height/top.
 *  - Chapters that are off-screen pause their ambient animations entirely.
 *  - Scroll never touches React state.
 *
 * Reveals are one-shot: an IntersectionObserver adds `is-visible`, and the
 * CSS for each `data-reveal` variant decides how that element arrives.
 */
import { useEffect } from "react"

export interface Driver {
  /** read layout here; runs on start, on resize and when the page reflows */
  measure?: () => void
  /** pure math + transform writes; runs once per frame while scrolling */
  frame: (y: number) => void
}

const drivers = new Set<Driver>()
let schedule: (remeasure?: boolean) => void = () => {}

export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))

/** px per rem, refreshed on every measure pass */
export let REM = 16

/** Document-space top of an element (only call inside `measure`) */
export const docTop = (el: Element) => el.getBoundingClientRect().top + scrollY

export function useScrollDriver(driver: Driver, deps: unknown[] = []) {
  useEffect(() => {
    drivers.add(driver)
    schedule(true)
    return () => {
      drivers.delete(driver)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

/** Call `fn` once, the first time `el` scrolls into view */
export function onceVisible(el: Element, fn: () => void, threshold = 0.35) {
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect()
        fn()
      }
    },
    { threshold },
  )
  io.observe(el)
  return () => io.disconnect()
}

/*
 * Declarative parallax: any element with data-parallax gets a transform
 * from its chapter's progress t (0 when the chapter is centred in the
 * viewport, +1 one screen further down the page, -1 one screen before).
 *   data-px / data-py   translate, in rem per unit of t
 *   data-pr             rotate, deg per unit of t
 *   data-ps             scale added per unit of t
 *   data-pfade          opacity lost per unit of t (t > 0 only)
 *   data-pmode="out"    only react once the chapter is leaving (t > 0)
 *   data-pmode="clamp"  limit t to ±0.5
 * Parallax runs on wide screens only and never with reduced motion.
 */
interface Layer {
  el: HTMLElement
  x: number
  y: number
  r: number
  s: number
  fade: number
  mode: string
  last: string
}

function readLayer(el: HTMLElement): Layer {
  const n = (k: string) => Number(el.dataset[k] ?? 0)
  return {
    el,
    x: n("px"),
    y: n("py"),
    r: n("pr"),
    s: n("ps"),
    fade: n("pfade"),
    mode: el.dataset.pmode ?? "",
    last: "",
  }
}

interface SceneState {
  top: number
  h: number
  on: boolean
  layers: Layer[]
}

/** Start the world: reveals, chapter tracking, ambient pausing, scroll loop */
export function startWorld(onChapter: (id: string) => void) {
  const reduced = prefersReducedMotion()
  const reveals = document.querySelectorAll("[data-reveal]")
  // with reduced motion nothing is ever hidden, so there is nothing to reveal
  if (!reduced) reveals.forEach((el) => el.classList.add("reveal-ready"))
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add("is-visible")
        revealObserver.unobserve(entry.target)
      })
    },
    { threshold: 0.18, rootMargin: "0px 0px -6% 0px" },
  )
  reveals.forEach((el) => revealObserver.observe(el))

  // the chapter crossing the middle of the screen owns the nav
  const chapterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) onChapter(entry.target.id)
      })
    },
    { rootMargin: "-45% 0px -50% 0px" },
  )
  document
    .querySelectorAll("section[id]")
    .forEach((s) => chapterObserver.observe(s))

  // ambient loops (bobbing ships, drifting clouds, waves) only run while
  // their chapter is near the screen
  const sceneState = new Map<HTMLElement, SceneState>()
  document.querySelectorAll<HTMLElement>(".scene").forEach((scene) =>
    sceneState.set(scene, {
      top: 0,
      h: 0,
      // off until the observer says otherwise: layers are only ever positioned
      // for chapters that are actually near the screen
      on: false,
      layers: Array.from(
        scene.querySelectorAll<HTMLElement>("[data-parallax]"),
      ).map(readLayer),
    }),
  )
  const viewObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        const el = e.target as HTMLElement
        el.classList.toggle("is-offstage", !e.isIntersecting)
        const st = sceneState.get(el)
        if (st) st.on = e.isIntersecting
      })
      // a chapter that just came on stage (say, after a jump from the nav)
      // gets positioned now, not on the next scroll event
      schedule()
    },
    { rootMargin: "25% 0px 25% 0px" },
  )
  sceneState.forEach((_, s) => viewObserver.observe(s))

  const routeShip = document.querySelector<HTMLElement>(".nav-route i")
  const nav = document.querySelector(".topnav")
  const wide = matchMedia("(min-width: 1000px)")
  let parallax = false
  let scrollable = 1
  let vh = innerHeight
  let routeW = 0
  let scrolled: boolean | null = null
  let frameId = 0
  let needsMeasure = true

  const measure = () => {
    needsMeasure = false
    REM = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
    vh = innerHeight
    scrollable = Math.max(1, document.documentElement.scrollHeight - vh)
    routeW = routeShip?.parentElement
      ? routeShip.parentElement.clientWidth - routeShip.offsetWidth
      : 0
    parallax = wide.matches && !reduced
    for (const [scene, st] of sceneState) {
      st.top = docTop(scene)
      st.h = scene.offsetHeight
      if (!parallax) {
        for (const l of st.layers) {
          l.el.style.transform = ""
          l.el.style.opacity = ""
          l.last = ""
        }
      }
    }
    drivers.forEach((d) => d.measure?.())
  }

  const tick = () => {
    frameId = 0
    if (needsMeasure) measure()
    const y = scrollY
    if (routeShip) {
      routeShip.style.transform = `translate3d(${((y / scrollable) * routeW).toFixed(1)}px,0,0)`
    }
    const isScrolled = y > 40
    if (isScrolled !== scrolled) {
      scrolled = isScrolled
      nav?.classList.toggle("is-scrolled", isScrolled)
    }
    if (parallax) {
      const mid = y + vh / 2
      for (const st of sceneState.values()) {
        if (!st.on || !st.layers.length) continue
        // clamped: nothing should ever travel further than a screen and a half
        const t0 = clamp((mid - (st.top + st.h / 2)) / vh, -1.5, 1.5)
        for (const l of st.layers) {
          let t = t0
          if (l.mode === "out") t = Math.max(0, t)
          else if (l.mode === "clamp") t = clamp(t, -0.5, 0.5)
          const tf =
            `translate3d(${(l.x * t * REM).toFixed(1)}px,${(l.y * t * REM).toFixed(1)}px,0)` +
            (l.r ? ` rotate(${(l.r * t).toFixed(2)}deg)` : "") +
            (l.s ? ` scale(${(1 + l.s * t).toFixed(4)})` : "")
          if (tf === l.last) continue
          l.last = tf
          l.el.style.transform = tf
          if (l.fade) l.el.style.opacity = `${clamp(1 - l.fade * Math.max(0, t)).toFixed(3)}`
        }
      }
    }
    drivers.forEach((d) => d.frame(y))
  }

  schedule = (remeasure = false) => {
    if (remeasure) needsMeasure = true
    if (!frameId) frameId = requestAnimationFrame(tick)
  }
  const onScroll = () => schedule()
  const onResize = () => schedule(true)
  // late reflows (fonts, images, the voyage sizing itself) re-measure once
  const ro = new ResizeObserver(onResize)
  ro.observe(document.body)
  addEventListener("scroll", onScroll, { passive: true })
  addEventListener("resize", onResize)
  tick()

  return () => {
    revealObserver.disconnect()
    chapterObserver.disconnect()
    viewObserver.disconnect()
    ro.disconnect()
    removeEventListener("scroll", onScroll)
    removeEventListener("resize", onResize)
    cancelAnimationFrame(frameId)
    schedule = () => {}
  }
}
