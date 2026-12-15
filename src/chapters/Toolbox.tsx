import { memo } from "react"
import { inventory } from "../content"

/** TOOLBOX: below deck, by lantern light. The kit, read off the wall. */
function Toolbox() {
  return (
    <section className="place toolbox scene" data-scene="workshop" id="stack" aria-labelledby="stack-title">
      <div className="wrap">
        <div className="tools">
          <p className="eyebrow" data-reveal="rise">Below deck</p>
          <h2 className="h2" id="stack-title" data-reveal="title">The ship’s arsenal.</h2>
          <dl>
            {inventory.map((g, i) => (
              <div key={g.label} data-reveal="rise" style={{ "--d": i + 1 } as React.CSSProperties}>
                <dt>
                  {g.label.charAt(0) + g.label.slice(1).toLowerCase()}
                  <small>{g.note}</small>
                </dt>
                <dd>
                  <ul>
                    {g.items.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}

export default memo(Toolbox)
