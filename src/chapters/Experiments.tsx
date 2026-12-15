import { memo } from "react"
import { territories, type Territory } from "../content"
import Journey from "./Journey"

// each territory is a place you sail into: its name on the water, and a line
const LAND: Record<Territory["prop"], { scene: string; place: string; line: string }> = {
  security: { scene: "security", place: "The Sea Fort", line: "Walls twelve metres high, four watchtowers, and a front gate someone left ajar. Naturally, I’m curious." },
  linux: { scene: "linux", place: "The Shipyard", line: "You don’t really know a ship until you’ve seen her ribs. Same goes for an operating system." },
  robotics: { scene: "robotics", place: "The Work Rig", line: "Two arms, one shift, no lunch break. Occasionally they do what I meant." },
  ai: { scene: "ai", place: "The Thinking Grove", line: "Ask it a question and the lights come on. Working out why is the interesting part." },
  aerospace: { scene: "aerospace", place: "The Launch Key", line: "The only island here trying to leave. Countdown paused, pending one more test." },
  experiments: { scene: "lab", place: "The Glass Laboratory", line: "One dome grows things, one burns things, and one hums. Nobody has labelled the hum." },
}

const beat = (n: number) => ({ "--d": n }) as React.CSSProperties

/** EXPERIMENTS: one chapter. Night falls, and the chart runs out. */
function Experiments() {
  return (
    <Journey
      id="experiments"
      labelledBy="exp-title"
      className="experiments"
      pace={0.38}
      stops={territories.map((t, i) => {
        const l = LAND[t.prop]
        const field = t.title === "AI" ? "AI" : t.title.charAt(0) + t.title.slice(1).toLowerCase()
        return {
          id: `x-${l.scene}`,
          scene: l.scene,
          label: field,
          content: (
            <div className="wrap wild">
              {i === 0 && (
                <header>
                  <p className="eyebrow beat">Experiments</p>
                  <h2 className="h2 beat beat-title" id="exp-title" style={beat(1)}>Off the edge of the chart.</h2>
                </header>
              )}
              <article className="wild-copy">
                <p className="wild-place beat" style={beat(2)}>{l.place}</p>
                <h3 className="wild-q beat beat-title" style={beat(3)}>{t.subtitle}</h3>
                <p className="wild-line beat" style={beat(4)}>{l.line}</p>
              </article>
            </div>
          ),
        }
      })}
    />
  )
}

export default memo(Experiments)
