"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Pause } from "lucide-react"
import { loadPadMapping, readPadState, type PadButton, type PadDirection } from "@/hooks/use-gamepad"
import { setSongPlaying } from "@/lib/songs/downloads"
import { HIT_LINE_POSITION, HIT_WINDOWS, LANE_HEX, NOTE_TRAVEL_TIME, songNotes, type Note, type TimingData } from "./ddr-game"
import { SongLoader, useSongAudio } from "./song-loader"

/**
 * Two players, one computer: the same song and the same steps, side by side.
 * Whoever presses an arrow first is Player 1. Each player can use a dance pad,
 * the arrow keys, the W A S D keys, or tap their own half of a touch screen.
 */

/** "arrows", "wasd", "touch", or "pad0", "pad1"… */
type Device = string
type Side = 0 | 1
type Phase = "join" | "count" | "playing" | "paused" | "done"
type Tally = { coins: number; streak: number; best: number; caught: number }

const LANES: PadDirection[] = ["left", "down", "up", "right"]
const OPPOSITE: Record<PadDirection, PadDirection> = { up: "down", down: "up", left: "right", right: "left" }
const KEYS: Record<string, [Device, PadDirection]> = {
  ArrowLeft: ["arrows", "left"], ArrowDown: ["arrows", "down"], ArrowUp: ["arrows", "up"], ArrowRight: ["arrows", "right"],
  KeyA: ["wasd", "left"], KeyS: ["wasd", "down"], KeyW: ["wasd", "up"], KeyD: ["wasd", "right"],
}
const COLOR = ["#0A75D3", "#C2410C"] as const
const EXIT = 1.5 // seconds a missed word takes to fall away
const HOLD_TO_PAUSE = 1500
const zero = (): Tally => ({ coins: 0, streak: 0, best: 0, caught: 0 })
const deviceName = (d: Device) => (d === "arrows" ? "Arrow keys" : d === "wasd" ? "W A S D keys" : d === "touch" ? "Touch screen" : "Dance pad")

/** 0 or 1 for the winner, null for a tie. More coins, then the longer streak. */
export function winnerOf([a, b]: [Tally, Tally]): Side | null {
  const d = a.coins - b.coins || a.best - b.best
  return d > 0 ? 0 : d < 0 ? 1 : null
}

export default function DuelGame({ songNumber, songTitle, onBack }: { songNumber: number; songTitle: string; onBack: () => void }) {
  const src = useSongAudio(songNumber)
  const [timing, setTiming] = useState<TimingData | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [phase, setPhaseState] = useState<Phase>("join")
  const [players, setPlayers] = useState<[Device | null, Device | null]>([null, null])
  const [tally, setTally] = useState<[Tally, Tally]>([zero(), zero()])
  const [count, setCount] = useState(3)
  const [clock, setClock] = useState("0:00")
  /** Seconds until the first word, while the music plays in. */
  const [intro, setIntro] = useState(0)
  const [lost, setLost] = useState<Side | null>(null)

  const phaseRef = useRef<Phase>("join")
  const playersRef = useRef(players)
  const notes = useRef<[Note[], Note[]]>([[], []])
  const scores = useRef<[Tally, Tally]>([zero(), zero()])
  const audio = useRef<HTMLAudioElement | null>(null)
  const boards = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)]
  const drawn = useRef<[Map<string, HTMLElement>, Map<string, HTMLElement>]>([new Map(), new Map()])
  const setPhase = useCallback((p: Phase) => { phaseRef.current = p; setPhaseState(p) }, [])

  useEffect(() => {
    let live = true
    setFailed(false)
    fetch(`/timing/song-${songNumber}.json`)
      .then((r) => { if (!r.ok) throw new Error(`Timing ${r.status}`); return r.json() })
      .then((d: TimingData) => { if (live) setTiming(d) })
      .catch(() => { if (live) setFailed(true) })
    return () => { live = false }
  }, [songNumber, attempt])

  const wipe = () => drawn.current.forEach((m) => { m.forEach((el) => el.remove()); m.clear() })

  /** A fresh game for the same two players. */
  const deal = useCallback(() => {
    if (!timing || !src) return
    if (audio.current) audio.current.pause()
    const a = new Audio(src)
    a.addEventListener("error", () => { if (audio.current === a) setFailed(true) })
    // Phone calls and other apps can stop the song too
    a.addEventListener("pause", () => { if (audio.current === a && !a.ended && phaseRef.current === "playing") setPhase("paused") })
    audio.current = a
    const steps = songNotes(timing, songNumber)
    notes.current = [steps.map((n) => ({ ...n })), steps.map((n) => ({ ...n }))]
    scores.current = [zero(), zero()]
    setTally([zero(), zero()])
    setClock("0:00")
    setLost(null)
    wipe()
    setCount(3)
    setPhase("count")
  }, [timing, src, songNumber, setPhase])

  const ready = !!timing && !!src
  const both = !!players[0] && !!players[1]
  useEffect(() => {
    if (!ready || !both || phase !== "join") return
    const t = setTimeout(deal, 900)
    return () => clearTimeout(t)
  }, [ready, both, phase, deal])

  useEffect(() => {
    if (phase !== "count") return
    const t = setTimeout(() => {
      if (count > 1) return setCount(count - 1)
      setPhase("playing")
      audio.current?.play().catch(() => setPhase("paused"))
    }, 700)
    return () => clearTimeout(t)
  }, [phase, count, setPhase])

  const pause = useCallback(() => {
    if (phaseRef.current !== "playing" && phaseRef.current !== "count") return
    setPhase("paused")
    audio.current?.pause()
  }, [setPhase])
  const resume = () => { setLost(null); setCount(3); setPhase("count") }

  const press = useCallback((side: Side, lane: number) => {
    const board = boards[side].current
    const spot = board?.querySelector<HTMLElement>(`[data-lane="${lane}"]`)
    spot?.querySelector("svg")?.animate([{ transform: "scale(1)" }, { transform: "scale(1.22)" }, { transform: "scale(1)" }], { duration: 220, easing: "ease-out" })
    const a = audio.current
    if (!a || phaseRef.current !== "playing") return
    const now = a.currentTime
    const near = notes.current[side].filter((n) => n.lane === lane && !n.hit && !n.missed && now >= n.timestamp - HIT_WINDOWS.PERFECT && now <= n.timestamp + HIT_WINDOWS.MISS)
    if (!near.length) return
    const note = near.reduce((x, y) => (Math.abs(x.timestamp - now) < Math.abs(y.timestamp - now) ? x : y))
    const off = Math.abs(note.timestamp - now)
    note.hit = note.caught = true
    const t = scores.current[side]
    t.coins += off <= HIT_WINDOWS.PERFECT ? 3 : off <= HIT_WINDOWS.GOOD ? 2 : 1
    t.streak += 1
    t.best = Math.max(t.best, t.streak)
    t.caught += 1
    setTally([{ ...scores.current[0] }, { ...scores.current[1] }])

    spot?.querySelector<HTMLElement>("[data-flash]")?.animate([{ opacity: 0.45 }, { opacity: 0 }], { duration: 260 })
    if (board && !note.isFill) {
      const word = document.createElement("div")
      word.textContent = note.english && note.english.toLowerCase() !== note.text.toLowerCase() ? note.english : note.text
      word.className = "pointer-events-none absolute inset-x-0 mx-auto w-fit rounded-full px-5 py-1.5 font-black text-white"
      word.style.cssText = `font-size:clamp(22px,2.2vw,60px);bottom:1.5%;background:${COLOR[side]};border:3px solid rgba(255,255,255,.7);z-index:40`
      board.querySelectorAll("[data-word]").forEach((w) => w.remove())
      word.dataset.word = ""
      board.appendChild(word)
      word.animate([{ transform: "scale(.6)", opacity: 0 }, { transform: "scale(1.08)", opacity: 1, offset: 0.15 }, { transform: "scale(1)", opacity: 1, offset: 0.7 }, { transform: "scale(1)", opacity: 0 }], { duration: 850, fill: "forwards" }).onfinish = () => word.remove()
    }
  // boards are refs, so they never change
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Everything that can press an arrow comes through here
  const step = useCallback((device: Device, dir: PadDirection) => {
    const now = playersRef.current
    let side = now.indexOf(device)
    if (side < 0) {
      if (phaseRef.current !== "join") return
      side = now.indexOf(null)
      if (side < 0) return
      const next = [...now] as [Device | null, Device | null]
      next[side] = device
      playersRef.current = next
      setPlayers(next)
    }
    press(side as Side, LANES.indexOf(dir))
  }, [press])

  // Each player pauses with their own two feet, so one on ← and the other on → doesn't stop the song
  const held = useRef(new Map<Device, Set<PadDirection>>())
  const timers = useRef(new Map<Device, ReturnType<typeof setTimeout>>())
  const down = useCallback((device: Device, dir: PadDirection) => {
    const feet = held.current.get(device) ?? new Set<PadDirection>()
    held.current.set(device, feet)
    feet.add(dir)
    clearTimeout(timers.current.get(device))
    if (feet.has(OPPOSITE[dir])) timers.current.set(device, setTimeout(pause, HOLD_TO_PAUSE))
    step(device, dir)
  }, [pause, step])
  const up = useCallback((device: Device, dir: PadDirection) => {
    held.current.get(device)?.delete(dir)
    clearTimeout(timers.current.get(device))
  }, [])

  const live = phase === "join" || phase === "count" || phase === "playing"
  useEffect(() => {
    if (!live) return
    held.current.clear()
    const onDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === "Escape" || (e.key === " " && phaseRef.current !== "join")) { e.preventDefault(); if (phaseRef.current === "join") onBack(); else pause(); return }
      const k = KEYS[e.code]
      if (!k) return
      e.preventDefault()
      if (!e.repeat) down(...k)
    }
    const onUp = (e: KeyboardEvent) => { const k = KEYS[e.code]; if (k) up(...k) }
    window.addEventListener("keydown", onDown)
    window.addEventListener("keyup", onUp)

    // Every pad is read on its own, never merged
    const mapping = loadPadMapping()
    const before = new Map<number, Record<PadButton, boolean>>()
    let frame = 0
    const poll = () => {
      const pads = [...(navigator.getGamepads?.() ?? [])]
      for (const gp of pads) {
        if (!gp) continue
        const now = readPadState(gp, false, mapping)
        const was = before.get(gp.index)
        before.set(gp.index, now)
        if (!was) continue // whatever is already held down doesn't count
        for (const d of LANES) {
          if (now[d] && !was[d]) down(`pad${gp.index}`, d)
          else if (!now[d] && was[d]) up(`pad${gp.index}`, d)
        }
      }
      if (phaseRef.current === "playing") {
        const gone = playersRef.current.findIndex((d) => d?.startsWith("pad") && !pads.some((g) => g && `pad${g.index}` === d))
        if (gone >= 0) { setLost(gone as Side); pause() }
      }
      frame = requestAnimationFrame(poll)
    }
    poll()
    const clocks = timers.current
    return () => {
      cancelAnimationFrame(frame)
      clocks.forEach(clearTimeout)
      window.removeEventListener("keydown", onDown)
      window.removeEventListener("keyup", onUp)
    }
  }, [live, down, up, pause, onBack])

  const tap = (side: Side, e: React.PointerEvent) => {
    if (phaseRef.current === "join" && !playersRef.current[side]) {
      const next = [...playersRef.current] as [Device | null, Device | null]
      next[side] = "touch"
      playersRef.current = next
      setPlayers(next)
    }
    if (playersRef.current[side] !== "touch") return
    const r = e.currentTarget.getBoundingClientRect()
    press(side, Math.max(0, Math.min(3, Math.floor(((e.clientX - r.left) / r.width) * 4))))
  }

  // The falling words
  useEffect(() => {
    if (phase !== "playing") return
    let frame = 0
    const draw = () => {
      const a = audio.current
      if (!a) return
      const now = a.currentTime
      setClock(`${Math.floor(now / 60)}:${String(Math.floor(now % 60)).padStart(2, "0")}`)
      const first = (notes.current[0][0]?.timestamp ?? 0) - now
      setIntro(first > NOTE_TRAVEL_TIME + 1 ? Math.ceil(first) : 0)
      let changed = false
      for (const side of [0, 1] as Side[]) {
        const board = boards[side].current?.querySelector<HTMLElement>("[data-falling]")
        if (!board) continue
        for (const n of notes.current[side]) {
          const until = n.timestamp - now
          const el = drawn.current[side].get(n.id)
          if (!n.hit && !n.missed && until < -HIT_WINDOWS.MISS) {
            n.missed = true
            if (scores.current[side].streak) { scores.current[side].streak = 0; changed = true }
          }
          if (n.hit || until > NOTE_TRAVEL_TIME || until < -(HIT_WINDOWS.MISS + EXIT)) {
            if (el) { el.remove(); drawn.current[side].delete(n.id) }
            continue
          }
          const at = 1 - until / NOTE_TRAVEL_TIME
          const y = at * HIT_LINE_POSITION * 100
          const box = el ?? board.appendChild(noteBox(n))
          if (!el) drawn.current[side].set(n.id, box)
          box.style.top = `${y}%`
          box.style.opacity = n.missed ? String(Math.max(0, 1 - (y - HIT_LINE_POSITION * 100) / 14)) : "1"
          box.style.transform = `translateY(calc(3px - 100%)) scale(${Math.min(1, 0.7 + at * 0.3)})`
        }
      }
      if (changed) setTally([{ ...scores.current[0] }, { ...scores.current[1] }])
      frame = requestAnimationFrame(draw)
    }
    draw()

    // The song ends a moment after its last word, fading out. Counted in steps because iPads ignore volume.
    let steps = 0
    const end = setInterval(() => {
      const a = audio.current
      const last = notes.current[0][notes.current[0].length - 1]
      if (!a || !last) return
      if (!a.ended && a.currentTime < last.timestamp + HIT_WINDOWS.MISS + EXIT) return
      a.volume = Math.max(0, 1 - ++steps / 25)
      if (!a.ended && steps < 25) return
      setPhase("done")
      a.pause()
      wipe()
    }, 80)
    return () => { cancelAnimationFrame(frame); clearInterval(end) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") pause() }
    document.addEventListener("visibilitychange", onHide)
    return () => { document.removeEventListener("visibilitychange", onHide); audio.current?.pause(); audio.current = null }
  }, [pause])
  useEffect(() => { setSongPlaying(phase === "playing"); return () => setSongPlaying(false) }, [phase])

  const newPlayers = () => { audio.current?.pause(); wipe(); playersRef.current = [null, null]; setPlayers([null, null]); setTally([zero(), zero()]); setPhase("join") }

  if (failed || !ready) return <SongLoader song={songNumber} title={songTitle} error={failed} onRetry={() => setAttempt((n) => n + 1)} onBack={onBack} />

  const total = notes.current[0].length
  const winner = winnerOf(tally)
  const quiet = "mt-2 min-h-[48px] w-full rounded-full font-bold active:scale-95 transition-transform"

  return (
    <div data-testid="duel" data-phase={phase} data-pad-own={live ? "duel" : undefined} className="fixed inset-0 z-[200] safe-screen flex select-none flex-col text-white" style={{ background: `url(/images/backgrounds/song-${songNumber}.webp) center/cover no-repeat`, backgroundColor: "#1a0a2e", touchAction: "none" }}>
      <header className="flex shrink-0 items-center justify-between gap-4 px-3 py-1.5" style={{ background: "#0f172a" }}>
        <button data-pad-pause="" onClick={phase === "join" ? onBack : pause} aria-label={phase === "join" ? "Back to songs" : "Pause"} className="grid h-11 w-11 place-items-center rounded-full text-xl active:scale-90 transition-transform" style={{ background: "rgba(255,255,255,.14)" }}>{phase === "join" ? "←" : <Pause className="h-5 w-5" />}</button>
        <h1 className="truncate text-lg font-bold">{songTitle}</h1>
        <p className="w-11 text-right font-bold tabular-nums">{phase === "join" ? "" : clock}</p>
      </header>

      <div className="flex min-h-0 flex-1">
        {([0, 1] as Side[]).map((side) => {
          const t = tally[side]
          const leads = tally[side].coins > tally[1 - side].coins
          return (
            <section key={side} aria-label={`Player ${side + 1}`} className="flex min-w-0 flex-1 flex-col" style={side ? { borderLeft: "4px solid #0f172a" } : undefined}>
              <div className="flex shrink-0 items-center justify-between px-5 py-2" style={{ background: COLOR[side] }}>
                <p className="font-black" style={{ fontSize: "clamp(20px,1.7vw,48px)" }}>Player {side + 1} <span aria-hidden className={leads && phase !== "join" ? "" : "invisible"}>👑</span></p>
                <p className="flex gap-5 font-black tabular-nums" style={{ fontSize: "clamp(24px,2vw,56px)" }}><span data-testid={`coins-${side}`}><span aria-hidden>💰</span> {t.coins}</span><span><span aria-hidden>🔥</span> {t.streak}</span></p>
              </div>
              <div ref={boards[side]} onPointerDown={(e) => tap(side, e)} className="relative min-h-0 flex-1 overflow-hidden" style={{ background: "rgba(15,23,42,.28)" }}>
                <div className="absolute inset-0 flex">
                  {LANES.map((d, lane) => (
                    <div key={d} data-lane={lane} className="relative flex-1">
                      <div data-flash="" className="absolute inset-0 opacity-0" style={{ background: LANE_HEX[lane] }} />
                      <svg viewBox="0 0 48 48" aria-hidden className="absolute left-1/2 aspect-square -translate-x-1/2" style={{ top: `${HIT_LINE_POSITION * 100}%`, marginTop: "clamp(-75px,-2.75vw,-28px)", width: "clamp(56px,5.5vw,150px)", filter: "drop-shadow(0 2px 4px rgba(0,0,0,.6))" }}>
                        <polygon points="24,8 40,32 8,32" fill={LANE_HEX[lane]} transform={`rotate(${[270, 180, 0, 90][lane]} 24 24)`} />
                      </svg>
                    </div>
                  ))}
                </div>
                <div aria-hidden className="absolute inset-x-0 h-0.5" style={{ top: `${HIT_LINE_POSITION * 100}%`, background: "repeating-linear-gradient(90deg,rgba(255,255,255,.6) 0 12px,transparent 12px 22px)" }} />
                <div data-falling="" className="pointer-events-none absolute inset-0" />

                {phase === "join" && (
                  <div className="absolute inset-0 grid place-items-center p-6">
                    <div role="status" className="w-full max-w-sm rounded-3xl px-6 py-7 text-center" style={{ background: "rgba(15,23,42,.92)" }}>
                      {players[side] ? (
                        <><p className="text-4xl font-black">Ready!</p><p className="mt-2 text-lg font-semibold">{deviceName(players[side]!)}</p></>
                      ) : side === 1 && !players[0] ? (
                        <p className="text-2xl font-black">Player 2 goes next</p>
                      ) : (
                        <>
                          <p className="text-2xl font-black leading-tight">Player {side + 1}, press any arrow</p>
                          <p className="mt-3 text-lg text-white/85">Step on a dance pad, or press<br /><b>← ↓ ↑ →</b> or <b>A S W D</b></p>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )
        })}
      </div>

      {phase === "playing" && intro > 0 && <div className="pointer-events-none absolute inset-0 z-40 grid place-items-center"><p className="rounded-full px-7 py-3 font-black" style={{ background: "rgba(15,23,42,.92)", fontSize: "clamp(24px,2.2vw,60px)" }}>Get ready… first word in {intro}</p></div>}
      {phase === "count" && <div className="pointer-events-none absolute inset-0 z-50 grid place-items-center"><p role="status" className="grid h-40 w-40 place-items-center rounded-full text-8xl font-black tabular-nums" style={{ background: "rgba(15,23,42,.92)" }}>{count}</p></div>}

      {phase === "paused" && (
        <div data-pad-layer="" className="absolute inset-0 z-50 grid place-items-center" style={{ background: "rgba(0,0,0,.65)" }}>
          <div role="dialog" aria-modal="true" aria-label="Paused" className="w-full max-w-xs rounded-3xl p-5 text-center" style={{ background: "#0f172a" }}>
            <p className="mb-4 text-2xl font-black">{lost === null ? "Paused" : `Player ${lost + 1}'s pad came unplugged`}</p>
            <button data-pad-first="" data-pad-back="" onClick={resume} className="min-h-[52px] w-full rounded-full font-black active:scale-95 transition-transform" style={{ background: "#0A75D3" }}>Resume</button>
            <button onClick={deal} className={quiet} style={{ background: "rgba(255,255,255,.12)" }}>Start over</button>
            <button onClick={newPlayers} className={quiet} style={{ background: "rgba(255,255,255,.12)" }}>Change players</button>
            <button onClick={onBack} className={quiet}>Quit song</button>
          </div>
        </div>
      )}

      {phase === "done" && (
        <div data-pad-layer="" data-pad-wait="1500" className="absolute inset-0 z-50 grid place-items-center overflow-y-auto p-6" style={{ background: "rgba(0,0,0,.65)" }}>
          <div role="dialog" aria-modal="true" aria-label="Results" className="w-full max-w-2xl rounded-3xl bg-white p-7 text-center text-slate-900">
            <h2 data-testid="winner" className="text-4xl font-black">{winner === null ? "It's a tie!" : <><span aria-hidden>🏆</span> Player {winner + 1} wins!</>}</h2>
            <div className="mt-6 grid grid-cols-2 gap-4">
              {([0, 1] as Side[]).map((side) => (
                <div key={side} className="rounded-2xl p-5" style={{ border: `3px solid ${winner === side ? COLOR[side] : "#dfe5ee"}` }}>
                  <p className="text-lg font-bold" style={{ color: COLOR[side] }}>Player {side + 1}</p>
                  <p className="mt-1 text-5xl font-black tabular-nums"><span aria-hidden className="text-4xl">💰</span> {tally[side].coins}</p>
                  <p className="mt-3 text-slate-700">{tally[side].caught} of {total} arrows</p>
                  <p className="text-slate-700">Best streak: {tally[side].best}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 flex gap-3">
              <button data-pad-first="" onClick={deal} className="min-h-[54px] flex-[2] rounded-full text-lg font-black text-white active:scale-95 transition-transform" style={{ background: "#0A75D3" }}>Rematch</button>
              <button onClick={newPlayers} className="min-h-[54px] flex-1 rounded-full font-bold active:scale-95 transition-transform" style={{ border: "2px solid #cbd3df" }}>New players</button>
              <button data-pad-back="" onClick={onBack} className="min-h-[54px] flex-1 rounded-full font-bold active:scale-95 transition-transform" style={{ border: "2px solid #cbd3df" }}>Songs</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/** One falling word, or an arrow in the gaps between words. */
function noteBox(n: Note): HTMLElement {
  const el = document.createElement("div")
  el.className = "absolute flex w-1/4 flex-col items-center"
  el.style.left = `${n.lane * 25}%`
  el.style.transformOrigin = "50% 100%"
  const chip = document.createElement("div")
  chip.className = "max-w-full rounded-xl px-2.5 py-1 text-center font-black leading-tight text-white"
  chip.style.background = "rgba(15,23,42,.86)"
  if (n.english && n.english.toLowerCase() !== n.text.toLowerCase()) {
    const en = document.createElement("div")
    en.textContent = n.english
    en.style.cssText = "color:#fde68a;font-size:clamp(12px,1.15vw,34px);font-weight:700"
    chip.appendChild(en)
  }
  const es = document.createElement("div")
  es.textContent = n.text
  es.style.cssText = `white-space:nowrap;font-size:${n.text.length > 10 ? "clamp(12px,1.3vw,38px)" : n.text.length > 6 ? "clamp(14px,1.7vw,50px)" : "clamp(18px,2.3vw,66px)"}`
  chip.appendChild(es)
  const bar = document.createElement("div")
  bar.style.cssText = `width:78%;height:5px;margin-top:3px;border-radius:3px;background:${LANE_HEX[n.lane]}`
  el.append(chip, bar)
  return el
}
