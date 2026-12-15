import type { ReactNode } from "react"

export type Stop = { id: string; scene: string; label: string; content: ReactNode }

/**
 * A chapter that travels: the view stays put while native scrolling carries
 * you from place to place. It is a tall section with one sticky screen in it,
 * so wheel, trackpad, touch, keyboard and anchors all behave as usual.
 *
 * The stage (world/Stage.tsx) owns the cue: it marks the current panel and
 * stop, and moves the marker along the rail. `pace` is how much scrolling,
 * in screens, separates two places.
 */
export default function Journey({ id, labelledBy, className = "", pace, stops }: { id: string; labelledBy: string; className?: string; pace: number; stops: Stop[] }) {
  return (
    <section id={id} className={`journey ${className}`} data-steps={stops.map((s) => s.scene).join()} aria-labelledby={labelledBy} style={{ "--run": (stops.length - 1) * pace * 100, "--n": stops.length } as React.CSSProperties}>
      {stops.map((s, i) => (
        <i key={s.id} id={s.id} className="journey-stop" style={{ "--at": i * pace * 100 } as React.CSSProperties} />
      ))}
      <div className="journey-view">
        {stops.map((s) => (
          <div key={s.id} data-panel="" className="panel place">
            {s.content}
          </div>
        ))}
        <nav className="rail" aria-label="Places in this chapter">
          <div className="rail-line" aria-hidden="true">
            <b data-mark="" />
          </div>
          {stops.map((s) => (
            <a key={s.id} href={`#${s.id}`} data-stop="">
              <span>{s.label}</span>
            </a>
          ))}
        </nav>
      </div>
    </section>
  )
}
