"use client"

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { BAR_ROOM } from "./bottom-nav"
import Bunny from "./bunny"
import { PAD_AT } from "./pad-nav"
import { placeInSpanish, TITLE_IN_ENGLISH } from "@/lib/songs/titles"
import { NOTE, type ExploreProps } from "./explore-view"

const BLUE = "#0A75D3"
const NAME = "rgba(255,255,255,.9)"
// A white glow, so the title stays readable on any painting
const HALO = "0 0 3px #fff, 0 0 6px #fff, 0 0 12px rgba(255,255,255,.9)"

// How far each circle sits from the middle, as a share of the screen's width, so the path winds down the screen
const BEND = [0, -0.14, -0.2, -0.12, 0.04, 0.16, 0.2, 0.1]
const bend = (step: number) => `translateX(calc(${BEND[step % BEND.length]} * min(100vw, 460px)))`
// The country crossing this line (as a share of the path's height) is the one you're in
const LINE = 0.35

const LOOK = {
  // Pale, so the blue bunny stands out on it
  now: { background: "#e3f0fd", color: BLUE, "--edge": BLUE },
  open: { background: "#fff", color: "#334155", "--edge": "#b6c2d1" },
} as unknown as Record<string, React.CSSProperties>

/** The painting behind everything. The last one stays underneath while the next fades in. */
function Painting({ song }: { song: number }) {
  const [pair, setPair] = useState({ now: song, before: song })
  if (pair.now !== song) setPair({ now: song, before: pair.now })
  const [ready, setReady] = useState(song)
  return (
    <>
      {[pair.before, pair.now].filter((n, i, all) => all.indexOf(n) === i).map((n) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={n} src={`/images/backgrounds/song-${n}.webp`} alt="" draggable={false} onLoad={() => setReady(n)}
          className="fixed inset-0 h-full w-full object-cover" style={n === pair.now ? { opacity: ready === n || n === pair.before ? 1 : 0, transition: "opacity 320ms ease-out" } : undefined} />
      ))}
    </>
  )
}

/** On every song you've finished. */
const Trophy = ({ className }: { className: string }) => <span aria-hidden data-testid="trophy" className={`grid h-8 w-8 place-items-center rounded-full bg-white text-[17px] leading-none ${className}`} style={{ border: "2px solid #f2b93b", boxShadow: "0 2px 6px rgba(15,23,42,.25)" }}>🏆</span>

const BUNNY = 88

/** Sits on the circle you're on, covering its number, and hops to the next one when it changes. */
function HoppingBunny({ spot, trophy, hidden, label, onTap }: { spot: string; trophy: boolean; hidden: boolean; label: string; onTap: (at: { x: number; y: number }) => void }) {
  const me = useRef<HTMLButtonElement>(null)
  const body = useRef<HTMLSpanElement>(null)
  const was = useRef<{ x: number; y: number } | null>(null)

  useLayoutEffect(() => {
    const el = me.current, box = el?.parentElement
    const place = () => {
      const circle = box?.querySelector<HTMLElement>(`[data-spot="${spot}"] .path-node`)
      if (!el || !box || !circle) return null
      const c = circle.getBoundingClientRect(), b = box.getBoundingClientRect()
      const to = { x: c.left - b.left + c.width / 2 - BUNNY / 2, y: c.bottom - b.top + box.scrollTop - BUNNY + 1 }
      el.style.left = `${to.x}px`
      el.style.top = `${to.y}px`
      return to
    }
    // Mid-hop, start from where the bunny is right now
    const now = was.current && el && box ? el.getBoundingClientRect() : null
    const from = now && box ? { x: now.left - box.getBoundingClientRect().left, y: now.top - box.getBoundingClientRect().top + box.scrollTop } : null
    el?.getAnimations().forEach((a) => a.cancel())
    body.current?.getAnimations().forEach((a) => a.cancel())
    const to = place()
    if (to && from && el && body.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const far = Math.hypot(from.x - to.x, from.y - to.y)
      if (far > 8) {
        // One hop per circle, up to four for a long trip
        const hops = Math.min(4, Math.max(1, Math.round(far / 150)))
        const each = hops === 1 ? 480 : 280
        el.animate([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` }, { transform: "none" }], { duration: each * hops, easing: hops === 1 ? "cubic-bezier(.45,.05,.55,.95)" : "ease-in-out" })
        body.current.animate([
          { transform: "scale(1.16,.8)", offset: 0 },
          { transform: "translateY(-14px) scale(.92,1.1)", offset: 0.18, easing: "ease-out" },
          { transform: "translateY(-46px) scale(1)", offset: 0.5, easing: "ease-in" },
          { transform: "translateY(0) scale(.95,1.06)", offset: 0.8 },
          { transform: "scale(1.16,.82)", offset: 0.9 },
          { transform: "none", offset: 1 },
        ], { duration: each, iterations: hops })
        // The circle gives a little under the landing
        box?.querySelector(`[data-spot="${spot}"] .path-node`)?.animate([{ transform: "none" }, { transform: "translateY(5px)" }, { transform: "none" }], { duration: 200, delay: each * hops * 0.86 })
      }
    }
    if (to) was.current = to
    window.addEventListener("resize", place)
    return () => window.removeEventListener("resize", place)
  }, [spot])

  return (
    <button ref={me} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onTap({ x: r.left + r.width / 2, y: r.top + r.height / 2 }) }} aria-label={label} data-testid="path-bunny" data-pad-left="[data-pad-here]" data-pad-down="[data-pad-here]" data-pad-right="[data-pad-play]"
      className={`absolute z-[1] rounded-2xl ${hidden ? "invisible" : ""}`}>
      <span ref={body} className="block" style={{ transformOrigin: "50% 100%" }}><Bunny className="h-[88px] w-[88px]" style={{ filter: "drop-shadow(0 0 7px rgba(255,255,255,.95))" }} /></span>
      {trophy && <Trophy className="absolute -right-2 top-2.5" />}
    </button>
  )
}

/** Home on a phone: one long path of songs through every country. Scrolling moves you from country to country. */
export default function StopPhone(p: ExploreProps) {
  const stop = p.stops[p.index]
  const played = (n: number) => p.playedSongs.has(n)
  const song = stop.songs.find((s) => s.number === p.picked) ?? stop.songs.find((s) => !played(s.number)) ?? stop.songs[0]

  // The row of countries keeps the current one in the middle
  const tour = useRef<HTMLDivElement>(null)
  const tourMoved = useRef(false)
  useEffect(() => {
    const box = tour.current
    const card = box?.querySelector<HTMLElement>("[aria-current]")
    if (box && card) box.scrollTo({ left: card.offsetLeft - (box.clientWidth - card.offsetWidth) / 2, behavior: tourMoved.current ? "smooth" : "auto" })
    tourMoved.current = true
  }, [p.index])

  const path = useRef<HTMLDivElement>(null)
  // With a dance pad or arrow keys, the bunny goes wherever the highlight goes, even before that song is picked
  const [visit, setVisit] = useState<string | null>(null)
  useEffect(() => {
    const box = path.current
    const follow = (e: Event) => { const spot = (e.target as HTMLElement).closest<HTMLElement>("[data-spot]")?.dataset.spot; if (spot) setVisit(spot) }
    box?.addEventListener(PAD_AT, follow)
    return () => box?.removeEventListener(PAD_AT, follow)
  }, [])
  // The country the path is showing. When the app picks another one, the path scrolls there.
  const showing = useRef(-1)
  // While the path scrolls by itself, passing countries are not selected
  const gliding = useRef<ReturnType<typeof setTimeout> | null>(null)
  const settle = (ms: number) => {
    if (gliding.current) clearTimeout(gliding.current)
    gliding.current = setTimeout(() => { gliding.current = null }, ms)
  }
  const release = () => { if (gliding.current) clearTimeout(gliding.current); gliding.current = null }
  useEffect(() => release, [])

  const glide = useCallback((top: number, smooth: boolean) => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    settle(400)
    path.current?.scrollTo({ top, behavior: smooth && !calm ? "smooth" : "auto" })
  }, [])
  const toSong = useCallback((n: number, smooth: boolean) => {
    const box = path.current
    const node = box?.querySelector<HTMLElement>(`[data-song="${n}"]`)
    if (box && node) glide(node.offsetTop + node.offsetHeight / 2 - box.clientHeight * 0.45, smooth)
  }, [glide])

  useLayoutEffect(() => {
    const box = path.current
    if (!box || showing.current === p.index) return
    const first = showing.current < 0
    const near = Math.abs(showing.current - p.index) <= 3
    showing.current = p.index
    setVisit(null)
    const section = box.querySelector<HTMLElement>(`[data-stop="${p.index}"]`)
    const node = box.querySelector<HTMLElement>(`[data-song="${song.number}"]`)
    if (!section || !node) return
    // Start at the top of the country, unless the current song would be out of sight
    if (node.offsetTop + node.offsetHeight - section.offsetTop > box.clientHeight) toSong(song.number, !first && near)
    else glide(section.offsetTop, !first && near)
  }, [p.index, song.number, glide, toSong])

  const onScroll = () => {
    const box = path.current
    if (!box) return
    if (gliding.current) return settle(140)
    const line = box.scrollTop + box.clientHeight * LINE
    let at = 0
    box.querySelectorAll<HTMLElement>("[data-stop]").forEach((el, i) => { if (el.offsetTop <= line) at = i })
    if (at === showing.current) return
    showing.current = at
    // Scrolled away from where the bunny was: it catches up with you
    setVisit((v) => (v && (v[0] === "g" ? Number(v.slice(1)) : p.stops.findIndex((x) => x.songs.some((y) => v === `s${y.number}`))) === at ? v : null))
    p.onStop(at, null)
  }

  const pick = (stopIndex: number, n: number) => {
    showing.current = stopIndex
    setVisit(null)
    p.onPick(n)
    toSong(n, true)
  }

  /** The bunny hops onto a country's bonus game. Play starts it. */
  const visitWorld = (stopIndex: number) => {
    showing.current = stopIndex
    if (stopIndex !== p.index) p.onStop(stopIndex, null)
    setVisit(`g${stopIndex}`)
    const box = path.current, node = box?.querySelector<HTMLElement>(`[data-spot="g${stopIndex}"]`)
    if (box && node) glide(node.offsetTop + node.offsetHeight / 2 - box.clientHeight * 0.45, true)
  }

  const bunnyAt = visit ?? `s${song.number}`
  // On a bonus game, the top of the page names the place instead of a song
  const bonus = bunnyAt[0] === "g" ? p.stops[Number(bunnyAt.slice(1))] : null
  // Names the song under the bunny straight away, a moment before it is picked
  const at = p.stops.find((x) => bunnyAt === `s${song.number}` ? x === stop : x.songs.some((y) => bunnyAt === `s${y.number}`)) ?? stop
  const named = at.songs.find((y) => bunnyAt === `s${y.number}`) ?? song
  const heading = bonus ? placeInSpanish(bonus.place) : named.title
  let step = -1
  return (
    <div data-testid="explore" className="relative flex flex-col overflow-hidden bg-white text-slate-900" style={{ height: "calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom))", paddingBottom: BAR_ROOM }}>
      <Painting song={song.number} />
      {/* Keeps the painting out from under the clock and camera */}
      <div aria-hidden className="fixed inset-x-0 top-0 z-40 bg-white" style={{ height: "env(safe-area-inset-top)" }} />
      <header className="relative shrink-0 bg-white px-4">{p.stats}</header>

      {/* Where you are. Always the same height, so the path never jumps */}
      <div data-pad-down="[data-pad-here]" className="relative flex h-[80px] shrink-0 items-start gap-2 px-4 pt-1.5" style={{ background: "linear-gradient(180deg,rgba(255,255,255,.88) 0,rgba(255,255,255,.76) 82%,rgba(255,255,255,0) 100%)" }}>
        <div className="min-w-0 flex-1" style={{ textShadow: HALO }}>
          <div className="flex min-h-[28px] items-center">
            <h1 lang="es" className={`line-clamp-2 font-extrabold leading-tight tracking-tight ${heading.length > 28 ? "text-[17px]" : heading.length > 18 ? "text-[20px]" : "text-[23px]"}`} aria-live="polite">{heading}</h1>
            {!bonus && <button onClick={() => p.onFavorite(named.number)} aria-pressed={p.favorites.has(named.number)} aria-label="Favorite" data-pad-right='[aria-label^="Watch the bunny"]' className="-my-2 grid h-11 w-11 shrink-0 place-items-center text-2xl active:scale-90 transition-transform">{p.favorites.has(named.number) ? "🌟" : "☆"}</button>}
          </div>
          {!bonus && <p className="truncate text-[15px] font-medium text-slate-800">{TITLE_IN_ENGLISH[named.number]}</p>}
        </div>
        {p.review}
      </div>

      {/* The path */}
      <div ref={path} data-testid="song-path" data-pad-list="" data-pad-left='[aria-label="Favorite"], [data-testid="streak"]' data-pad-right="[data-pad-play]" data-pad-down="[data-pad-play]" data-pad-up='[aria-label="Favorite"], [data-testid="streak"]' onScroll={onScroll} onTouchStart={release}
        className="song-path relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain" style={{ WebkitOverflowScrolling: "touch" }}>
        {p.stops.map((c, ci) => (
          <section key={c.id} data-stop={ci} aria-label={c.country} className={ci > 0 ? "pb-3 pt-2" : "pb-3 pt-9"}>
            {ci > 0 && (
              <div className="mb-[34px] flex items-center gap-3 px-6">
                <span aria-hidden className="h-[3px] flex-1 rounded-full bg-white/80" />
                <h3 className="rounded-full px-4 py-1.5 text-[15px] font-bold" style={{ background: NAME }}>{c.flag} {c.country} <span className="font-medium text-slate-700">· {c.topic}</span></h3>
                <span aria-hidden className="h-[3px] flex-1 rounded-full bg-white/80" />
              </div>
            )}
            <ol>
              {c.songs.map((s) => {
                step++
                const shift = bend(step)
                const here = ci === p.index && s === song
                const sits = bunnyAt === `s${s.number}`
                const done = played(s.number)
                return (
                  <li key={s.number} data-song={s.number} data-spot={`s${s.number}`} className="relative mb-[36px] flex justify-center">
                    <div className="relative" style={{ transform: shift }}>
                      <button onClick={() => pick(ci, s.number)} data-pad-item="" data-pad-then="[data-pad-play]" data-pad-first={sits || undefined} data-pad-here={sits || undefined} data-pad-auto={here ? undefined : ""} aria-current={sits ? "true" : undefined} aria-label={`${s.number}. ${s.title}${done ? ", completed" : ""}`} className="relative flex flex-col items-center">
                        <span aria-hidden className="path-node relative flex h-[68px] w-[76px] items-center justify-center gap-0.5 rounded-[50%]" style={LOOK[sits ? "now" : "open"]}>
                          <span className={`font-extrabold leading-none tabular-nums ${s.number > 9 ? "text-[26px] tracking-tight" : "text-[30px]"}`}>{s.number}</span>
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d={NOTE} /></svg>
                          {done && !sits && <Trophy className="absolute -right-2 -top-2" />}
                        </span>
                      </button>
                    </div>
                  </li>
                )
              })}
              {(() => {
                step++
                return (
                  <li data-spot={`g${ci}`} className="relative mb-[36px] flex justify-center">
                    <button data-pad-item="" data-pad-then="[data-pad-play]" data-pad-first={bunnyAt === `g${ci}` || undefined} data-pad-here={bunnyAt === `g${ci}` || undefined} aria-current={bunnyAt === `g${ci}` ? "true" : undefined} onClick={() => visitWorld(ci)} aria-label={`${placeInSpanish(c.place)}, bonus game`} className="relative flex flex-col items-center" style={{ transform: bend(step) }}>
                      <span aria-hidden className="path-node grid h-[68px] w-[76px] place-items-center rounded-[50%] text-[34px] leading-none" style={{ background: "#fcd34d", "--edge": "#c98a0c" } as React.CSSProperties}>🌍</span>
                    </button>
                  </li>
                )
              })()}
            </ol>
          </section>
        ))}
        <HoppingBunny spot={bunnyAt} trophy={!bonus && played(named.number)} hidden={p.bunnyHidden} label={`Watch the bunny in ${stop.country}`} onTap={p.onBunny} />
      </div>

      {/* Always within reach of the thumb */}
      <div data-pad-up="[data-pad-here]" data-pad-down='nav[aria-label="Your route"] [aria-current]' className="relative flex shrink-0 gap-2 px-4 pb-2 pt-1">
        <button data-pad-play="" onClick={() => (bonus ? p.onExplorer(bonus.country) : p.onPlay(song.number))} className="flex min-h-[56px] flex-[2] items-center justify-center gap-2 rounded-full text-xl font-bold text-white active:scale-[.98] transition-transform" style={{ background: BLUE }}>
          <svg width="18" height="20" viewBox="0 0 18 20" fill="currentColor" aria-hidden><path d="M2 1.6v16.8a1.2 1.2 0 0 0 1.8 1L17 11a1.2 1.2 0 0 0 0-2L3.8 .6A1.2 1.2 0 0 0 2 1.6Z" /></svg>{bonus ? "Adventure" : "Play"}
        </button>
        {!bonus && <button onClick={() => p.onSing(song.number)} className={SIDE}><span aria-hidden className="text-xl leading-none">🎤</span>Sing</button>}
        {!bonus && p.cards(song)}
      </div>

      {/* The countries. The one you've scrolled to is selected */}
      <nav aria-label="Your route" data-pad-up="[data-pad-play]" ref={tour} className="relative flex shrink-0 overflow-x-auto px-4 pb-1" style={{ scrollbarWidth: "none" }}>
        {p.stops.map((s, i) => (
          <Fragment key={s.id}>
            {i > 0 && <span aria-hidden className="w-5 shrink-0 self-center text-center text-sm font-bold leading-none text-white" style={{ textShadow: "0 0 3px rgba(15,23,42,.8)" }}>•••</span>}
            <button onClick={() => p.onStop(i, null)} aria-current={i === p.index ? "true" : undefined}
              className="flex min-h-[52px] shrink-0 items-center gap-2 rounded-2xl px-3 py-1.5 text-left active:scale-95 transition-transform" style={i === p.index ? { background: "#e6f1fd", border: `2px solid ${BLUE}` } : { background: NAME, border: "2px solid transparent" }}>
              <span aria-hidden className="text-2xl leading-none">{s.flag}</span>
              <span className="whitespace-nowrap">
                <span className="block text-sm font-bold leading-tight">{s.country}</span>
                <span className="block text-xs leading-snug text-slate-700">{s.topic} · {s.songs.length} {s.songs.length === 1 ? "song" : "songs"}</span>
              </span>
            </button>
          </Fragment>
        ))}
      </nav>
      {p.bunnyOverlay}
    </div>
  )
}

export const SIDE = "flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl bg-white/95 text-[13px] leading-none font-bold text-slate-900 active:scale-95 transition-transform"
