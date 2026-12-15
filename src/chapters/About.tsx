import { memo } from "react"
import myPhoto from "../assets/portrait-poster.webp"
import { CountUp } from "./shared"

const BOUNTY = 1_337_000_000

// facts, not achievements: everything here is how OREO describes themself
const TRAITS = [
  { k: "Interests", v: "Security, Linux, robotics, AI, and code that leaves the ground." },
  { k: "Approach", v: "Poke the system. Understand why it breaks. Build a better one. Repeat." },
  { k: "Direction", v: "Offensive security and the engineering it takes to defend against it." },
  { k: "Personality", v: "Curious to a fault. Uses Arch, btw." },
]

/** ABOUT: on deck. The poster is nailed to the mast; the captain is the one on it. */
function About() {
  const d = (n: number) => ({ "--d": n }) as React.CSSProperties
  return (
    <section className="place about scene" data-scene="deck" id="about" aria-labelledby="about-title">
      <div className="wrap about-grid">
        <figure className="poster" data-reveal="pin">
          <i className="nail" aria-hidden="true" />
          <p className="poster-head">Wanted</p>
          <img src={myPhoto} alt="OREO, the person behind OREO.EXE" width={720} height={1023} loading="lazy" decoding="async" />
          <figcaption>
            <span className="poster-name">OREO</span>
            <span className="poster-sum">
              <i aria-hidden="true">฿</i>
              <CountUp to={BOUNTY} duration={2000} />
            </span>
            <span className="poster-for">for questioning design decisions</span>
          </figcaption>
        </figure>

        <div className="about-copy">
          <p className="eyebrow" data-reveal="rise">Meet the captain</p>
          <h2 className="h2" id="about-title" data-reveal="title" style={d(1)}>Hey, I’m OREO.</h2>
          <p className="lead" data-reveal="rise" style={d(2)}>
            I poke at systems, break stuff, build stuff, and then spend an unreasonable amount of time figuring out why
            the stuff I built is now broken.
          </p>
          <dl className="traits">
            {TRAITS.map((t, i) => (
              <div key={t.k} data-reveal="rise" style={d(i + 3)}>
                <dt>{t.k}</dt>
                <dd>{t.v}</dd>
              </div>
            ))}
          </dl>
          <p className="about-dream" data-reveal="rise" style={d(7)}>
            The dream: build something nobody can explain.
          </p>
        </div>
      </div>
    </section>
  )
}

export default memo(About)
