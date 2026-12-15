import { useEffect, useRef } from "react"
import { onceVisible, prefersReducedMotion } from "../motion"

/** A number that counts up the first time it is seen (bounties, mostly) */
export function CountUp({ to, duration = 1700 }: { to: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  // writes the text node directly: 60 updates a second, zero React renders
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const show = (v: number) => {
      el.textContent = v.toLocaleString("en-US")
    }
    if (prefersReducedMotion()) {
      show(to)
      return
    }
    show(0)
    let raf = 0
    const stop = onceVisible(el, () => {
      const start = performance.now()
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration)
        show(Math.round(to * (1 - Math.pow(1 - t, 4))))
        if (t < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    })
    return () => {
      stop()
      cancelAnimationFrame(raf)
    }
  }, [to, duration])
  return (
    <span ref={ref} className="count-up" aria-label={to.toLocaleString("en-US")}>
      {to.toLocaleString("en-US")}
    </span>
  )
}
