"use client"

import React, { useEffect, useRef } from "react"
import Bunny from "./bunny"

export type Stop = {
  id: string
  country: string
  flag: string
  place: string
  /** What this country teaches, worded as on the map. */
  topic: string
  songs: { number: number; title: string }[]
  done: number
}

const NOTE = "M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
const Note = ({ color }: { color: string }) => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={NOTE} /></svg>
)
const Check = () => <span aria-hidden className="font-black text-green-700">✓</span>

type Props = {
  stops: Stop[]
  /** Which stop is on screen. */
  index: number
  /** Song number picked by tapping it; null = the next one to play. */
  picked: number | null
  topics: Record<number, string>
  playedSongs: Set<number>
  favorites: Set<number>
  downloadNote: (song: number) => string | null
  slide: "left" | "right" | null
  bunnyHidden: boolean
  bunnyOverlay: React.ReactNode
  onSlideEnd: () => void
  onStop: (index: number, slide: "left" | "right" | null) => void
  onPick: (song: number) => void
  onPlay: (song: number) => void
  onSing: (song: number) => void
  onExplorer: () => void
  onFavorite: (song: number) => void
  onBunny: (at: { x: number; y: number }) => void
  /** This section's flashcards. */
  cards: React.ReactNode
  onPad: () => void
  streak: number
  coins: number
  onCoins: () => void
  onPassport: () => void
  /** Today's song is finished. */
  songDone: boolean
  /** Today's words, once the song is done. */
  review: React.ReactNode
}

export default function ExploreView(p: Props) {
  const { stops, index } = p
  const stop = stops[index]
  const finished = stop.done === stop.songs.length
  const played = (n: number) => p.playedSongs.has(n)
  const next = stop.songs.find((s) => !played(s.number))
  const current = stop.songs.find((s) => s.number === p.picked) ?? next ?? null
  const shown = current ?? stop.songs[0]
  const strip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const box = strip.current
    const chip = box?.querySelector<HTMLElement>("[aria-current]")
    if (box && chip) box.scrollLeft = chip.offsetLeft - (box.clientWidth - chip.offsetWidth) / 2
  }, [index])

  const touch = useRef<{ x: number; y: number } | null>(null)
  const swipe = (x: number, y: number) => {
    const start = touch.current
    touch.current = null
    if (!start) return
    const dx = x - start.x
    if (Math.abs(dx) < 60 || Math.abs(dx) <= Math.abs(y - start.y)) return
    const to = index + (dx < 0 ? 1 : -1)
    if (stops[to]) p.onStop(to, dx < 0 ? "left" : "right")
  }
  const tapBunny = (e: React.MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    p.onBunny({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
  }

  const rail = <span aria-hidden className="absolute left-[23px] top-9 -bottom-1 w-0.5 bg-slate-300" />

  return (
    <div data-testid="explore" className="min-h-[100dvh] pb-28 text-slate-900" style={{ background: "linear-gradient(180deg,#ffffff 0%,#eaf4fb 100%)" }}>
      {/* Keeps the page from scrolling under the clock and camera */}
      <div aria-hidden className="fixed inset-x-0 top-0 z-40 bg-white" style={{ height: "env(safe-area-inset-top)" }} />
      <header className="mx-auto flex max-w-md items-center gap-1 px-4 pt-1.5 lg:max-w-5xl lg:pt-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/landing/logo.webp" alt="HablaBeat" className="h-8 w-auto" />
        <button onClick={p.onCoins} data-testid="coins" aria-label={`${p.coins} coins. Open the bunny's closet`} className="ml-auto min-h-[44px] rounded-full px-2.5 text-lg font-black active:scale-95 transition-transform">💰 {p.coins.toLocaleString()}</button>
        <button onClick={p.onPassport} data-testid="streak" aria-label={`${p.streak} day streak. ${p.songDone ? "Today's song is done" : "Finish a song today to add a day"}`} className="min-h-[44px] rounded-full pl-2 text-lg font-black active:scale-95 transition-transform"><span style={p.songDone ? undefined : { filter: "grayscale(1)", opacity: 0.55 }}>🔥</span> {p.streak}</button>
      </header>
      {/* The route: one chip per country */}
      <nav aria-label="Your route" ref={strip} className="relative flex items-center gap-2 overflow-x-auto px-4 pt-1 pb-3 lg:px-10 lg:pt-3 lg:pb-4" style={{ scrollbarWidth: "none" }}>
        {stops.map((s, i) => {
          const done = s.done === s.songs.length
          return (
            <React.Fragment key={s.id}>
              {i > 0 && <span aria-hidden className="shrink-0 text-lg font-bold text-slate-400">{stops[i - 1].done === stops[i - 1].songs.length ? "→" : "···"}</span>}
              <button onClick={() => p.onStop(i, null)} aria-current={i === index ? "true" : undefined}
                className="flex min-h-[64px] shrink-0 items-center gap-2.5 rounded-2xl px-3.5 text-left active:scale-95 transition-transform"
                style={i === index ? { background: "#e6f1fd", border: "2px solid #0A75D3" } : { background: "#fff", border: "1px solid #d5dce6", boxShadow: "0 2px 6px rgba(15,23,42,.06)" }}>
                <span className="text-3xl leading-none" aria-hidden>{s.flag}</span>
                <span>
                  <span className="block whitespace-nowrap font-extrabold leading-tight">{s.country}</span>
                  <span className="flex items-center gap-1 whitespace-nowrap text-sm font-medium text-slate-600">
                    <span className="font-bold text-slate-800">{s.topic}</span> <span aria-hidden>·</span>
                    {done ? <><Check /> Done</> : i === index ? <><span aria-hidden className="text-xs">📍</span> Active</> : s.done > 0 ? `${s.done} of ${s.songs.length}` : `${s.songs.length} ${s.songs.length === 1 ? "song" : "songs"}`}
                  </span>
                </span>
              </button>
            </React.Fragment>
          )
        })}
      </nav>

      <div className="mx-auto max-w-md px-4 lg:max-w-5xl">
        {p.review}
        <article key={stop.id} onAnimationEnd={(e) => { if (e.target === e.currentTarget) p.onSlideEnd() }}
          className={`overflow-hidden rounded-3xl bg-white lg:grid lg:grid-cols-[4fr_5fr] ${p.slide === "left" ? "hero-slide-from-right" : p.slide === "right" ? "hero-slide-from-left" : ""}`}
          style={{ boxShadow: "0 10px 30px rgba(15,23,42,.12)" }}>
          {/* Picture */}
          <div className="relative h-32 lg:h-full lg:min-h-[600px]" style={{ touchAction: "pan-y" }}
            onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }}
            onTouchEnd={(e) => swipe(e.changedTouches[0].clientX, e.changedTouches[0].clientY)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/images/backgrounds/song-${shown.number}.webp`} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: "50% 60%" }} />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-40" style={{ background: "linear-gradient(180deg,rgba(255,255,255,.92) 0%,rgba(255,255,255,.78) 55%,rgba(255,255,255,0) 100%)" }} />
            <div className="relative px-5 pt-4 lg:pt-5">
              <h1 className="text-3xl font-black uppercase leading-none tracking-tight">{stop.country}</h1>
              <p className="mt-1.5 text-lg font-semibold">{stop.flag} Stop {index + 1}: {stop.place}</p>
            </div>
            {!p.bunnyHidden && (
              <button onClick={tapBunny} aria-label={`Watch the bunny in ${stop.country}`} className="absolute bottom-4 right-5 active:scale-90 transition-transform">
                <Bunny className="h-14 w-14 lg:h-24 lg:w-24" style={{ filter: "drop-shadow(0 0 8px rgba(255,255,255,.9))" }} />
              </button>
            )}
            {p.bunnyOverlay}
          </div>

          {/* Songs */}
          <div className="px-5 pb-6 pt-4 lg:px-8 lg:py-8">
            <p className="text-sm font-bold uppercase tracking-wide text-slate-600">Topic • {p.topics[shown.number]}</p>
            <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
              <h2 className="text-[1.75rem] font-black leading-tight">{shown.title}</h2>
              <button onClick={() => p.onFavorite(shown.number)} aria-pressed={p.favorites.has(shown.number)} aria-label="Favorite"
                className="grid h-11 w-11 shrink-0 place-items-center text-2xl active:scale-90 transition-transform">{p.favorites.has(shown.number) ? "🌟" : "☆"}</button>
              <button onClick={p.onPad} className="min-h-[44px] whitespace-nowrap rounded-xl bg-slate-50 px-3 text-sm font-semibold text-slate-700 active:scale-95 transition-transform" style={{ border: "1px solid #b8c2d0" }}><span aria-hidden>⚙️</span> Connect dance pad <span aria-hidden>🕺</span></button>
            </div>

            <h3 className="mb-3 mt-3 text-lg font-extrabold">Songs at this stop</h3>
            <ol>
              {stop.songs.map((s, i) => {
                const done = played(s.number)
                if (s === current) {
                  const note = p.downloadNote(s.number)
                  return (
                    <li key={s.number} className="relative pb-5">
                      {rail}
                      <div className="relative -mx-2 rounded-2xl p-3 pl-[18px] pt-4" style={{ background: "#fff4e6", border: "2px solid #f59e42", boxShadow: "0 4px 14px rgba(245,158,66,.28)" }}>
                        <span className="absolute -top-3.5 right-[-2px] rounded-full px-3 py-1 text-xs font-extrabold uppercase" style={{ background: "#fca44d" }}>{done ? "Play again" : "Current song"}</span>
                        <div className="flex gap-3">
                          <Note color="#e8791b" />
                          <div className="min-w-0 flex-1 pr-16 max-[350px]:pr-0">
                            <p className="text-lg font-extrabold leading-tight">{i + 1}. {s.title}</p>
                            <p className="text-slate-700">{p.topics[s.number]}</p>
                          </div>
                        </div>
                        <Bunny className="absolute right-5 top-5 h-14 w-14 max-[350px]:hidden" />
                        <div className="relative mt-3 flex gap-2">
                          <button onClick={() => p.onPlay(s.number)} className="min-h-[54px] flex-1 rounded-2xl text-lg font-extrabold text-white active:scale-[.98] transition-transform" style={{ background: "#0A75D3" }}><span aria-hidden>▶</span> ¡Vamos!</button>
                          <button onClick={() => p.onSing(s.number)} aria-label="Sing it" className="min-h-[54px] w-14 rounded-2xl bg-white text-2xl active:scale-95 transition-transform" style={{ border: "2px solid #0A75D3" }}>🎤</button>
                        </div>
                        {note && <p className="mt-2 text-center text-sm font-medium text-slate-700">{note}</p>}
                      </div>
                    </li>
                  )
                }
                const text = (
                  <>
                    <span className="relative z-[1] ml-2.5 bg-white py-0.5"><Note color="#64748b" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-lg font-extrabold leading-tight">{i + 1}. {s.title}</span>
                      <span className="flex items-center gap-1.5 text-slate-600">{done ? <><Check /> Completed</> : p.topics[s.number]}</span>
                    </span>
                  </>
                )
                return (
                  <li key={s.number} className="relative pb-5">
                    {rail}
                      <button onClick={() => p.onPick(s.number)} className="flex min-h-[48px] w-full items-center gap-3 text-left active:scale-[.98] transition-transform">
                        {text}
                        {done && <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-green-700 text-lg font-black text-white">✓</span>}
                      </button>
                  </li>
                )
              })}
              {/* The bonus game */}
              <li>
                <button onClick={p.onExplorer} className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl text-left active:scale-[.98] transition-transform">
                  <span className="ml-2.5 text-2xl leading-none" aria-hidden>🌍</span>
                  <span className="flex-1"><span className="block text-lg font-extrabold leading-tight">{stop.songs.length + 1}. {stop.place} Explorer</span><span className="text-slate-600">Bonus game</span></span>
                  <span className="rounded-full px-4 py-2.5 font-extrabold" style={{ background: "#e6f1fd", color: "#0A5CA8" }}>Play</span>
                </button>
              </li>
            </ol>

            {p.cards}

            {finished && stops[index + 1] && (
              <button onClick={() => p.onStop(index + 1, "left")} className="mt-5 min-h-[54px] w-full rounded-2xl text-lg font-extrabold text-white active:scale-[.98] transition-transform" style={{ background: "#0A75D3" }}>Next stop: {stops[index + 1].country} {stops[index + 1].flag}</button>
            )}
          </div>
        </article>
      </div>
    </div>
  )
}
