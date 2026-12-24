"use client"

import { useEffect, useRef, useState } from "react"
import { BEATS } from "@/lib/landing/content"
import { Arrow, Phone } from "./parts"
import s from "./landing.module.css"

const ARROWS = ["left", "down", "right"] as const

/** Wide screens: one sticky phone that follows the scroll. Narrow: a phone per beat. */
export default function ThreeBeats() {
  const [active, setActive] = useState(0)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const beats = Array.from(root.current?.querySelectorAll<HTMLElement>("[data-beat]") ?? [])
    // A beat is active while it crosses the middle of the screen.
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.beat))),
      { rootMargin: "-50% 0px -50% 0px" },
    )
    beats.forEach((b) => io.observe(b))
    return () => io.disconnect()
  }, [])

  return (
    <section id="how" aria-label="How HablaBeat works" ref={root} className={s.loop}>
      {BEATS.map((b, i) => (
        <article key={b.id} data-beat={i} className={`${s.beat} flex items-center overflow-hidden px-5 py-16 sm:px-8`} style={{ background: b.color, gridRow: i + 1 }}>
          <div className="mx-auto w-full max-w-[1160px]">
            <div className={`${s.reveal} max-w-[460px]`}>
              <Arrow dir={ARROWS[i]} color="#14123a" size={64} />
              <h2 className="mt-4 text-[clamp(3.25rem,8vw,6rem)]">{b.title}</h2>
              <p className="mt-4 text-lg font-semibold leading-relaxed sm:text-xl">{b.body}</p>
            </div>
            <div className={`${s.inline} mt-10 flex justify-center`} style={{ "--w": "min(270px, 72vw)" } as React.CSSProperties}>
              <Phone screens={[b.screen]} />
            </div>
          </div>
        </article>
      ))}
      <div className={s.stage}>
        <div className={s.stick}>
          <Phone screens={BEATS.map((b) => b.screen)} active={active} />
        </div>
      </div>
    </section>
  )
}
