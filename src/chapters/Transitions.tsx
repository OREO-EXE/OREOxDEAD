import { useEffect, useRef, useState } from "react"
import cloudTowerA from "../assets/sky/cloud-tower-a.webp"
import cloudTowerB from "../assets/sky/cloud-tower-b.webp"
import { prefersReducedMotion } from "../motion"
import { sceneUrl } from "../world/Stage"

/*
 * How the site moves you around.
 *
 * Internal (#section) links: a short jump scrolls smoothly; a long jump draws
 * a cloud veil across the screen, cuts to the destination underneath it and
 * clears, so you never sit through four chapters scrolling past.
 *
 * External links that open in this tab: the departure overlay plays (the
 * ship heading out, the destination) and then the browser navigates. It is a fixed ~0.9s
 * send-off, not a progress bar: nothing about the other site is measured.
 *
 * Left alone entirely: new-tab links (target=_blank), modified clicks
 * (cmd/ctrl/shift/alt, middle click), downloads, mailto: and tel:.
 */

const VEIL_IN = 380
const VEIL_OUT = 560
const DEPART = 900

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "")
  } catch {
    return url
  }
}

export function useWayfinding() {
  const [leaving, setLeaving] = useState<string | null>(null)
  const veilRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let busy = false
    const timers: ReturnType<typeof setTimeout>[] = []

    const goTo = (id: string) => {
      const target = id === "top" ? document.body : document.getElementById(id)
      if (!target) return
      const top = id === "top" ? 0 : Math.max(0, target.getBoundingClientRect().top + scrollY)
      const far = Math.abs(top - scrollY) > innerHeight * 1.6
      const done = () => {
        history.pushState(null, "", id === "top" ? location.pathname : `#${id}`)
        if (target instanceof HTMLElement && target !== document.body) {
          if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1")
          target.focus({ preventScroll: true })
        }
      }
      if (prefersReducedMotion()) {
        scrollTo({ top, behavior: "instant" })
        done()
        return
      }
      // already inside this pinned chapter: cut straight to the place and let
      // the stage play its passage, rather than flicking through the others
      const ch = target.closest(".journey")?.getBoundingClientRect()
      if (ch && target.classList.contains("journey-stop") && ch.top <= 2 && ch.bottom >= innerHeight - 2) {
        scrollTo({ top, behavior: "instant" })
        done()
        return
      }
      const veil = veilRef.current
      if (!far || !veil) {
        scrollTo({ top, behavior: "smooth" })
        done()
        return
      }
      busy = true
      veil.classList.add("is-in")
      timers.push(
        setTimeout(() => {
          scrollTo({ top, behavior: "instant" })
          veil.classList.remove("is-in")
          veil.classList.add("is-out")
          done()
          timers.push(
            setTimeout(() => {
              veil.classList.remove("is-out")
              busy = false
            }, VEIL_OUT),
          )
        }, VEIL_IN),
      )
    }

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null
      if (!a || a.hasAttribute("download")) return
      const raw = a.getAttribute("href") ?? ""
      if (raw.startsWith("#")) {
        e.preventDefault()
        if (busy) return
        goTo(raw.slice(1) || "top")
        return
      }
      if (a.target && a.target !== "_self") return
      if (!/^https?:/i.test(a.href) || a.origin === location.origin) return
      e.preventDefault()
      if (busy) return
      if (prefersReducedMotion()) {
        location.assign(a.href)
        return
      }
      busy = true
      setLeaving(a.href)
      timers.push(setTimeout(() => location.assign(a.href), DEPART))
    }

    // coming back through the back/forward cache: clear the send-off
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return
      busy = false
      setLeaving(null)
    }
    document.addEventListener("click", onClick)
    addEventListener("pageshow", onShow)
    return () => {
      document.removeEventListener("click", onClick)
      removeEventListener("pageshow", onShow)
      timers.forEach(clearTimeout)
    }
  }, [])

  return { leaving, veilRef }
}

/** The cloud veil drawn across long internal jumps */
export function Veil({ veilRef }: { veilRef: React.RefObject<HTMLDivElement | null> }) {
  return (
    <div className="veil" ref={veilRef} aria-hidden="true">
      <img className="veil-l" src={cloudTowerA} alt="" />
      <img className="veil-r" src={cloudTowerB} alt="" />
      <div className="veil-fill" />
    </div>
  )
}

/** The send-off when leaving for another site */
export function Departure({ url }: { url: string | null }) {
  return (
    <div className={`depart ${url ? "is-on" : ""}`} role="status" aria-live="polite">
      {url && (
        <>
          <img className="depart-view" src={sceneUrl("route")} alt="" />
          <div className="depart-copy">
            <p className="depart-mark">OREO.EXE</p>
            <p className="depart-line">Leaving harbour…</p>
            <p className="depart-to">
              setting sail for <b>{hostOf(url)}</b>
            </p>
          </div>
        </>
      )}
    </div>
  )
}
