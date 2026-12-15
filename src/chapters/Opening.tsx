import { useEffect, useState } from "react"
import cloudBank from "../assets/sky/cloud-bank.webp"
import cloudTowerA from "../assets/sky/cloud-tower-a.webp"
import cloudTowerB from "../assets/sky/cloud-tower-b.webp"
import { prefersReducedMotion } from "../motion"
import { sceneUrl } from "../world/Stage"

/*
 * THE OPENING: a ~10.8s cold open, played in full once per browser session,
 * cut from the site's own places so it is the same world you then scroll.
 *
 *   0.0-3.6  fall through cloud onto the sea at first light, push toward the ship
 *   3.4-6.0  from the sky: the four islands of the chart drift past
 *   5.8-8.6  on deck, looking out over the bow; the title lands
 *   8.6-10.8 clouds close, then part onto the live hero
 *
 * Transform + opacity only, timed in opening.css. A revisit in the same
 * session gets a 1.2s cloud-part; reduced motion gets nothing at all.
 * Skip with the button, a key, a scroll or a tap.
 */

const FULL = 10800
const SHORT = 1200

type Mode = "full" | "short" | "done"

function initialMode(): Mode {
  if (typeof window === "undefined" || prefersReducedMotion()) return "done"
  try {
    const seen = sessionStorage.getItem("oreo-opening-v2") === "1"
    sessionStorage.setItem("oreo-opening-v2", "1")
    return seen ? "short" : "full"
  } catch {
    return "full"
  }
}

export default function Opening() {
  const [mode, setMode] = useState<Mode>(initialMode)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    if (mode === "done") {
      root.classList.remove("is-opening")
      root.classList.add("is-open")
      return
    }
    root.classList.add("is-opening")
    const end = () => {
      setLeaving(true)
      root.classList.remove("is-opening")
      root.classList.add("is-open")
    }
    const t = setTimeout(() => setMode("done"), mode === "full" ? FULL : SHORT)
    // the hero starts arriving while the clouds part
    const t2 = setTimeout(end, mode === "full" ? FULL - 1500 : 200)
    const skip = (e: Event) => {
      if (e.type === "keydown" && (e as KeyboardEvent).key === "Tab") return
      if ((e.target as Element | null)?.closest?.(".op-skip")) return
      setLeaving(true)
      end()
      setTimeout(() => setMode("done"), 500)
    }
    const events = ["wheel", "touchstart", "keydown", "pointerdown"] as const
    const arm = setTimeout(() => events.forEach((ev) => addEventListener(ev, skip, { passive: true, once: true })), 400)
    return () => {
      clearTimeout(t)
      clearTimeout(t2)
      clearTimeout(arm)
      events.forEach((ev) => removeEventListener(ev, skip))
    }
  }, [mode])

  if (mode === "done") return null

  const skipNow = () => {
    setLeaving(true)
    document.documentElement.classList.remove("is-opening")
    document.documentElement.classList.add("is-open")
    setTimeout(() => setMode("done"), 500)
  }

  return (
    <>
    <div className={`op op-${mode} ${leaving ? "is-leaving" : ""}`} aria-hidden="true">
      {mode === "full" && (
        <>
          {["route", "chart", "deck"].map((n, i) => (
            <div className={`op-shot op-s${i + 1}`} key={n}>
              <picture>
                <source media="(max-aspect-ratio: 4/5)" srcSet={sceneUrl(n, "tall")} />
                <img src={sceneUrl(n)} alt="" />
              </picture>
            </div>
          ))}
          <img className="op-bank" src={cloudBank} alt="" />
          <div className="opt-card">
            <p className="opt-word">
              {"OREO.EXE".split("").map((ch, i) => (
                <span key={i} style={{ "--i": i } as React.CSSProperties} className={ch === "." ? "dot" : undefined}>
                  <b>{ch}</b>
                </span>
              ))}
            </p>
            <p className="opt-sub">One engineer. One ship. Questionable decisions.</p>
          </div>
        </>
      )}

      {/* the clouds part onto the hero ---------- */}
      <div className="op-part">
        <img className="opp opp-l" src={cloudTowerA} alt="" />
        <img className="opp opp-r" src={cloudTowerB} alt="" />
        <img className="opp opp-b" src={cloudBank} alt="" />
      </div>

      <div className="op-bars">
        <i />
        <i />
      </div>
    </div>
    {mode === "full" && !leaving && (
      <button type="button" className="op-skip" onClick={skipNow}>
        Skip intro
      </button>
    )}
    </>
  )
}
