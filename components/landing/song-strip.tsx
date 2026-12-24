"use client"

import { useRef } from "react"
import { SONGS } from "@/lib/landing/content"
import s from "./landing.module.css"

const LEVEL_COLORS: Record<string, string> = { Starter: "#3ccf7a", Intermediate: "#ffcb2e", Advanced: "#ff6f61" }

export default function SongStrip() {
  const strip = useRef<HTMLUListElement>(null)
  const move = (dir: number) => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    strip.current?.scrollBy({ left: dir * 600, behavior: calm ? "auto" : "smooth" })
  }

  return (
    <>
      <div className="mx-auto flex max-w-[1160px] items-end justify-between gap-6">
        <div className={s.reveal}>
          <h2 className="text-[clamp(2.25rem,5vw,3.75rem)]">50 songs to get stuck in your head</h2>
          <p className="mt-3 text-lg font-semibold">Start with the alphabet. Work your way up to the subjunctive.</p>
        </div>
        <div className="hidden shrink-0 gap-3 sm:flex">
          {[-1, 1].map((d) => (
            <button key={d} type="button" onClick={() => move(d)} aria-label={d < 0 ? "Previous songs" : "More songs"} className={`${s.btn} ${s.small} w-14 !px-0`} style={{ "--face": "#ffcb2e", "--base": "#b88700" } as React.CSSProperties}>
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={d < 0 ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"} />
              </svg>
            </button>
          ))}
        </div>
      </div>

      <ul ref={strip} tabIndex={0} aria-label="Example songs" className={`${s.strip} -mx-5 mt-8 flex gap-4 overflow-x-auto px-5 pb-3 sm:-mx-8 sm:gap-5 sm:px-8 xl:px-[max(2rem,calc((100vw-1160px)/2))]`}>
        {SONGS.map((song) => (
          <li key={song.n} className="w-[250px] shrink-0 snap-center overflow-hidden rounded-[28px] bg-[#14123a] text-white">
            {/* Song art: public/landing/songs/song-N.webp, 520 x 400 */}
            <img src={`/landing/songs/song-${song.n}.webp`} alt="" width={520} height={400} loading="lazy" decoding="async" className="aspect-[13/10] w-full object-cover" />
            <div className="p-5">
              <h3 lang="es" className="flex min-h-[2.1em] items-end text-2xl">{song.title}</h3>
              <p className="mt-1 text-base font-semibold text-white/85">{song.theme}</p>
              <p className="mt-4 flex flex-wrap gap-2 text-sm font-extrabold text-[#14123a]">
                <span className="rounded-full px-3 py-1" style={{ background: LEVEL_COLORS[song.level] }}>{song.level}</span>
                {song.genre && <span className="rounded-full bg-white px-3 py-1">{song.genre}</span>}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
