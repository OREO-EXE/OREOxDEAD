import { memo } from "react"
import { contactLinks, navSections } from "../content"

// profiles appear once they point somewhere real
const socials = contactLinks.filter((l) => !/^https:\/\/(www\.)?(instagram|linkedin)\.com\/?$/.test(l.href))
const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase()

/** THE FINAL SCENE: noon again, a quiet beach, the ship at anchor */
function Finale() {
  return (
    <footer className="finale scene" aria-labelledby="finale-title">
      <div className="place fn-view" data-scene="cove">
        <div className="fn-head" data-reveal="rise">
          <p className="eyebrow">The end of this voyage</p>
          <h2 className="fn-title" id="finale-title">
            OREO<span>.</span>EXE
          </h2>
          <p className="fn-line">Every crew starts with one person who wouldn’t stop building. The next island is yours to pick.</p>
        </div>
      </div>
      <div className="fn-dock">
        <svg className="fn-surf" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 34 C 160 6 300 10 470 30 S 800 56 980 30 S 1290 6 1440 28 V 60 H 0 Z" />
          <path className="fn-foam" d="M0 34 C 160 6 300 10 470 30 S 800 56 980 30 S 1290 6 1440 28" />
        </svg>
        <nav className="fn-nav" aria-label="Footer">
          {navSections.map(({ id, label }) => (
            <a key={id} href={`#${id}`}>{cap(label)}</a>
          ))}
          <a href="#top" className="fn-top">Back to the top ↑</a>
        </nav>
        <ul className="fn-social" aria-label="Elsewhere">
          {socials.map((l) => (
            <li key={l.label}>
              <a href={l.href}>
                <b>{cap(l.label)}</b> <span>{l.handle}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="fn-legal">© {new Date().getFullYear()} OREO.EXE. Designed and built by hand.</p>
        <small className="fn-disclaimer">
          The ship, the islands and every scene here are original 3D work made for this site. A love letter to
          sea-adventure stories, not affiliated with any of them.
        </small>
      </div>
    </footer>
  )
}

export default memo(Finale)
