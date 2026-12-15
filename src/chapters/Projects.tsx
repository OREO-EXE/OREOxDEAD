import { memo, useEffect, useRef, useState } from "react"
import { projects, repoPath, type Project } from "../content"
import { useScrollDriver } from "../motion"
import { locate } from "../world/Stage"
import Journey, { type Stop } from "./Journey"

// where each project's island sits in the aerial render (wide, tall), and
// which side of its own scene is open water for the text
const COURSE: Record<Project["art"], { wide: [number, number]; tall: [number, number]; side: "l" | "r"; isle: string }> = {
  odin: { wide: [0.185, 0.34], tall: [0.27, 0.59], side: "r", isle: "The Archive" },
  tekmerion: { wide: [0.412, 0.29], tall: [0.7, 0.46], side: "l", isle: "The Citadel" },
  apkxdead: { wide: [0.608, 0.42], tall: [0.32, 0.38], side: "r", isle: "The Containment" },
  rigel: { wide: [0.768, 0.27], tall: [0.65, 0.31], side: "l", isle: "The Six Beacons" },
}
const beat = (n: number) => ({ "--d": n }) as React.CSSProperties

/** PROJECTS: one chapter. The sea chart, then down to each island on it. */
function Projects() {
  const pins = useRef<HTMLElement>(null)
  // small screens show the island first and keep its log one tap away
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const el = document.getElementById("work")
    const close = () => setOpen(false)
    el?.addEventListener("step", close)
    return () => el?.removeEventListener("step", close)
  }, [])

  // the pins stay on their islands while the stage's camera drifts
  useScrollDriver({
    frame() {
      const el = pins.current
      if (!el) return
      const tall = innerWidth / innerHeight < 0.8
      for (const a of el.children as unknown as HTMLElement[]) {
        const c = COURSE[a.dataset.art as Project["art"]]
        const at = locate("chart", ...(tall ? c.tall : c.wide))
        if (!at) return
        a.style.transform = `translate3d(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px,0)`
      }
    },
  })

  const chart: Stop = {
    id: "p-chart",
    scene: "chart",
    label: "The chart",
    content: (
      <>
        <header className="wrap chart-head">
          <p className="eyebrow beat">Expeditions</p>
          <h2 className="h2 beat beat-title" id="work-title" style={beat(1)}>Four islands, charted the hard way.</h2>
        </header>
        <nav className="pins" ref={pins} aria-label="Projects on the chart">
          {projects.map((p, i) => (
            <div key={p.art} className="pin" data-art={p.art}>
              <div className="beat beat-pin" style={beat(i + 3)}>
                <a href={`#p-${p.art}`}>
                  <b>{p.title}</b>
                  <small>{COURSE[p.art].isle}</small>
                </a>
              </div>
            </div>
          ))}
        </nav>
      </>
    ),
  }

  const isles = projects.map((p): Stop => {
    const { side, isle } = COURSE[p.art]
    return {
      id: `p-${p.art}`,
      scene: p.art,
      label: p.title,
      content: (
        <article className={`wrap isle isle-${side}`} aria-labelledby={`t-${p.art}`}>
          <p className="eyebrow beat">{isle}</p>
          <h3 className="isle-title beat beat-title" id={`t-${p.art}`} style={beat(1)}>{p.title}</h3>
          <p className="isle-hook beat" style={beat(2)}>{p.hook}</p>
          <div className="isle-more" id={`log-${p.art}`}>
            <p className="isle-desc beat" style={beat(3)}>{p.description}</p>
            <ol className="isle-flow" aria-label={`How ${p.title} works`}>
              {p.flow.map((s, i) => (
                <li key={s} className="beat" style={beat(4 + i * 0.7)}>{s}</li>
              ))}
            </ol>
            <p className="isle-stack beat" style={beat(7)}>
              <span className="sr-only">Built with </span>
              {p.stack.join(", ")}
            </p>
          </div>
          <div className="isle-go beat" style={beat(5)}>
            <button type="button" className="btn btn-ghost isle-log" aria-expanded={open} aria-controls={`log-${p.art}`} onClick={() => setOpen((o) => !o)}>
              {open ? "Back to the view" : "Read the log"}
            </button>
            <a className="btn btn-primary" href={`https://github.com/${repoPath(p.link)}`}>
              <span>
                <span className="isle-long">Explore {p.title} on </span>GitHub
              </span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </article>
      ),
    }
  })

  return <Journey id="work" labelledBy="work-title" className={`projects ${open ? "is-open" : ""}`} pace={0.6} stops={[chart, ...isles]} />
}

export default memo(Projects)
