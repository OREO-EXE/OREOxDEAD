import { memo, useRef } from "react"
import { clamp, docTop, prefersReducedMotion, useScrollDriver } from "../motion"

// the real log: two entries, as written in the original site
const LOG = [
  {
    org: "OWASP SREC Student Chapter",
    role: "Offensive Security Lead",
    body: "Leading the chapter’s offensive security track. The motto, in full: lead, learn, share.",
    kit: "",
  },
  {
    org: "CMART, Whitefield, Bangalore",
    role: "Vulnerability Assessment & Penetration Testing",
    body: "Conducted VAPT across 30+ systems and 2 firewalls, identifying and validating security vulnerabilities and documenting findings for remediation.",
    kit: "Nmap, Burp Suite, Wireshark, Linux",
  },
]

/** EXPERIENCE: first light, from above. The route inks itself in as you read. */
function Voyage() {
  const lane = useRef<HTMLDivElement>(null)
  const ink = useRef<HTMLElement>(null)
  const mark = useRef<HTMLElement>(null)
  const g = useRef({ top: 0, h: 1, vh: 1 })
  useScrollDriver({
    measure() {
      if (lane.current) g.current = { top: docTop(lane.current), h: lane.current.offsetHeight, vh: innerHeight }
    },
    frame(y) {
      const s = g.current
      const t = prefersReducedMotion() ? 1 : clamp((y + s.vh * 0.6 - s.top) / s.h)
      if (ink.current) ink.current.style.transform = `scaleY(${t.toFixed(4)})`
      if (mark.current) mark.current.style.transform = `translate3d(0,${(t * s.h).toFixed(1)}px,0)`
    },
  })
  return (
    <section className="place voyage scene" data-scene="route" id="voyage" aria-labelledby="voyage-title">
      <div className="wrap">
        <header className="voyage-head">
          <p className="eyebrow" data-reveal="rise">Experience</p>
          <h2 className="h2" id="voyage-title" data-reveal="title">The voyage so far.</h2>
        </header>
        <div className="lane" ref={lane}>
          <div className="lane-line" aria-hidden="true">
            <i ref={ink} />
            <b ref={mark} />
          </div>
          <p className="lane-port" data-reveal="rise">Home port, where it all set sail</p>
          <ol>
            {LOG.map((e) => (
              <li key={e.org} data-reveal="rise">
                <h3>{e.role}</h3>
                <p className="lane-org">{e.org}</p>
                <p>{e.body}</p>
                {e.kit && <p className="lane-kit">Kit used: {e.kit}</p>}
              </li>
            ))}
          </ol>
          <p className="lane-port" data-reveal="rise">Open water. Next island: unknown</p>
        </div>
      </div>
    </section>
  )
}

export default memo(Voyage)
