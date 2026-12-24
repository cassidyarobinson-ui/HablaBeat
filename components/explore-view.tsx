"use client"

import React, { useEffect, useRef } from "react"

export type Stop = {
  id: string
  country: string
  flag: string
  place: string
  songs: { number: number; title: string }[]
  done: number
}

/** Stops open in order: up to the furthest one played, plus the next one once
 *  a stop is finished. Every song stays playable from All songs. */
export function openStops(stops: Stop[]): boolean[] {
  const furthest = stops.reduce((max, s, i) => (s.done > 0 ? i : max), 0)
  return stops.map((_, i) => i <= furthest || (stops[i - 1].done === stops[i - 1].songs.length))
}

const NOTE = "M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
const Note = ({ color }: { color: string }) => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={NOTE} /></svg>
)
const Lock = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="#64748b" aria-hidden className="inline-block shrink-0"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h1Zm2.5 0h5V7a2.5 2.5 0 0 0-5 0v3Z" /></svg>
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
  onMap: () => void
  more: { icon: string; label: string; onClick: () => void }[]
}

export default function ExploreView(p: Props) {
  const { stops, index } = p
  const stop = stops[index]
  const open = openStops(stops)
  const isOpen = open[index]
  const finished = stop.done === stop.songs.length
  const played = (n: number) => p.playedSongs.has(n)
  const next = stop.songs.find((s) => !played(s.number))
  const current = !isOpen ? null : stop.songs.find((s) => s.number === p.picked) ?? next ?? null
  const shown = current ?? stop.songs[0]
  // Where to send someone who is looking at a locked stop.
  const goTo = Math.max(0, stops.findIndex((s, i) => open[i] && s.done < s.songs.length))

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
      {/* The route: one chip per country */}
      <nav aria-label="Your route" ref={strip} className="relative flex items-center gap-2 overflow-x-auto px-4 pt-5 pb-4 lg:px-10" style={{ scrollbarWidth: "none" }}>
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
                    {done ? <><Check /> Done</> : !open[i] ? <><Lock /> {open[i - 1] ? "Next" : "Locked"}</> : i === index ? <><span aria-hidden className="text-xs">📍</span> Active</> : `${s.done} of ${s.songs.length}`}
                  </span>
                </span>
              </button>
            </React.Fragment>
          )
        })}
      </nav>

      <div className="mx-auto max-w-md px-4 lg:max-w-5xl">
        <article key={stop.id} onAnimationEnd={(e) => { if (e.target === e.currentTarget) p.onSlideEnd() }}
          className={`overflow-hidden rounded-3xl bg-white lg:grid lg:grid-cols-2 ${p.slide === "left" ? "hero-slide-from-right" : p.slide === "right" ? "hero-slide-from-left" : ""}`}
          style={{ boxShadow: "0 10px 30px rgba(15,23,42,.12)" }}>
          {/* Picture */}
          <div className="relative h-60 lg:h-full lg:min-h-[600px]" style={{ touchAction: "pan-y" }}
            onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }}
            onTouchEnd={(e) => swipe(e.changedTouches[0].clientX, e.changedTouches[0].clientY)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/images/backgrounds/song-${shown.number}.webp`} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: "50% 60%" }} />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-40" style={{ background: "linear-gradient(180deg,rgba(255,255,255,.92) 0%,rgba(255,255,255,.78) 55%,rgba(255,255,255,0) 100%)" }} />
            <div className="relative px-5 pt-5">
              <h1 className="pr-24 text-3xl font-black uppercase leading-none tracking-tight">{stop.country}</h1>
              <p className="mt-1.5 text-lg font-semibold">{stop.flag} Stop {index + 1}: {stop.place}</p>
            </div>
            <button onClick={p.onMap} className="absolute right-4 top-4 flex min-h-[44px] items-center gap-1.5 rounded-full bg-white px-4 font-extrabold active:scale-95 transition-transform" style={{ boxShadow: "0 2px 8px rgba(15,23,42,.2)" }}><span aria-hidden>🗺️</span> Map</button>
            {!p.bunnyHidden && (
              <button onClick={tapBunny} aria-label={`Watch the bunny in ${stop.country}`} className="absolute bottom-4 right-5 active:scale-90 transition-transform">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/me-bunny.svg" alt="" className="h-16 w-16 lg:h-24 lg:w-24" style={{ filter: "drop-shadow(0 0 8px rgba(255,255,255,.9))" }} />
              </button>
            )}
            {p.bunnyOverlay}
          </div>

          {/* Songs */}
          <div className="px-5 pb-6 pt-5 lg:px-8 lg:py-8">
            <p className="text-sm font-bold uppercase tracking-wide text-slate-600">Topic • {p.topics[shown.number]}</p>
            <div className="flex items-center gap-1">
              <h2 className="text-[1.75rem] font-black leading-tight">{shown.title}</h2>
              <button onClick={() => p.onFavorite(shown.number)} aria-pressed={p.favorites.has(shown.number)} aria-label="Favorite"
                className="grid h-11 w-11 shrink-0 place-items-center text-2xl active:scale-90 transition-transform">{p.favorites.has(shown.number) ? "🌟" : "☆"}</button>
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
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/images/me-bunny.svg" alt="" aria-hidden className="pointer-events-none absolute right-5 top-5 h-14 w-14 max-[350px]:hidden" />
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
                      <span className="flex items-center gap-1.5 text-slate-600">{done ? <><Check /> Completed</> : !isOpen ? <><Lock /> Locked</> : p.topics[s.number]}</span>
                    </span>
                  </>
                )
                return (
                  <li key={s.number} className="relative pb-5">
                    {rail}
                    {isOpen ? (
                      <button onClick={() => p.onPick(s.number)} className="flex min-h-[48px] w-full items-center gap-3 text-left active:scale-[.98] transition-transform">
                        {text}
                        {done && <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-green-700 text-lg font-black text-white">✓</span>}
                      </button>
                    ) : <div className="flex min-h-[48px] items-center gap-3">{text}<Lock size={28} /></div>}
                  </li>
                )
              })}
              {/* The bonus game, open once every song here is done */}
              <li>
                {finished ? (
                  <button onClick={p.onExplorer} className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl text-left active:scale-[.98] transition-transform">
                    <span className="ml-2.5 text-2xl leading-none" aria-hidden>🌍</span>
                    <span className="flex-1"><span className="block text-lg font-extrabold leading-tight">{stop.songs.length + 1}. {stop.place} Explorer</span><span className="text-slate-600">Bonus game unlocked</span></span>
                    <span className="rounded-full px-4 py-2.5 font-extrabold text-white" style={{ background: "#0A75D3" }}>Play</span>
                  </button>
                ) : (
                  <div className="flex min-h-[48px] items-center gap-3">
                    <span className="relative z-[1] ml-2.5 bg-white py-0.5"><Note color="#64748b" /></span>
                    <span className="flex-1"><span className="block text-lg font-extrabold leading-tight">{stop.songs.length + 1}. {stop.place} Explorer</span><span className="flex items-center gap-1.5 text-slate-600"><Lock /> {isOpen && stop.done === stop.songs.length - 1 ? "Locked • Next" : "Locked"}</span></span>
                    <Lock size={28} />
                  </div>
                )}
              </li>
            </ol>

            {finished && stops[index + 1] && (
              <button onClick={() => p.onStop(index + 1, "left")} className="mt-5 min-h-[54px] w-full rounded-2xl text-lg font-extrabold text-white active:scale-[.98] transition-transform" style={{ background: "#0A75D3" }}>Next stop: {stops[index + 1].country} {stops[index + 1].flag}</button>
            )}
            {!isOpen && (
              <div className="mt-5 rounded-2xl p-4 text-center" style={{ background: "#eef4fd" }}>
                <p className="font-semibold">Finish {stops[index - 1].country} to open this stop. You can play any song now from All songs.</p>
                <button onClick={() => p.onStop(goTo, "right")} className="mt-3 min-h-[52px] w-full rounded-2xl text-lg font-extrabold text-white active:scale-[.98] transition-transform" style={{ background: "#0A75D3" }}>Go to {stops[goTo].country}</button>
              </div>
            )}
          </div>
        </article>

        <div className="mt-6 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {p.more.map((m) => (
            <button key={m.label} onClick={m.onClick} className="flex min-h-[54px] items-center gap-2.5 rounded-2xl bg-white px-4 text-left font-bold active:scale-95 transition-transform" style={{ border: "1px solid #d5dce6" }}>
              <span className="text-xl" aria-hidden>{m.icon}</span>{m.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
