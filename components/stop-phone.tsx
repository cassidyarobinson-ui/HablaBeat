"use client"

import { Fragment, useEffect, useRef } from "react"
import { BAR_ROOM } from "./bottom-nav"
import Bunny from "./bunny"
import DownloadIcon from "./download-icon"
import type { ExploreProps } from "./explore-view"

const BLUE = "#0A75D3"
const NAME = "rgba(255,255,255,.88)"
// A white glow, so the title stays readable on any painting
const HALO = "0 0 3px #fff, 0 0 6px #fff, 0 0 12px rgba(255,255,255,.9)"

/** A country on a phone: the painting edge to edge, the songs on top, and everything you tap near the thumb. */
export default function StopPhone(p: ExploreProps) {
  const stop = p.stops[p.index]
  const played = (n: number) => p.playedSongs.has(n)
  const finished = stop.songs.every((s) => played(s.number))
  const song = stop.songs.find((s) => s.number === p.picked) ?? stop.songs.find((s) => !played(s.number)) ?? stop.songs[0]
  const nextStop = finished && p.picked === null ? p.stops[p.index + 1] : undefined

  const tour = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const box = tour.current
    const card = box?.querySelector<HTMLElement>("[aria-current]")
    if (box && card) box.scrollLeft = card.offsetLeft - (box.clientWidth - card.offsetWidth) / 2
  }, [p.index])

  const touch = useRef<{ x: number; y: number } | null>(null)
  const swipe = (x: number, y: number) => {
    const start = touch.current
    touch.current = null
    if (!start) return
    const dx = x - start.x
    if (Math.abs(dx) < 60 || Math.abs(dx) <= Math.abs(y - start.y)) return
    const to = p.index + (dx < 0 ? 1 : -1)
    if (p.stops[to]) p.onStop(to, dx < 0 ? "left" : "right")
  }

  return (
    <div data-testid="explore" className="flex flex-col overflow-x-hidden bg-white text-slate-900" style={{ minHeight: "calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom))", paddingBottom: BAR_ROOM }}>
      {/* The painting fills the screen, behind the tour and the glass bar too */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={song.number} src={`/images/backgrounds/song-${song.number}.webp`} alt="" draggable={false} className="painting-in fixed inset-0 h-full w-full object-cover" />
      {/* Keeps the page from scrolling under the clock and camera */}
      <div aria-hidden className="fixed inset-x-0 top-0 z-40 bg-white" style={{ height: "env(safe-area-inset-top)" }} />
      <header className="relative flex items-center gap-1 bg-white px-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/landing/logo.webp" alt="HablaBeat" className="h-7 w-auto" />
        <button onClick={p.onCoins} data-testid="coins" aria-label={`${p.coins} coins. Open the bunny's closet`} className="ml-auto min-h-[44px] rounded-full px-2.5 font-semibold active:scale-95 transition-transform">💰 {p.coins.toLocaleString()}</button>
        <button onClick={p.onPassport} data-testid="streak" aria-label={`${p.streak} day streak. ${p.songDone ? "Today's song is done" : "Finish a song today to add a day"}`} className="min-h-[44px] rounded-full pl-2 font-semibold active:scale-95 transition-transform"><span style={p.songDone ? undefined : { filter: "grayscale(1)", opacity: 0.55 }}>🔥</span> {p.streak}</button>
      </header>

      <article key={stop.id} onAnimationEnd={(e) => { if (e.target === e.currentTarget) p.onSlideEnd() }}
        onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }}
        onTouchEnd={(e) => swipe(e.changedTouches[0].clientX, e.changedTouches[0].clientY)}
        className={`relative flex flex-1 flex-col overflow-hidden ${p.slide === "left" ? "hero-slide-from-right" : p.slide === "right" ? "hero-slide-from-left" : ""}`} style={{ touchAction: "pan-y" }}>
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg,rgba(255,255,255,.82) 0,rgba(255,255,255,.58) 80px,rgba(255,255,255,0) 130px)" }} />

        <div className="relative flex items-start gap-2 px-4 pt-3">
          <div className="min-w-0 flex-1 text-balance" style={{ textShadow: HALO }}>
            <h1 className="text-sm font-semibold leading-tight">{stop.flag} {stop.country} · {stop.topic}</h1>
            <div>
              <h2 className="inline text-2xl font-extrabold leading-tight tracking-tight">{song.title}</h2>
              <button onClick={() => p.onFavorite(song.number)} aria-pressed={p.favorites.has(song.number)} aria-label="Favorite" className="-my-2 inline-grid h-11 w-11 place-items-center align-middle text-2xl active:scale-90 transition-transform">{p.favorites.has(song.number) ? "🌟" : "☆"}</button>
            </div>
            <p className="text-sm font-medium text-slate-800">{p.topics[song.number]}</p>
          </div>
          {p.review}
        </div>

        {/* Songs: a soft fade keeps the names readable without hiding the painting */}
        <div className="relative mt-auto px-4 pb-3 pt-14 [@media(max-height:700px)]:pt-7" style={{ background: "linear-gradient(180deg,rgba(255,255,255,0) 0,rgba(255,255,255,.3) 100%)" }}>
          <div className="flex items-end gap-3">
            <ol aria-label="Songs at this stop" className="min-w-0 flex-1">
              {stop.songs.map((s, i) => {
                const on = s === song && !nextStop
                const done = played(s.number)
                return (
                  <li key={s.number} className="relative flex items-center py-[3px]">
                    <span aria-hidden className="absolute left-[17px] top-1/2 h-full w-0.5 bg-slate-500" />
                    <button onClick={() => p.onPick(s.number)} aria-current={on ? "true" : undefined} className="relative flex min-h-[40px] min-w-0 items-center gap-1.5 text-left active:scale-[.98] transition-transform">
                      <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold" style={on ? { background: BLUE, color: "#fff" } : done ? { background: "#15803d", color: "#fff" } : { background: "#fff", border: "1.5px solid #64748b" }}>{done && !on ? "✓" : i + 1}</span>
                      <span className={`text-balance rounded-2xl px-3 py-1 text-[15px] leading-snug ${on ? "font-bold text-white" : "font-semibold"}`} style={{ background: on ? BLUE : NAME }}>{s.title}{p.needsDownload(s.number) && <DownloadIcon />}{done && <span className="sr-only">, completed</span>}</span>
                    </button>
                    {on && !p.bunnyHidden && (
                      <button onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); p.onBunny({ x: r.left + r.width / 2, y: r.top + r.height / 2 }) }} aria-label={`Watch the bunny in ${stop.country}`} className="-my-2 ml-1 shrink-0 active:scale-90 transition-transform">
                        <Bunny className="h-12 w-12" style={{ filter: "drop-shadow(0 0 6px rgba(255,255,255,.9))" }} />
                      </button>
                    )}
                  </li>
                )
              })}
              <li>
                <button onClick={p.onExplorer} className="relative flex min-h-[44px] items-center gap-1.5 text-left active:scale-[.98] transition-transform">
                  <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-lg" style={{ background: "#dbeafe" }}>🌍</span>
                  <span className="rounded-2xl px-3 py-1 text-[15px] font-semibold leading-snug" style={{ background: NAME }}>{stop.place} <span aria-hidden>🏞️</span><span className="sr-only">, bonus game</span></span>
                </button>
              </li>
            </ol>
            <div className="flex shrink-0 flex-col gap-2">
              {p.cards(song)}
              <button onClick={p.onPad} aria-label="Connect dance pad" className={SIDE}><span aria-hidden className="text-xl leading-none">🕺</span><span aria-hidden>Dance pad</span></button>
            </div>
          </div>
          <div className="mt-2 flex gap-3">
            {nextStop ? (
              <button onClick={() => p.onStop(p.index + 1, "left")} className="min-h-[56px] flex-1 rounded-full text-lg font-bold text-white active:scale-[.98] transition-transform" style={{ background: BLUE }}>Next stop: {nextStop.country} {nextStop.flag}</button>
            ) : (
              <>
                <button onClick={() => p.onSing(song.number)} aria-label="Sing it" className="h-14 w-14 shrink-0 rounded-full bg-white text-2xl active:scale-95 transition-transform" style={{ border: `2px solid ${BLUE}` }}>🎤</button>
                <button onClick={() => p.onPlay(song.number)} className="min-h-[56px] flex-1 rounded-full text-xl font-bold text-white active:scale-[.98] transition-transform" style={{ background: BLUE }}>¡Vamos!</button>
              </>
            )}
          </div>
        </div>
        {p.bunnyOverlay}
      </article>

      {/* The country scroll, low enough for a thumb */}
      <section aria-labelledby="tour" className="relative pt-0.5" style={{ background: "linear-gradient(180deg,rgba(255,255,255,.3) 0,rgba(255,255,255,0) 100%)" }}>
        <div className="flex items-center justify-between px-4">
          <h2 id="tour" className="rounded-full px-3 py-1 text-sm font-bold" style={{ background: NAME }}>Your Americas Tour</h2>
          <button onClick={p.onMap} className="flex min-h-[44px] items-center text-sm font-semibold"><span className="rounded-full px-3 py-1" style={{ background: NAME }}>See all {p.stops.length} <span aria-hidden>→</span></span></button>
        </div>
        <nav aria-label="Your route" ref={tour} className="relative flex overflow-x-auto px-4 pb-1" style={{ scrollbarWidth: "none" }}>
          {p.stops.map((s, i) => (
            <Fragment key={s.id}>
              {i > 0 && <span aria-hidden className="w-5 shrink-0 self-center text-center text-sm font-bold leading-none text-white" style={{ textShadow: "0 0 3px rgba(15,23,42,.8)" }}>•••</span>}
              <button onClick={() => p.onStop(i, null)} aria-current={i === p.index ? "true" : undefined}
                className="flex min-w-[92px] shrink-0 flex-col items-start rounded-2xl px-3 py-2.5 text-left active:scale-95 transition-transform [@media(max-height:700px)]:py-1.5" style={i === p.index ? { background: "#e6f1fd", border: `2px solid ${BLUE}` } : { background: NAME, border: "2px solid transparent" }}>
                <span aria-hidden className="text-[26px] leading-none [@media(max-height:700px)]:text-xl">{s.flag}</span>
                <span className="mt-1.5 whitespace-nowrap text-sm font-bold leading-tight [@media(max-height:700px)]:mt-0.5">{s.country}</span>
                <span className="mt-1 whitespace-nowrap text-xs leading-snug text-slate-700 [@media(max-height:700px)]:mt-0">{s.topic} ·<br />{s.songs.length} {s.songs.length === 1 ? "song" : "songs"}</span>
              </button>
            </Fragment>
          ))}
        </nav>
      </section>
    </div>
  )
}

export const SIDE = "flex min-h-[56px] w-[78px] flex-col items-center justify-center gap-0.5 rounded-2xl bg-white/95 py-1.5 text-[11px] leading-tight font-semibold text-slate-900 active:scale-95 transition-transform"
