"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import Bunny from "./bunny"
import { BEAT_IDS, BEATS, beatNow, loadWords, LOOP, pickBeat, setHits, startBeat, stopBeat, tapFx, tapWord, toggleLayer, useDj, wordFile, type Chop, type Fx, type Hit, type Layer } from "@/lib/dj"
import type { RecallWord } from "@/lib/songs/words"

const PADS = 9
const COLORS = ["#F43F5E", "#F97316", "#EAB308", "#22C55E", "#06B6D4", "#3B82F6", "#8B5CF6", "#EC4899", "#14B8A6"]
const FX: { id: Fx; icon: string; name: string }[] = [
  { id: "horn", icon: "📯", name: "Horn" }, { id: "scratch", icon: "💿", name: "Scratch" }, { id: "clap", icon: "👏", name: "Clap" }, { id: "drop", icon: "🚀", name: "Drop" },
]
const LAYERS: { id: Layer; icon: string; name: string }[] = [{ id: "drums", icon: "🥁", name: "Drums" }, { id: "bass", icon: "🎸", name: "Bass" }, { id: "melody", icon: "🎹", name: "Melody" }]

function mix<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/** Calls `run` on every beat while the music plays. */
export function useBeat(on: boolean, run: (beat: number) => void) {
  const latest = useRef(run)
  latest.current = run
  useEffect(() => {
    if (!on) return
    let frame = 0, last = -1
    const look = () => { const b = Math.floor(beatNow()); if (b !== last) { last = b; latest.current(b) } frame = requestAnimationFrame(look) }
    look()
    return () => cancelAnimationFrame(frame)
  }, [on])
}
/** Stops the music when the app is left. */
export function useQuietWhenHidden() {
  useEffect(() => {
    const hide = () => { if (document.visibilityState === "hidden") stopBeat() }
    document.addEventListener("visibilitychange", hide)
    return () => document.removeEventListener("visibilitychange", hide)
  }, [])
}
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches

/** DJ mode: Spanish words on pads, over a beat, with a loop to build a song. */
export default function DjBooth({ title, words, start, onClose }: { title: string; words: RecallWord[]; /** A song to open with. */ start?: Hit[]; onClose: () => void }) {
  const dj = useDj()
  const usable = useRef(words.filter((w, i) => wordFile(w.es) && w.es.length <= 14 && !w.es.includes("-") && words.findIndex((x) => x.es === w.es) === i))
  const deal = useCallback((not: RecallWord[] = []) => {
    const all = usable.current, fresh = mix(all.filter((w) => !not.includes(w)))
    return [...fresh, ...mix(all.filter((w) => not.includes(w)))].slice(0, PADS)
  }, [])
  const [pads, setPads] = useState<RecallWord[]>(() => {
    const inSong = [...new Set((start ?? []).map((h) => h.word))].flatMap((es) => usable.current.find((w) => w.es === es) ?? [])
    return [...new Set([...inSong, ...deal(inSong)])].slice(0, PADS)
  })
  const [recording, setRecording] = useState(false)
  const [said, setSaid] = useState<RecallWord | null>(null)
  const last = useRef<{ es: string; chop: Chop; when: number } | null>(null)
  const bunny = useRef<HTMLDivElement>(null), lights = useRef<HTMLDivElement>(null), bar = useRef<HTMLSpanElement>(null)

  useQuietWhenHidden()
  useEffect(() => { if (start) setHits(start); return () => { stopBeat(); setHits([]) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void loadWords(pads.map((w) => w.es)) }, [pads])

  useBeat(dj.on, (beat) => {
    if (!calm()) bunny.current?.animate([{ transform: "translateY(0) rotate(0) scale(1.06,.93)" }, { transform: `translateY(-9px) rotate(${beat % 2 ? 5 : -5}deg)` }, { transform: "none" }], { duration: 60000 / BEATS[dj.beat].bpm * 0.9, easing: "ease-out" })
    lights.current?.querySelectorAll("span").forEach((l, i) => { l.style.opacity = i === beat % 4 ? "1" : ".25" })
  })
  useEffect(() => {
    if (!dj.on) return
    let f = 0
    const draw = () => { if (bar.current) bar.current.style.transform = `scaleX(${beatNow() / (LOOP / 4)})`; f = requestAnimationFrame(draw) }
    draw()
    return () => cancelAnimationFrame(f)
  }, [dj.on])

  const flash = (el: HTMLElement) => el.animate([{ transform: "scale(.9)", filter: "brightness(1.6)" }, { transform: "scale(1)", filter: "none" }], { duration: 260, easing: "ease-out" })
  const add = (hit: Hit) => { if (recording) setHits([...dj.hits, hit].slice(-64)) }
  const begin = async () => { if (!dj.on) await startBeat() }
  const tap = async (w: RecallWord, el: HTMLElement) => {
    flash(el)
    await begin()
    // Quick taps on the same word chop it up, a different way each time
    const now = performance.now(), again = last.current?.es === w.es && now - last.current.when < 2500
    const chop = (again ? (last.current!.chop + 1) % 4 : 0) as Chop
    last.current = { es: w.es, chop, when: now }
    setSaid(w)
    const at = tapWord(w.es, chop)
    if (at) add({ ...at, word: w.es, chop })
  }
  const sound = async (fx: Fx, el: HTMLElement) => { flash(el); await begin(); const at = tapFx(fx); if (at) add({ ...at, fx }) }
  const record = async () => { if (!recording) await begin(); setRecording(!recording) }

  // On a computer, keys 1 to 9 are the words and Q W E R the sounds
  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  keys.current = (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1], q = ["KeyQ", "KeyW", "KeyE", "KeyR"].indexOf(e.code)
    const el = document.querySelector<HTMLElement>(n ? `[data-dj-pad="${Number(n) - 1}"]` : q >= 0 ? `[data-dj-fx="${q}"]` : "none")
    if (!el) return
    e.preventDefault()
    if (n) void tap(pads[Number(n) - 1], el); else void sound(FX[q].id, el)
  }
  useEffect(() => { const k = (e: KeyboardEvent) => keys.current(e); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k) }, [])

  const small = "min-h-[46px] flex-1 rounded-2xl text-sm font-bold active:scale-95 transition-transform disabled:opacity-40"
  const dark = { background: "rgba(255,255,255,.12)" }
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="DJ mode" data-testid="dj" data-pad-layer="" className="fixed inset-0 z-[330] safe-screen overflow-y-auto text-white" style={{ background: "radial-gradient(120% 70% at 50% 0%, #4c1d95 0%, #1e1b4b 45%, #0b1026 100%)", touchAction: "manipulation" }}>
      <div className="mx-auto flex min-h-full max-w-md flex-col gap-2.5 px-4 pb-4">
        <div className="flex items-center gap-2 pt-2">
          <button data-pad-back="" onClick={onClose} aria-label="Close DJ mode" className="-ml-2 grid h-11 w-11 place-items-center text-2xl">✕</button>
          <h2 className="min-w-0 flex-1 truncate font-black">DJ mode <span className="font-semibold text-white/75">{title}</span></h2>
          <div ref={lights} aria-hidden className="flex gap-1.5 pr-1">{[0, 1, 2, 3].map((i) => <span key={i} className="h-3 w-3 rounded-full" style={{ background: i ? "#A78BFA" : "#F472B6", opacity: 0.25 }} />)}</div>
        </div>

        {/* The turntable */}
        <div className="flex items-center gap-4">
          <button data-pad-first="" onClick={() => (dj.on ? (stopBeat(), setRecording(false)) : void startBeat())} aria-label={dj.on ? "Stop the beat" : "Start the beat"} data-testid="dj-play" className="relative grid h-[clamp(92px,28vw,124px)] w-[clamp(92px,28vw,124px)] shrink-0 place-items-center rounded-full active:scale-95 transition-transform" style={{ background: "#0b0b12", boxShadow: "0 8px 24px rgba(0,0,0,.45), 0 0 0 4px rgba(255,255,255,.14)" }}>
            <span aria-hidden className="dj-record absolute inset-0 rounded-full" style={{ animationPlayState: dj.on ? "running" : "paused", background: "conic-gradient(from 20deg, rgba(255,255,255,.22), transparent 12%, transparent 50%, rgba(255,255,255,.22) 56%, transparent 66%), repeating-radial-gradient(circle, #14141d 0 3px, #23232f 3px 5px)" }}><span className="absolute left-1/2 top-[12%] h-2 w-2 -translate-x-1/2 rounded-full bg-pink-400" /></span>
            <span aria-hidden className="relative grid h-[54px] w-[54px] place-items-center rounded-full text-2xl" style={{ background: "#F472B6", color: "#1e1b4b" }}>{dj.on ? <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="4" width="5" height="16" rx="1.5" /><rect x="14" y="4" width="5" height="16" rx="1.5" /></svg> : <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M8 4.6v14.8a1 1 0 0 0 1.5.9l12-7.4a1 1 0 0 0 0-1.8l-12-7.4A1 1 0 0 0 8 4.6Z" transform="translate(-2)" /></svg>}</span>
          </button>
          <div className="flex min-w-0 flex-1 items-end justify-center">
            <div ref={bunny} style={{ transformOrigin: "50% 100%" }}><Bunny className="h-[clamp(76px,26vw,112px)] w-[clamp(76px,26vw,112px)]" /></div>
          </div>
          <p aria-live="polite" className="w-[clamp(76px,24vw,110px)] shrink-0 text-center">{said ? <><span lang="es" className="block break-words text-lg font-black leading-tight">{said.es}</span><span className="block break-words text-sm leading-tight text-white/80">{said.en}</span></> : <span className="text-sm font-semibold leading-snug text-white/80">{dj.on ? "Tap a word" : "Press play"}</span>}</p>
        </div>

        <div role="radiogroup" aria-label="Beat" className="grid grid-cols-4 gap-1.5">
          {BEAT_IDS.map((b) => <button key={b} role="radio" aria-checked={dj.beat === b} onClick={() => { pickBeat(b); void startBeat(b) }} className="min-h-[46px] rounded-2xl px-0.5 text-[11.5px] min-[380px]:text-[13px] font-bold leading-tight active:scale-95 transition-transform" style={dj.beat === b ? { background: "#fff", color: "#1e1b4b" } : dark}><span aria-hidden className="block text-base leading-none">{BEATS[b].flag}</span>{BEATS[b].name}</button>)}
        </div>

        <div className="grid flex-1 grid-cols-3 gap-2" data-testid="dj-pads">
          {pads.map((w, i) => (
            <button key={w.es} data-dj-pad={i} onPointerDown={(e) => { e.preventDefault(); void tap(w, e.currentTarget) }} onClick={(e) => { if (e.detail === 0) void tap(w, e.currentTarget) }} className="flex min-h-[74px] flex-col items-center justify-center rounded-2xl px-1.5 text-center" style={{ background: `linear-gradient(160deg, ${COLORS[i]}, ${COLORS[i]}cc)`, boxShadow: `inset 0 2px 0 rgba(255,255,255,.4), 0 4px 0 rgba(0,0,0,.35)`, textShadow: "0 1px 3px rgba(0,0,0,.55)" }}>
              <span lang="es" className={`block max-w-full font-black leading-tight ${w.es.length > 8 ? "text-[12px] min-[380px]:text-[14.5px]" : w.es.length > 6 ? "text-[15px] min-[380px]:text-lg" : "text-lg"}`}>{w.es}</span>
              <span className="block max-w-full truncate text-xs font-semibold">{w.en}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-2">
          {FX.map((f, i) => <button key={f.id} data-dj-fx={i} onPointerDown={(e) => { e.preventDefault(); void sound(f.id, e.currentTarget) }} onClick={(e) => { if (e.detail === 0) void sound(f.id, e.currentTarget) }} className="min-h-[56px] rounded-2xl text-xs font-bold" style={{ ...dark, border: "1px solid rgba(255,255,255,.2)" }}><span aria-hidden className="block text-xl leading-tight">{f.icon}</span>{f.name}</button>)}
        </div>
        <div className="flex gap-2">
          {LAYERS.map((l) => <button key={l.id} role="switch" aria-checked={dj.layers[l.id]} onClick={() => toggleLayer(l.id)} className={small} style={dj.layers[l.id] ? { background: "rgba(167,139,250,.38)", border: "1px solid #A78BFA" } : { ...dark, border: "1px solid transparent", opacity: 0.6 }}><span aria-hidden>{l.icon}</span> {l.name}</button>)}
        </div>

        {/* The loop */}
        <div className="rounded-2xl p-2" style={dark}>
          <div aria-hidden className="relative mb-2 h-4 overflow-hidden rounded-full" style={{ background: "rgba(0,0,0,.35)" }}>
            <span ref={bar} className="absolute inset-0 origin-left" style={{ background: recording ? "rgba(244,63,94,.55)" : "rgba(167,139,250,.4)", transform: "scaleX(0)" }} />
            {dj.hits.map((h, i) => <span key={i} className="absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full" style={{ left: `${(h.at / LOOP) * 97 + 0.5}%`, background: h.word ? COLORS[Math.max(0, pads.findIndex((w) => w.es === h.word))] : "#fff" }} />)}
          </div>
          <div className="flex gap-2">
            <button onClick={() => void record()} aria-pressed={recording} data-testid="dj-record" className={`${small} flex-[1.6]`} style={{ background: recording ? "#fff" : "#E11D48", color: recording ? "#BE123C" : "#fff" }}><span aria-hidden>●</span> {recording ? "Stop" : "Record"}</button>
            <button disabled={!dj.hits.length} onClick={() => setHits(dj.hits.slice(0, -1))} className={small} style={dark}>Undo</button>
            <button disabled={!dj.hits.length} onClick={() => setHits([])} className={small} style={dark}>Clear</button>
            {usable.current.length > PADS && <button onClick={() => setPads(deal(pads))} className={small} style={dark}>New words</button>}
          </div>
        </div>
      </div>
    </div>, document.body)
}
