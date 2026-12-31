"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import Bunny from "./bunny"
import { BEATS, beatOf, placesText, type Beat } from "@/lib/beats"
import { beatNow, bpmNow, loadWords, LOOP, pickBeat, setHits, setPace, setTempo, startBeat, stopBeat, tapFx, tapWord, TEMPO, toggleLayer, useDj, wordFile, type Chop, type Fx, type Hit, type Layer, type Pace } from "@/lib/dj"
import { isKnown, useKnownCards } from "@/lib/songs/cards"
import { allWords, TOPICS, wordsIn } from "@/lib/songs/topics"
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

/** Words that suit a pad: recorded, short, and each one once. */
const fit = (list: RecallWord[]) => list.filter((w, i) => wordFile(w.es) && w.es.length <= 14 && !w.es.includes("-") && list.findIndex((x) => x.es === w.es) === i)

type Choice = { id: string; flag?: string; name: string; detail?: string }
/** A dropdown that opens over the dashboard. */
function Picker({ label, value, choices, onPick, testId }: { label: string; value: Choice; choices: Choice[]; onPick: (id: string) => void; testId: string }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    box.current?.querySelector<HTMLElement>("[aria-selected=true]")?.scrollIntoView({ block: "center" })
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false) } }
    window.addEventListener("pointerdown", away)
    window.addEventListener("keydown", esc, true)
    return () => { window.removeEventListener("pointerdown", away); window.removeEventListener("keydown", esc, true) }
  }, [open])
  return (
    <div ref={box} className={`relative min-w-0 ${open ? "z-20" : ""}`}>
      <button onClick={() => setOpen(!open)} aria-haspopup="listbox" aria-expanded={open} aria-label={`${label}: ${value.name}${value.detail ? `, ${value.detail}` : ""}`} data-testid={testId} className="flex min-h-[54px] w-full items-center gap-2.5 rounded-2xl bg-white px-3 text-left text-slate-900 active:scale-[.98] transition-transform">
        {value.flag && <span aria-hidden className="shrink-0 text-xl leading-none">{value.flag}</span>}
        <span className="min-w-0 flex-1"><span className="block truncate font-black leading-tight">{value.name}</span>{value.detail && <span className="block truncate text-[13px] font-semibold leading-tight text-slate-600">{value.detail}</span>}</span>
        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 transition-transform" style={{ transform: open ? "rotate(180deg)" : "none" }}><path d="m5 9 7 7 7-7" /></svg>
      </button>
      {open && (
        <ul role="listbox" aria-label={label} className="absolute left-0 right-0 top-full mt-1.5 max-h-[46dvh] overflow-y-auto rounded-2xl bg-white p-1.5 text-slate-900" style={{ boxShadow: "0 18px 50px rgba(0,0,0,.55)" }}>
          {choices.map((c) => (
            <li key={c.id} role="option" aria-selected={c.id === value.id}>
              <button onClick={() => { onPick(c.id); setOpen(false) }} className="flex min-h-[50px] w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left active:bg-slate-100" style={c.id === value.id ? { background: "#EDE9FE" } : undefined}>
                {c.flag && <span aria-hidden className="w-8 shrink-0 text-center text-xl leading-none">{c.flag}</span>}
                <span className="min-w-0 flex-1"><span className="block font-bold leading-tight">{c.name}</span>{c.detail && <span className="block text-[13px] font-medium leading-tight text-slate-600">{c.detail}</span>}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Where a rhythm comes from. The music keeps playing, so you can listen for what you read. */
function BeatStory({ beat, playing, onPlay, onClose }: { beat: Beat; playing: boolean; onPlay: () => void; onClose: () => void }) {
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    title.current?.focus()
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose() } }
    window.addEventListener("keydown", esc, true)
    return () => window.removeEventListener("keydown", esc, true)
  }, [onClose])
  const part = (icon: string, name: string, body: React.ReactNode) => (
    <section className="mt-4"><h3 className="text-lg font-black"><span aria-hidden>{icon}</span> {name}</h3><div className="mt-1 text-[16px] leading-relaxed text-slate-800">{body}</div></section>
  )
  return (
    <div data-pad-layer="" className="fixed inset-0 z-[340] flex items-end justify-center sm:items-center sm:p-6" style={{ background: "rgba(5,8,25,.6)" }} onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="beat-story" data-testid="beat-story" onClick={(e) => e.stopPropagation()} className="flex max-h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white text-left text-slate-900 sm:rounded-3xl">
        <div className="flex items-start gap-3 px-5 pb-3 pt-4 text-white" style={{ background: "linear-gradient(100deg,#6D28D9,#DB2777)" }}>
          <div className="min-w-0 flex-1"><h2 id="beat-story" ref={title} tabIndex={-1} className="text-2xl font-black leading-tight outline-none">{beat.name}</h2><p className="font-semibold">{placesText(beat)}</p></div>
          <button data-pad-back="" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 grid h-11 w-11 shrink-0 place-items-center text-2xl">✕</button>
        </div>
        <div className="overflow-y-auto px-5" style={{ paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}>
          {part("🌎", "Where it comes from", beat.learn.origins)}
          {part("🥁", "Instruments", <ul className="grid gap-1.5">{beat.learn.instruments.map((i) => <li key={i.name}><b lang="es">{i.name}</b>: {i.what}</li>)}</ul>)}
          {part("🎧", "How it sounds", beat.learn.sound)}
          {part("💃", "How people dance", beat.learn.dance)}
          <button onClick={onPlay} className="mt-5 min-h-[52px] w-full rounded-full font-black text-white active:scale-[.98] transition-transform" style={{ background: "#6D28D9" }}>{playing ? "Stop the beat" : "Hear the beat"}</button>
        </div>
      </div>
    </div>
  )
}

/** DJ mode: Spanish words on pads, over a beat, with a loop to build a song. Everything is on this one dashboard. */
export default function DjBooth({ deck, start, onClose }: { /** The flashcards it was opened from. */ deck?: { title: string; words: RecallWord[] }; /** A song to open with. */ start?: Hit[]; onClose: () => void }) {
  const dj = useDj()
  const beat = beatOf(dj.beat)
  const known = useKnownCards()
  const [setId, setSetId] = useState(deck ? "deck" : "mix")
  const sets: (Choice & { words: () => RecallWord[] })[] = [
    ...(deck ? [{ id: "deck", flag: "🃏", name: deck.title, detail: "Your flashcards", words: () => deck.words }] : []),
    { id: "mix", flag: "🎲", name: "Surprise mix", detail: "Words from any song", words: allWords },
    { id: "known", flag: "⭐", name: "Words I know", detail: `${known.size} so far`, words: () => allWords().filter((w) => isKnown(known, w.es)) },
    ...TOPICS.map((t) => ({ id: t.name, flag: t.flag, name: t.name, words: () => wordsIn(t.songs) })),
  ].filter((s) => s.id !== "known" || fit(s.words()).length >= 3)
  const wordSet = sets.find((s) => s.id === setId) ?? sets[0]

  const deal = (from: RecallWord[], not: RecallWord[] = []) => {
    const used = new Set(not.map((w) => w.es))
    return [...mix(from.filter((w) => !used.has(w.es))), ...mix(from.filter((w) => used.has(w.es)))].slice(0, PADS)
  }
  const [pads, setPads] = useState<RecallWord[]>(() => {
    const from = fit(wordSet.words()), inSong = [...new Set((start ?? []).map((h) => h.word))].flatMap((es) => from.find((w) => w.es === es) ?? [])
    return [...new Set([...inSong, ...deal(from, inSong)])].slice(0, PADS)
  })
  const choose = (id: string) => { setSetId(id); setPads(deal(fit(sets.find((s) => s.id === id)!.words()))) }
  const [story, setStory] = useState(false)
  const [recording, setRecording] = useState(false)
  const [said, setSaid] = useState<RecallWord | null>(null)
  const last = useRef<{ es: string; chop: Chop; when: number } | null>(null)
  const bunny = useRef<HTMLDivElement>(null), lights = useRef<HTMLDivElement>(null), bar = useRef<HTMLSpanElement>(null)
  // A word in the loop keeps its color, even after the pads change
  const colorOf = (es: string) => { const i = pads.findIndex((w) => w.es === es); return COLORS[i >= 0 ? i : es.length % COLORS.length] }

  useQuietWhenHidden()
  useEffect(() => { if (start) setHits(start); return () => { stopBeat(); setHits([]) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void loadWords(pads.map((w) => w.es)) }, [pads])

  useBeat(dj.on, (n) => {
    if (!calm()) bunny.current?.animate([{ transform: "translateY(0) rotate(0) scale(1.06,.93)" }, { transform: `translateY(-7px) rotate(${n % 2 ? 5 : -5}deg)` }, { transform: "none" }], { duration: (60000 / bpmNow(dj)) * 0.9, easing: "ease-out" })
    lights.current?.querySelectorAll("span").forEach((l, i) => { l.style.opacity = i === n % 4 ? "1" : ".25" })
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
  const toggle = () => { if (dj.on) { stopBeat(); setRecording(false) } else void startBeat() }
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
  const shut = useCallback(() => setStory(false), [])

  // On a computer, keys 1 to 9 are the words and Q W E R the sounds
  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  keys.current = (e) => {
    if (story || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1], q = ["KeyQ", "KeyW", "KeyE", "KeyR"].indexOf(e.code)
    const el = document.querySelector<HTMLElement>(n ? `[data-dj-pad="${Number(n) - 1}"]` : q >= 0 ? `[data-dj-fx="${q}"]` : "none")
    if (!el) return
    e.preventDefault()
    if (n) void tap(pads[Number(n) - 1], el); else void sound(FX[q].id, el)
  }
  useEffect(() => { const k = (e: KeyboardEvent) => keys.current(e); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k) }, [])

  const small = "min-h-[46px] flex-1 rounded-2xl text-sm font-bold active:scale-95 transition-transform disabled:opacity-40"
  const dark = { background: "rgba(255,255,255,.12)" }
  const asChoice = (b: Beat): Choice => ({ id: b.id, name: b.name, detail: placesText(b) })
  const label = "text-[13px] font-bold text-white/85"
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="DJ mode" data-testid="dj" data-pad-layer="" className="fixed inset-0 z-[330] safe-screen overflow-y-auto text-white" style={{ background: "radial-gradient(120% 70% at 50% 0%, #4c1d95 0%, #1e1b4b 45%, #0b1026 100%)", touchAction: "manipulation" }}>
      <div className="mx-auto min-h-full max-w-md px-4 pb-4 lg:max-w-5xl">
        <div className="flex items-center gap-2 pt-1">
          <button data-pad-back="" onClick={onClose} aria-label="Close DJ mode" className="-ml-2 grid h-11 w-11 place-items-center text-2xl">✕</button>
          <h2 className="min-w-0 flex-1 text-lg font-black">DJ mode</h2>
          <div ref={lights} aria-hidden className="flex gap-1.5 pr-1">{[0, 1, 2, 3].map((i) => <span key={i} className="h-3 w-3 rounded-full" style={{ background: i ? "#A78BFA" : "#F472B6", opacity: 0.25 }} />)}</div>
        </div>

        <div className="flex flex-col gap-2.5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8 lg:pt-4">
          <div className="flex flex-col gap-2.5 lg:gap-4">
            {/* The turntable and the beat */}
            <div className="flex items-center gap-3.5">
              <button data-pad-first="" onClick={toggle} aria-label={dj.on ? "Stop the beat" : "Start the beat"} data-testid="dj-play" className="relative grid h-[clamp(88px,27vw,116px)] w-[clamp(88px,27vw,116px)] shrink-0 place-items-center rounded-full active:scale-95 transition-transform lg:h-44 lg:w-44" style={{ background: "#0b0b12", boxShadow: "0 8px 24px rgba(0,0,0,.45), 0 0 0 4px rgba(255,255,255,.14)" }}>
                <span aria-hidden className="dj-record absolute inset-0 rounded-full" style={{ animationPlayState: dj.on ? "running" : "paused", background: "conic-gradient(from 20deg, rgba(255,255,255,.22), transparent 12%, transparent 50%, rgba(255,255,255,.22) 56%, transparent 66%), repeating-radial-gradient(circle, #14141d 0 3px, #23232f 3px 5px)" }}><span className="absolute left-1/2 top-[12%] h-2 w-2 -translate-x-1/2 rounded-full bg-pink-400" /></span>
                <span aria-hidden className="relative grid h-[50px] w-[50px] place-items-center rounded-full" style={{ background: "#F472B6", color: "#1e1b4b" }}>{dj.on ? <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="4" width="5" height="16" rx="1.5" /><rect x="14" y="4" width="5" height="16" rx="1.5" /></svg> : <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M8 4.6v14.8a1 1 0 0 0 1.5.9l12-7.4a1 1 0 0 0 0-1.8l-12-7.4A1 1 0 0 0 8 4.6Z" transform="translate(-2)" /></svg>}</span>
              </button>
              <div className="min-w-0 flex-1">
                <Picker label="Beat" testId="beat-picker" value={asChoice(beat)} choices={BEATS.map(asChoice)} onPick={(id) => { pickBeat(id); void startBeat() }} />
                <button onClick={() => setStory(true)} data-testid="learn-beat" className="flex min-h-[40px] items-center gap-1.5 px-1 text-[15px] font-bold underline underline-offset-4" style={{ color: "#DDD6FE" }}>Learn about this beat</button>
                <div className="flex h-[52px] items-center gap-2.5">
                  <div ref={bunny} className="shrink-0" style={{ transformOrigin: "50% 100%" }}><Bunny className="h-[52px] w-[52px]" /></div>
                  <p aria-live="polite" className="min-w-0 leading-tight">{said ? <><span lang="es" className="block truncate text-lg font-black">{said.es}</span><span className="block truncate text-sm text-white/85">{said.en}</span></> : <span className="text-sm font-semibold text-white/85">{dj.on ? "Tap a word below" : "Press play"}</span>}</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1"><Picker label="Words" testId="word-picker" value={wordSet} choices={sets} onPick={choose} /></div>
              <button onClick={() => setPads(deal(fit(wordSet.words()), pads))} className="min-h-[54px] shrink-0 rounded-2xl px-3.5 text-sm font-bold active:scale-95 transition-transform" style={dark}>New words</button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="dj-tempo" className={`${label} flex justify-between`}>Tempo <span className="tabular-nums">{bpmNow(dj)} BPM</span></label>
                <input id="dj-tempo" type="range" min={TEMPO.min * 100} max={TEMPO.max * 100} step={5} value={Math.round(dj.tempo * 100)} onChange={(e) => setTempo(Number(e.target.value) / 100)} aria-valuetext={`${bpmNow(dj)} beats per minute`} className="mt-0.5 h-10 w-full" style={{ accentColor: "#F472B6" }} />
              </div>
              <div role="radiogroup" aria-label="Voice speed">
                <p className={label}>Voice speed</p>
                <div className="mt-1 flex gap-1 rounded-2xl p-1" style={dark}>{(["slow", "normal", "fast"] as Pace[]).map((p) => <button key={p} role="radio" aria-checked={dj.pace === p} onClick={() => setPace(p)} className="min-h-[36px] flex-1 rounded-xl text-[13px] font-bold capitalize active:scale-95 transition-transform" style={dj.pace === p ? { background: "#fff", color: "#1e1b4b" } : undefined}>{p}</button>)}</div>
              </div>
            </div>

            <div className="hidden gap-2 lg:flex">{layers()}</div>
          </div>

          <div className="flex flex-col gap-2.5 lg:gap-3">
            <div className="grid grid-cols-3 gap-2" data-testid="dj-pads">
              {pads.map((w, i) => (
                <button key={w.es} data-dj-pad={i} onPointerDown={(e) => { e.preventDefault(); void tap(w, e.currentTarget) }} onClick={(e) => { if (e.detail === 0) void tap(w, e.currentTarget) }} className="flex min-h-[68px] flex-col items-center justify-center rounded-2xl px-1.5 text-center lg:min-h-[96px]" style={{ background: `linear-gradient(160deg, ${COLORS[i]}, ${COLORS[i]}cc)`, boxShadow: "inset 0 2px 0 rgba(255,255,255,.4), 0 4px 0 rgba(0,0,0,.35)", textShadow: "0 1px 3px rgba(0,0,0,.55)" }}>
                  <span lang="es" className={`block max-w-full font-black leading-tight ${w.es.length > 8 ? "text-[12px] min-[380px]:text-[14.5px]" : w.es.length > 6 ? "text-[15px] min-[380px]:text-lg" : "text-lg"}`}>{w.es}</span>
                  <span className="block max-w-full truncate text-xs font-semibold">{w.en}</span>
                </button>
              ))}
            </div>

            <div role="group" aria-label="Sound effects" className="grid grid-cols-4 gap-2">
              {FX.map((f, i) => <button key={f.id} data-dj-fx={i} onPointerDown={(e) => { e.preventDefault(); void sound(f.id, e.currentTarget) }} onClick={(e) => { if (e.detail === 0) void sound(f.id, e.currentTarget) }} className="min-h-[52px] rounded-2xl text-xs font-bold" style={{ ...dark, border: "1px solid rgba(255,255,255,.2)" }}><span aria-hidden className="block text-xl leading-tight">{f.icon}</span>{f.name}</button>)}
            </div>
            <div className="flex gap-2 lg:hidden">{layers()}</div>

            {/* The loop */}
            <div className="rounded-2xl p-2" style={dark}>
              <div aria-hidden className="relative mb-2 h-4 overflow-hidden rounded-full" style={{ background: "rgba(0,0,0,.35)" }}>
                <span ref={bar} className="absolute inset-0 origin-left" style={{ background: recording ? "rgba(244,63,94,.55)" : "rgba(167,139,250,.4)", transform: "scaleX(0)" }} />
                {dj.hits.map((h, i) => <span key={i} className="absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full" style={{ left: `${(h.at / LOOP) * 97 + 0.5}%`, background: h.word ? colorOf(h.word) : "#fff" }} />)}
              </div>
              <div className="flex gap-2">
                <button onClick={() => void record()} aria-pressed={recording} data-testid="dj-record" className={`${small} flex-[1.6]`} style={{ background: recording ? "#fff" : "#E11D48", color: recording ? "#BE123C" : "#fff" }}><span aria-hidden>●</span> {recording ? "Stop" : "Record"}</button>
                <button disabled={!dj.hits.length} onClick={() => setHits(dj.hits.slice(0, -1))} className={small} style={dark}>Undo</button>
                <button disabled={!dj.hits.length} onClick={() => setHits([])} className={small} style={dark}>Clear</button>
              </div>
            </div>
          </div>
        </div>
      </div>
      {story && <BeatStory beat={beat} playing={dj.on} onPlay={toggle} onClose={shut} />}
    </div>, document.body)

  function layers() {
    return LAYERS.map((l) => <button key={l.id} role="switch" aria-checked={dj.layers[l.id]} onClick={() => toggleLayer(l.id)} className={small} style={dj.layers[l.id] ? { background: "rgba(167,139,250,.38)", border: "1px solid #A78BFA" } : { ...dark, border: "1px solid transparent", opacity: 0.6 }}><span aria-hidden>{l.icon}</span> {l.name}</button>)
  }
}
