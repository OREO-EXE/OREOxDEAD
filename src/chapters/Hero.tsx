import { memo } from "react"

/** HERO: open water at noon. The scenery is the stage's; this is the welcome. */
function Hero() {
  const d = (n: number) => ({ "--d": n }) as React.CSSProperties
  return (
    <section className="place hero scene" data-scene="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-copy" data-parallax="" data-py="-5" data-pfade=".9" data-pmode="out">
        <p className="eyebrow hero-in" style={d(0)}>The Great Era of Engineering</p>
        <h1 className="hero-title hero-in" id="hero-title" style={d(1)}>
          OREO<span>.</span>EXE
        </h1>
        <p className="hero-line hero-in" style={d(2)}>
          Computers × rockets × questionable decisions.
          <br />I build weird things. Some of them even work.
        </p>
        <div className="hero-cta hero-in" style={d(3)}>
          <a className="btn btn-primary" href="#work">Set sail: see projects</a>
          <a className="btn btn-ghost" href="#about">Meet the captain</a>
        </div>
      </div>
    </section>
  )
}

export default memo(Hero)
