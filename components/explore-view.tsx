"use client"

import React, { useEffect, useRef } from "react"
import Bunny from "./bunny"
import Tile from "./tile"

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
  /** This section's flashcards: a small tile on phones, a row on computers. */
  cards: (tile: boolean) => React.ReactNode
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

  const pad = <button onClick={p.onPad} className="min-h-[44px] whitespace-nowrap rounded-xl bg-white px-3 text-sm font-medium text-slate-700 active:scale-95 transition-transform lg:min-h-[40px]" style={{ border: "1px solid #cbd3df" }}>Connect dance pad <span aria-hidden>🕺</span></button>

  const rail = (last: boolean) => <span aria-hidden className={`absolute left-[23px] top-9 -bottom-1 w-0.5 bg-slate-300 ${last ? "hidden lg:block" : ""}`} />

  return (
    <div data-testid="explore" className="relative min-h-[100dvh] pb-28 text-slate-900 lg:pb-[72px]" style={{ background: "linear-gradient(180deg,#ffffff 0%,#eaf4fb 100%)" }}>
      {/* Keeps the page from scrolling under the clock and camera */}
      <div aria-hidden className="fixed inset-x-0 top-0 z-40 bg-white" style={{ height: "env(safe-area-inset-top)" }} />
      <header className="mx-auto flex max-w-md items-center gap-1 px-4 pt-1.5 lg:max-w-5xl lg:pt-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/landing/logo.webp" alt="HablaBeat" className="h-8 w-auto lg:h-7" />
        <button onClick={p.onCoins} data-testid="coins" aria-label={`${p.coins} coins. Open the bunny's closet`} className="ml-auto min-h-[44px] rounded-full px-2.5 font-semibold active:scale-95 transition-transform">💰 {p.coins.toLocaleString()}</button>
        <button onClick={p.onPassport} data-testid="streak" aria-label={`${p.streak} day streak. ${p.songDone ? "Today's song is done" : "Finish a song today to add a day"}`} className="min-h-[44px] rounded-full pl-2 font-semibold active:scale-95 transition-transform"><span style={p.songDone ? undefined : { filter: "grayscale(1)", opacity: 0.55 }}>🔥</span> {p.streak}</button>
      </header>
      {/* The route: one chip per country */}
      <nav aria-label="Your route" ref={strip} className="relative flex items-center gap-2 overflow-x-auto px-4 pt-1 pb-3 lg:px-10 lg:pt-1 lg:pb-3" style={{ scrollbarWidth: "none" }}>
        {stops.map((s, i) => {
          return (
            <React.Fragment key={s.id}>
              {i > 0 && <span aria-hidden className="shrink-0 text-lg font-bold text-slate-400">{stops[i - 1].done === stops[i - 1].songs.length ? "→" : "···"}</span>}
              <button onClick={() => p.onStop(i, null)} aria-current={i === index ? "true" : undefined}
                className="flex min-h-[60px] shrink-0 lg:min-h-[54px] items-center gap-2.5 rounded-2xl px-3.5 text-left active:scale-95 transition-transform"
                style={i === index ? { background: "#e6f1fd", border: "2px solid #0A75D3" } : { background: "#fff", border: "1px solid #d5dce6", boxShadow: "0 2px 6px rgba(15,23,42,.06)" }}>
                <span className="text-3xl leading-none lg:text-2xl" aria-hidden>{s.flag}</span>
                <span>
                  <span className="block whitespace-nowrap font-semibold leading-tight">{s.country}</span>
                  <span className="flex items-center gap-1 whitespace-nowrap text-sm text-slate-600">
                    <span>{s.topic}</span> <span aria-hidden>·</span>
                    {s.songs.length} {s.songs.length === 1 ? "song" : "songs"}
                  </span>
                </span>
              </button>
            </React.Fragment>
          )
        })}
      </nav>

      <div className="mx-auto max-w-md px-4 lg:max-w-5xl">
        <div className="hidden lg:block">{p.review}</div>
        <article key={stop.id} onAnimationEnd={(e) => { if (e.target === e.currentTarget) p.onSlideEnd() }}
          className={`relative overflow-hidden rounded-3xl bg-[#dcebfa] lg:grid lg:bg-white lg:grid-cols-[4fr_5fr] ${p.slide === "left" ? "hero-slide-from-right" : p.slide === "right" ? "hero-slide-from-left" : ""}`}
          style={{ boxShadow: "0 10px 30px rgba(15,23,42,.12)" }}>
          {/* On phones the painting fills the card and everything sits on top of it */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/images/backgrounds/song-${shown.number}.webp`} alt="" draggable={false} className="absolute inset-x-0 top-0 h-[60dvh] w-full object-cover lg:hidden" style={{ objectPosition: "50% 75%", maskImage: "linear-gradient(#000 70%, transparent)", WebkitMaskImage: "linear-gradient(#000 70%, transparent)" }} />
          {/* Picture */}
          <div className="relative h-[25dvh] min-h-36 lg:h-full lg:min-h-[min(600px,calc(100dvh-202px))]" style={{ touchAction: "pan-y" }}
            onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }}
            onTouchEnd={(e) => swipe(e.changedTouches[0].clientX, e.changedTouches[0].clientY)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/images/backgrounds/song-${shown.number}.webp`} alt="" draggable={false} className="absolute inset-0 hidden h-full w-full object-cover lg:block" style={{ objectPosition: "50% 60%" }} />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-32 lg:h-40" style={{ background: "linear-gradient(180deg,rgba(255,255,255,.92) 0%,rgba(255,255,255,.78) 55%,rgba(255,255,255,0) 100%)" }} />
            <div className="relative px-5 pt-5 lg:pt-5">
              <h1 className="text-2xl font-extrabold leading-none tracking-tight lg:text-3xl">{stop.country}</h1>
              <p className="mt-1.5 font-medium text-slate-800">{stop.flag} Stop {index + 1}: {stop.place}</p>
            </div>
            {!p.bunnyHidden && (
              <button onClick={tapBunny} aria-label={`Watch the bunny in ${stop.country}`} className="absolute bottom-3 right-5 active:scale-90 transition-transform">
                <Bunny className="h-16 w-16 lg:h-20 lg:w-20" style={{ filter: "drop-shadow(0 0 8px rgba(255,255,255,.9))" }} />
              </button>
            )}
            {p.bunnyOverlay}
          </div>

          {/* Songs */}
          <div className="relative px-3 pb-3 lg:px-7 lg:py-4 [@media(max-height:760px)]:lg:py-3">
            <div className="hidden items-center gap-x-1 lg:mb-1 lg:flex [@media(max-height:760px)]:lg:mb-3.5">
              <h2 className="text-2xl font-extrabold leading-tight tracking-tight">{shown.title}</h2>
              <button onClick={() => p.onFavorite(shown.number)} aria-pressed={p.favorites.has(shown.number)} aria-label="Favorite"
                className="grid h-11 w-11 shrink-0 place-items-center text-2xl active:scale-90 transition-transform">{p.favorites.has(shown.number) ? "🌟" : "☆"}</button>
              <div className="ml-auto">{pad}</div>
            </div>

            <div className="rounded-2xl bg-white px-4 pb-1 pt-3.5 shadow-lg lg:contents">
            <h3 className="mb-2 text-lg font-bold lg:mb-4 lg:text-sm lg:font-medium lg:text-slate-600 [@media(max-height:760px)]:lg:sr-only">Songs<span className="hidden lg:inline"> at this stop</span></h3>
            <ol>
              {stop.songs.map((s, i) => {
                const done = played(s.number)
                if (s === current) {
                  const note = p.downloadNote(s.number)
                  return (
                    <li key={s.number} className="relative pb-3 lg:pb-1.5 [@media(max-height:760px)]:lg:pb-0">
                      {rail(i === stop.songs.length - 1)}
                      <div className="relative -mx-1 rounded-2xl p-3 pl-[14px] lg:-mx-2 lg:pl-[18px] lg:pt-3.5" style={{ background: "#e6f1fd", border: "2px solid #0A75D3", boxShadow: "0 3px 10px rgba(10,117,211,.14)" }}>
                        <span className="absolute -top-3 right-12 hidden rounded-full lg:block px-3 py-1 text-xs font-semibold text-white" style={{ background: "#0A75D3" }}>{done ? "Play again" : "Current song"}</span>
                        <div className="flex gap-3">
                          <Note color="#0A75D3" />
                          <div className="min-w-0 flex-1 lg:pr-16">
                            <p className="text-xs font-semibold lg:hidden" style={{ color: "#075AA3" }}>{done ? "Play again" : "Current song"}</p>
                            <p className="text-lg font-bold leading-tight">{i + 1}. {s.title}</p>
                            <p className="text-sm text-slate-700">{p.topics[s.number]}</p>
                          </div>
                          <button onClick={() => p.onFavorite(s.number)} aria-pressed={p.favorites.has(s.number)} aria-label="Favorite" className="-mr-1 -mt-1 grid h-11 w-11 shrink-0 place-items-center text-2xl active:scale-90 transition-transform lg:hidden">{p.favorites.has(s.number) ? "🌟" : "☆"}</button>
                        </div>
                        <Bunny className="absolute right-5 top-4 hidden h-12 w-12 lg:block" />
                        <div className="relative mt-2.5 flex gap-2">
                          <button onClick={() => p.onPlay(s.number)} className="min-h-[52px] flex-1 rounded-2xl text-lg font-bold lg:min-h-[46px] text-white active:scale-[.98] transition-transform" style={{ background: "#0A75D3" }}><span aria-hidden>▶</span> ¡Vamos!</button>
                          <button onClick={() => p.onSing(s.number)} aria-label="Sing it" className="min-h-[52px] w-14 rounded-2xl bg-white text-2xl lg:min-h-[46px] active:scale-95 transition-transform" style={{ border: "2px solid #0A75D3" }}>🎤</button>
                        </div>
                        {note && <p className="mt-2 text-center text-sm text-slate-700">{note}</p>}
                      </div>
                    </li>
                  )
                }
                const text = (
                  <>
                    <span className="relative z-[1] ml-2.5 bg-white py-0.5"><Note color="#64748b" /></span>
                    <span className="min-w-0 flex-1 lg:flex lg:flex-wrap lg:items-baseline lg:gap-x-2.5">
                      <span className="block font-semibold leading-tight">{i + 1}. {s.title}</span>
                      <span className="flex items-center gap-1.5 text-sm text-slate-600">{done && <span className="hidden items-center gap-1.5 lg:flex"><Check /> Completed</span>}<span className={done ? "lg:hidden" : ""}>{p.topics[s.number]}</span>{done && <span className="sr-only lg:hidden">, completed</span>}</span>
                    </span>
                  </>
                )
                return (
                  <li key={s.number} className="relative pb-3 lg:pb-1.5 [@media(max-height:760px)]:lg:pb-0">
                    {rail(i === stop.songs.length - 1)}
                      <button onClick={() => p.onPick(s.number)} className="flex min-h-[48px] w-full items-center gap-3 text-left lg:min-h-[38px] active:scale-[.98] transition-transform">
                        {text}
                        {done && <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-green-700 text-sm font-bold text-white">✓</span>}
                      </button>
                  </li>
                )
              })}
              {/* The bonus game. On phones it is a tile under Practice. */}
              <li className="hidden lg:block">
                <button onClick={p.onExplorer} className="flex min-h-[48px] w-full items-center gap-3 rounded-2xl lg:min-h-[38px] text-left active:scale-[.98] transition-transform">
                  <span className="ml-2.5 text-2xl leading-none" aria-hidden>🌍</span>
                  <span className="flex-1 lg:flex lg:flex-wrap lg:items-baseline lg:gap-x-2.5"><span className="block font-semibold leading-tight">{stop.songs.length + 1}. {stop.place} Explorer</span><span className="text-sm text-slate-600">Bonus game</span></span>
                  <span className="rounded-full px-4 py-2 text-sm font-semibold lg:py-1.5" style={{ background: "#e6f1fd", color: "#0A5CA8" }}>Play</span>
                </button>
              </li>
            </ol>
            </div>

            <div className="hidden lg:block">{p.cards(false)}</div>

            <section aria-labelledby="practice" className="mt-3 rounded-2xl bg-white p-4 pt-3.5 shadow-lg lg:hidden">
              <h3 id="practice" className="mb-2 text-lg font-bold">Practice</h3>
              {p.review}
              <div className="grid grid-cols-3 gap-2">
                {p.cards(true)}
                <Tile icon="🌍" title="Explorer" note="Bonus game" onClick={p.onExplorer} />
                <Tile icon="🕺" title="Dance pad" note="Connect" onClick={p.onPad} />
              </div>
            </section>

            {finished && stops[index + 1] && (
              <button onClick={() => p.onStop(index + 1, "left")} className="mt-3 min-h-[52px] w-full rounded-2xl text-lg font-bold lg:min-h-[46px] text-white active:scale-[.98] transition-transform" style={{ background: "#0A75D3" }}>Next stop: {stops[index + 1].country} {stops[index + 1].flag}</button>
            )}
          </div>
        </article>
      </div>
    </div>
  )
}
