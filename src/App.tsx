import { useEffect, useState } from "react"
import { navSections } from "./content"
import { startWorld } from "./motion"
import { onSoundChange, setAmbience, setSound, sfx, soundOn } from "./audio"
import Stage from "./world/Stage"
import About from "./chapters/About"
import Contact from "./chapters/Contact"
import Experiments from "./chapters/Experiments"
import Finale from "./chapters/Finale"
import Hero from "./chapters/Hero"
import Opening from "./chapters/Opening"
import Projects from "./chapters/Projects"
import Toolbox from "./chapters/Toolbox"
import { Departure, Veil, useWayfinding } from "./chapters/Transitions"
import Voyage from "./chapters/Voyage"

/** Sea sounds are off until asked for; the choice is remembered (audio.ts) */
function SoundToggle() {
  const [on, setOn] = useState(soundOn)
  useEffect(() => onSoundChange(setOn), [])
  return (
    <button
      type="button"
      className={`nav-sound ${on ? "is-on" : ""}`}
      aria-pressed={on}
      aria-label={on ? "Sea sounds on. Turn off" : "Sea sounds off. Turn on"}
      onClick={() => setSound(!on)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
        {on ? (
          <path d="M16 8.5c1.4 1 1.4 6 0 7M18.5 6c2.8 2 2.8 10 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        ) : (
          <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        )}
      </svg>
    </button>
  )
}

export default function App() {
  const [active, setActive] = useState("")
  const [menu, setMenu] = useState(false)
  const { leaving, veilRef } = useWayfinding()

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual"
    window.scrollTo(0, 0)
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname)
    let chapter = ""
    return startWorld((id) => {
      setActive(id === "top" ? "" : id)
      if (id === chapter) return
      if (chapter) sfx("whoosh")
      chapter = id
      setAmbience(id)
    })
  }, [])

  // the mobile menu closes on Escape and whenever a destination is picked
  useEffect(() => {
    if (!menu) return
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false)
    addEventListener("keydown", esc)
    return () => removeEventListener("keydown", esc)
  }, [menu])

  return (
    <>
      <a className="skip-link" href="#about">
        Skip to content
      </a>
      <Stage />
      <Opening />
      <Veil veilRef={veilRef} />
      <Departure url={leaving} />

      <header className={`nav topnav ${menu ? "is-menu" : ""}`}>
        <a className="nav-logo" href="#top" aria-label="OREO.EXE, back to the top">
          <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor">
            <circle cx="16" cy="16" r="10.5" strokeWidth="5" />
            <circle cx="16" cy="16" r="3.2" fill="var(--gold)" stroke="none" />
          </svg>
          OREO.EXE
        </a>
        <nav className="nav-links" id="nav-links" aria-label="Main">
          {navSections.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              className={active === id ? "is-active" : undefined}
              aria-current={active === id ? "location" : undefined}
              onClick={() => setMenu(false)}
            >
              {label.charAt(0) + label.slice(1).toLowerCase()}
            </a>
          ))}
        </nav>
        <SoundToggle />
        <button
          type="button"
          className="nav-menu"
          aria-expanded={menu}
          aria-controls="nav-links"
          aria-label={menu ? "Close menu" : "Open menu"}
          onClick={() => setMenu((m) => !m)}
        >
          <i />
          <i />
        </button>
      </header>

      <main>
        <Hero />
        <About />
        <Projects />
        <Experiments />
        <Toolbox />
        <Voyage />
        <Contact />
      </main>
      <Finale />
    </>
  )
}
