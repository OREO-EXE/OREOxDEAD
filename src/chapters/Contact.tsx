import { memo, useId, useRef, useState } from "react"
import { CONTACT_EMAIL, CONTACT_ENDPOINT, contactLinks } from "../content"

const TOPICS = ["A weird idea", "Let’s build something", "Found a bug (in my work)", "Just saying ahoy"] as const
const MAX = 2000

type Phase = "writing" | "sending" | "delivered" | "handed-off" | "failed"
type Fields = { name: string; email: string; topic: string; message: string }
type Errors = Partial<Record<keyof Fields, string>>

function validate(f: Fields): Errors {
  const e: Errors = {}
  if (!f.name.trim()) e.name = "Every pirate has a name. What’s yours?"
  else if (f.name.trim().length > 80) e.name = "That name won’t fit on a poster (80 characters max)."
  if (!f.email.trim()) e.email = "I need somewhere to send the reply."
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = "That address looks off. Check for a missing @ or dot."
  if (f.message.trim().length < 10) e.message = "A message needs at least a sentence."
  else if (f.message.length > MAX) e.message = `Too long (${MAX} characters max).`
  return e
}

function mailtoFor(f: Fields) {
  const subject = `[OREO.EXE] ${f.topic} — from ${f.name.trim()}`
  const body = `${f.message.trim()}\n\n— ${f.name.trim()} (${f.email.trim()})`
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

// Instagram and LinkedIn are listed once they point at a real profile
const lines = contactLinks.filter((l) => !/^https:\/\/(www\.)?(instagram|linkedin)\.com\/?$/.test(l.href))

/** CONTACT — the harbour: the light is on and the captain is in */
function Contact() {
  const id = useId()
  const [fields, setFields] = useState<Fields>({ name: "", email: "", topic: TOPICS[0], message: "" })
  const [errors, setErrors] = useState<Errors>({})
  const [touched, setTouched] = useState<Partial<Record<keyof Fields, boolean>>>({})
  const [phase, setPhase] = useState<Phase>("writing")
  const [failure, setFailure] = useState("")
  const honeypot = useRef<HTMLInputElement>(null)

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const next = { ...fields, [k]: e.target.value }
    setFields(next)
    if (touched[k]) setErrors((prev) => ({ ...prev, [k]: validate(next)[k] }))
  }
  const blur = (k: keyof Fields) => () => {
    setTouched((t) => ({ ...t, [k]: true }))
    setErrors((prev) => ({ ...prev, [k]: validate(fields)[k] }))
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (phase === "sending") return
    const errs = validate(fields)
    setErrors(errs)
    setTouched({ name: true, email: true, topic: true, message: true })
    const first = (Object.keys(errs) as (keyof Fields)[])[0]
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus()
      return
    }
    // a filled honeypot means a bot: send nothing, say nothing
    if (honeypot.current?.value) return
    // no endpoint configured: hand the message to the visitor's email app,
    // while this is still the click (browsers block it after a delay)
    if (!CONTACT_ENDPOINT) {
      window.location.href = mailtoFor(fields)
      setPhase("handed-off")
      return
    }
    setFailure("")
    setPhase("sending")
    try {
      const res = await fetch(CONTACT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          name: fields.name.trim(),
          email: fields.email.trim(),
          _replyto: fields.email.trim(),
          topic: fields.topic,
          message: fields.message.trim(),
          _subject: `[OREO.EXE] ${fields.topic} — from ${fields.name.trim()}`,
        }),
      })
      if (res.ok) setPhase("delivered")
      else {
        setFailure(`The message was turned away (error ${res.status}).`)
        setPhase("failed")
      }
    } catch {
      setFailure("The network never answered, so the message never left.")
      setPhase("failed")
    }
  }

  const reset = () => {
    setFields({ name: "", email: "", topic: TOPICS[0], message: "" })
    setErrors({})
    setTouched({})
    setPhase("writing")
  }

  const done = phase === "delivered" || phase === "handed-off"
  const err = (k: keyof Fields) =>
    errors[k] ? (
      <span className="field-err" id={`${id}-${k}-err`}>
        {errors[k]}
      </span>
    ) : null
  const aria = (k: keyof Fields) => ({
    id: `${id}-${k}`,
    "aria-invalid": !!errors[k] || undefined,
    "aria-describedby": errors[k] ? `${id}-${k}-err` : undefined,
  })

  return (
    <section className="place contact scene" data-scene="harbour" id="contact" aria-labelledby="contact-title">
      <div className="wrap contact-grid">
        <div className="contact-side">
          <p className="eyebrow" data-reveal="rise">
            Contact
          </p>
          <h2 className="h2" id="contact-title" data-reveal="title" style={{ "--d": 1 } as React.CSSProperties}>
            Land ho.
            <br />
            Come aboard.
          </h2>
          <p className="lead" data-reveal="rise" style={{ "--d": 2 } as React.CSSProperties}>
            Got an impossible idea, a curious problem, or strong opinions about terminal themes? The captain’s in, and the light’s on.
          </p>
          <ul className="contact-lines" aria-label="Direct lines">
            {lines.map((l) => (
              <li key={l.label}>
                <a href={l.href}>
                  <b>{l.label}</b>
                  <span>{l.handle}</span>
                  <i aria-hidden="true">↗</i>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="contact-form-wrap" data-reveal="rise" style={{ "--d": 2 } as React.CSSProperties}>
          {done ? (
            <div className="sent" role="status">
              <p className="sent-mark" aria-hidden="true">
                ✓
              </p>
              <h3>{phase === "delivered" ? "Message received." : "Your email app has it."}</h3>
              <p>
                {phase === "delivered" ? (
                  <>
                    I’ll reply to <b>{fields.email}</b> by email.
                  </>
                ) : (
                  <>
                    Press send there and it’s on its way to <b>{CONTACT_EMAIL}</b>.
                  </>
                )}
              </p>
              <button type="button" className="btn btn-ghost" onClick={reset}>
                Write another
              </button>
            </div>
          ) : (
            <form className="form" noValidate onSubmit={submit}>
              <div className="form-row">
                <label className="field">
                  <span>Name</span>
                  <input {...aria("name")} value={fields.name} onChange={set("name")} onBlur={blur("name")} autoComplete="name" />
                  {err("name")}
                </label>
                <label className="field">
                  <span>Email</span>
                  <input
                    {...aria("email")}
                    type="email"
                    value={fields.email}
                    onChange={set("email")}
                    onBlur={blur("email")}
                    autoComplete="email"
                  />
                  {err("email")}
                </label>
              </div>
              <fieldset className="topics">
                <legend>What’s it about?</legend>
                {TOPICS.map((t) => (
                  <label key={t} className={fields.topic === t ? "is-on" : ""}>
                    <input type="radio" name={`${id}-topic`} value={t} checked={fields.topic === t} onChange={set("topic")} />
                    {t}
                  </label>
                ))}
              </fieldset>
              <label className="field">
                <span>Message</span>
                <textarea {...aria("message")} rows={6} value={fields.message} onChange={set("message")} onBlur={blur("message")} maxLength={MAX + 200} />
                <small className="count">
                  {fields.message.length} / {MAX}
                </small>
                {err("message")}
              </label>
              <input ref={honeypot} className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" />
              {phase === "failed" && (
                <p className="form-fail" role="alert">
                  {failure} You can also email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> directly.
                </p>
              )}
              <button type="submit" className="btn btn-primary" disabled={phase === "sending"}>
                {phase === "sending" ? "Sending…" : CONTACT_ENDPOINT ? "Send message" : "Open in my email app"}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}

export default memo(Contact)
