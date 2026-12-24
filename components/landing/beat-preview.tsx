"use client"

import { useEffect, useRef, useState } from "react"
import { PREVIEW } from "@/lib/landing/preview"
import s from "./landing.module.css"

/** Playable lyric preview. Swap the clip and timings in lib/landing/preview.ts. */
export default function BeatPreview() {
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [failed, setFailed] = useState(false)

  // Follow the audio clock itself so the highlight can't drift from the song.
  useEffect(() => {
    if (!playing) return
    let id = requestAnimationFrame(function tick() {
      setTime(audio.current?.currentTime ?? 0)
      id = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(id)
  }, [playing])

  const play = (from?: number) => {
    const a = audio.current
    if (!a) return
    if (from !== undefined) {
      a.currentTime = from
      setTime(from)
    }
    setFailed(false)
    a.play().catch((e) => e?.name !== "AbortError" && setFailed(true))
  }

  const started = time > 0
  const line = started ? PREVIEW.lines.findLastIndex((l) => time >= l.words[0][1]) : -1

  return (
    <div className="grid overflow-hidden rounded-[32px] bg-white text-[#14123a] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <audio
        ref={audio}
        src={PREVIEW.audio}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setTime(0) }}
        onError={() => { setPlaying(false); setFailed(true) }}
      />

      <div className="relative flex min-h-[230px] items-end bg-cover bg-center p-5 sm:p-7" style={{ backgroundImage: `url(${PREVIEW.art})` }}>
        <div className="flex w-full items-center gap-4 rounded-3xl bg-[#14123a] p-4 text-white">
          <button
            type="button"
            onClick={() => (playing ? audio.current?.pause() : play())}
            aria-label={playing ? "Pause preview" : `Play a preview of ${PREVIEW.title}`}
            className={`${s.btn} !min-h-16 w-16 shrink-0 !rounded-full !p-0`}
            style={{ "--face": "#ffcb2e", "--base": "#b88700", "--focus": "#fff" } as React.CSSProperties}
          >
            <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true">
              {playing ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" /> : <path d="M8 4.5v15l12-7.5z" />}
            </svg>
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-extrabold">{PREVIEW.title}</p>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/25" aria-hidden="true">
              <div className="h-full origin-left rounded-full bg-[#ffcb2e]" style={{ transform: `scaleX(${Math.min(1, time / PREVIEW.duration)})` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="p-3 sm:p-6">
        {failed && (
          <p role="alert" className="mb-2 px-3 font-bold text-[#b3261e]">The preview didn’t load. Check your connection and press play again.</p>
        )}
        <ol>
          {PREVIEW.lines.map((l, i) => (
            <li key={i}>
              {/* Tap any line to jump there. */}
              <button
                type="button"
                onClick={() => play(l.words[0][1])}
                aria-current={i === line || undefined}
                className={`w-full rounded-2xl px-3 py-2 text-left sm:px-4 ${i === line ? "bg-[#e9e1ff]" : "hover:bg-[#f3f1fa]"}`}
              >
                <span lang="es" className="flex flex-wrap gap-x-[0.3em] text-xl font-extrabold leading-snug sm:text-2xl">
                  {l.words.map(([w, at], j) => {
                    const sung = started && time >= at
                    const now = sung && i === line && time < (l.words[j + 1]?.[1] ?? Infinity)
                    return (
                      <span key={j} className={`${s.word} ${now ? "-translate-y-0.5 text-[#6a26e0]" : ""}`}>{w}</span>
                    )
                  })}
                </span>
                <span className="block text-[15px] font-semibold text-[#565478]">{l.en}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
