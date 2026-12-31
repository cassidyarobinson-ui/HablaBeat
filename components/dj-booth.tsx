"use client"

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import Bunny from "./bunny"
import { beatOf, placesText, type Beat } from "@/lib/beats"
import { beatNow, bpmNow, loadWords, LOOP, openSong, pickBeat, setHits, setPace, setTempo, startBeat, stopBeat, tapFx, tapWord, TEMPO, toggleLayer, useDj, warmUp, type Chop, type Fx, type Hit, type Layer, type Pace } from "@/lib/dj"
import { linkFor, readLink, type SharedBeat } from "@/lib/dj-share"
import { clearDjWords, toggleDjWord, useDjWords } from "@/lib/dj-words"
import { RACKS, wholeRack } from "@/lib/outfits"
import { isKnown, useKnownCards } from "@/lib/songs/cards"
import { WORD_GROUPS } from "@/lib/songs/groups"
import { allWords, topicOf, TOPICS, wordsIn } from "@/lib/songs/topics"
import { groupColor, paintOf, type Paint } from "@/lib/songs/word-colors"
import { SONG_WORDS, type RecallWord } from "@/lib/songs/words"
import { useWide } from "@/lib/use-wide"
import { countryId } from "@/lib/visited"

const FX: { id: Fx; icon: string; name: string }[] = [
  { id: "sax", icon: "🎷", name: "Sax" }, { id: "scratch", icon: "💿", name: "Scratch" }, { id: "clap", icon: "👏", name: "Clap" }, { id: "drop", icon: "🚀", name: "Drop" },
]
const LAYERS: { id: Layer; icon: string; name: string }[] = [{ id: "drums", icon: "🥁", name: "Drums" }, { id: "bass", icon: "🎸", name: "Bass" }, { id: "melody", icon: "🎹", name: "Melody" }]
/** On a computer: the words, then the sounds. */
const KEYS = [..."1234567890QWERTYUIOPASDFGHJKL"], FX_KEYS = [..."ZXCV"]

/** The flag's colors, for the bunny's scarf where he has no clothes yet. */
const FLAGS: Record<string, readonly [string, string, string]> = {
  mexico: ["#006847", "#ffffff", "#CE1126"], guatemala: ["#4997D0", "#ffffff", "#4997D0"], "el-salvador": ["#0F47AF", "#ffffff", "#0F47AF"], honduras: ["#18C3DF", "#ffffff", "#18C3DF"],
  nicaragua: ["#0067C6", "#ffffff", "#0067C6"], "costa-rica": ["#002B7F", "#ffffff", "#CE1126"], panama: ["#D21034", "#ffffff", "#005293"], "dominican-republic": ["#002D62", "#ffffff", "#CE1126"],
  "puerto-rico": ["#ED0000", "#ffffff", "#0050F0"], cuba: ["#002A8F", "#ffffff", "#CF142B"], venezuela: ["#FFCC00", "#00247D", "#CF142B"], ecuador: ["#FFDD00", "#034EA2", "#ED1C24"],
  peru: ["#D91023", "#ffffff", "#D91023"], paraguay: ["#D52B1E", "#ffffff", "#0038A8"], uruguay: ["#0038A8", "#ffffff", "#FCD116"],
}

const once = (list: RecallWord[]) => list.filter((w, i) => list.findIndex((x) => x.es === w.es) === i)
function mix<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
type Group = { title: string; words: RecallWord[] }
const MINE = "My words"
/** The player's own words are pink, and don't change the colors of the rest. */
const tint = (groups: Group[], i: number) => (groups[i].title === MINE ? "#DB2777" : groupColor(groups[i].title, i - (groups[0].title === MINE ? 1 : 0)))
type Tab = { name: string; groups: Group[] }
/** Every word of a song, in its groups. */
const songTab = (n: number): Tab => ({ name: WORD_GROUPS[n].name, groups: WORD_GROUPS[n].groups.map(([title, words]) => ({ title, words: words.flatMap((es) => SONG_WORDS[n].find((w) => w.es === es) ?? []) })) })
const MIX_BEAT = "salsa", KNOWN_BEAT = "reggaeton", DECK_BEAT = "bachata"
/** The rhythm that goes with some words: their country's, if they all come from one. */
export function beatForSongs(songs: number[]): string {
  const from = [...new Set(songs.map((n) => topicOf(n)?.beat))]
  return from.length === 1 && from[0] ? from[0] : DECK_BEAT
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
      <button onClick={() => setOpen(!open)} aria-haspopup="listbox" aria-expanded={open} aria-label={`${label}: ${value.name}${value.detail ? `, ${value.detail}` : ""}`} data-testid={testId} className="flex min-h-[50px] w-full items-center gap-2.5 rounded-2xl bg-white px-3 lg:min-h-[56px] text-left text-slate-900 active:scale-[.98] transition-transform">
        {value.flag && <span aria-hidden className="shrink-0 text-xl leading-none">{value.flag}</span>}
        <span className="min-w-0 flex-1"><span className="block truncate font-black leading-tight">{value.name}</span>{value.detail && <span className="block truncate text-[13px] font-semibold leading-tight text-slate-600">{value.detail}</span>}</span>
        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 transition-transform" style={{ transform: open ? "rotate(180deg)" : "none" }}><path d="m5 9 7 7 7-7" /></svg>
      </button>
      {open && (
        <ul role="listbox" aria-label={label} className="absolute left-0 right-0 top-full mt-1.5 max-h-[60dvh] overflow-y-auto rounded-2xl bg-white p-1.5 text-slate-900" style={{ boxShadow: "0 18px 50px rgba(0,0,0,.55)" }}>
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

const plain = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/^[-¡¿]+/, "")
/** Find any word from the songs and put it on the pads. */
function WordSearch({ onHear, onClose }: { onHear: (w: RecallWord) => void; onClose: () => void }) {
  const [text, setText] = useState("")
  const mine = useDjWords()
  const words = useMemo(() => once(TOPICS.flatMap((t) => wordsIn(t.songs))).map((w) => ({ w, es: plain(w.es), en: plain(w.en), topic: TOPICS.find((t) => wordsIn(t.songs).some((x) => x.es === w.es))! })), [])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose() } }
    window.addEventListener("keydown", esc, true)
    return () => window.removeEventListener("keydown", esc, true)
  }, [onClose])
  const q = plain(text.trim())
  // Exact words first, then the start of a word, then anywhere
  const rank = (x: { es: string; en: string }) => Math.min(...[x.es, x.en].map((t) => (t === q ? 0 : t.startsWith(q) ? 1 : t.includes(` ${q}`) || t.includes(`/${q}`) ? 2 : q.length > 2 && t.includes(q) ? 3 : 9)))
  const found = q ? words.map((x) => ({ ...x, r: rank(x) })).filter((x) => x.r < 9).sort((a, b) => a.r - b.r || a.es.length - b.es.length).slice(0, 40) : mine.flatMap((es) => words.find((x) => x.w.es === es) ?? []).reverse()
  return (
    <div data-pad-layer="" className="fixed inset-0 z-[340] flex items-end justify-center sm:items-center sm:p-6" style={{ background: "rgba(5,8,25,.6)" }} onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Find a word" data-testid="word-search" onClick={(e) => e.stopPropagation()} className="flex h-[86dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white text-left text-slate-900 sm:h-[72dvh] sm:rounded-3xl">
        <div className="flex items-center gap-2 px-4 pb-3 pt-4 text-white" style={{ background: "linear-gradient(100deg,#6D28D9,#DB2777)" }}>
          <input autoFocus type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Spanish or English" aria-label="Search words" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="search" className="min-h-[48px] min-w-0 flex-1 rounded-2xl bg-white px-4 text-base font-semibold text-slate-900 outline-none placeholder:text-slate-500 focus-visible:ring-4 focus-visible:ring-white/50" />
          <button data-pad-back="" onClick={onClose} className="min-h-[48px] shrink-0 px-2 font-bold">Done</button>
        </div>
        <div className="flex-1 overflow-y-auto px-3 pt-2" style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}>
          {!q && <div className="flex min-h-[44px] items-center justify-between px-1.5"><p className="font-bold">{mine.length ? "Words you added" : "Search any word from the songs"}</p>{mine.length > 0 && <button onClick={clearDjWords} className="min-h-[44px] px-2 text-sm font-bold underline underline-offset-4">Remove all</button>}</div>}
          {q && !found.length && <p className="px-1.5 py-4 text-slate-700">&ldquo;{text.trim()}&rdquo; isn&apos;t in the songs yet. Try another word.</p>}
          <ul>
            {found.map(({ w, topic }) => {
              const added = mine.includes(w.es)
              return (
                <li key={w.es} className="flex items-center gap-1 border-b border-slate-100">
                  <button onClick={() => onHear(w)} aria-label={`Hear ${w.es}`} className="flex min-h-[58px] min-w-0 flex-1 items-center gap-3 px-1.5 text-left active:bg-slate-50">
                    <span aria-hidden className="text-xl leading-none">{topic.flag}</span>
                    <span className="min-w-0"><span lang="es" className="block font-bold leading-tight">{w.es}</span><span className="block text-sm leading-tight text-slate-600">{w.en} · {topic.name}</span></span>
                  </button>
                  <button onClick={() => toggleDjWord(w.es)} aria-pressed={added} aria-label={added ? `Remove ${w.es}` : `Add ${w.es}`} className="min-h-[44px] shrink-0 rounded-full px-4 text-sm font-bold active:scale-95 transition-transform" style={added ? { background: "#EDE9FE", color: "#5B21B6" } : { background: "#6D28D9", color: "#fff" }}>{added ? "✓ Added" : "+ Add"}</button>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </div>
  )
}

/** All the words of one song on pads, sized so they fit the screen. If there are too many, the pads scroll. */
function Pads({ groups, paint, keys, onTap }: { groups: Group[]; paint: (g: number, w: RecallWord) => Paint; keys: boolean; onTap: (w: RecallWord, el: HTMLElement) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = box.current!, look = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    look()
    const o = new ResizeObserver(look)
    o.observe(el)
    return () => o.disconnect()
  }, [])
  const GAP = 6, HEAD = groups.length > 1 || groups[0]?.title ? 22 : 0
  // Wide enough for the longest word, so nothing is cut off
  const longest = Math.max(4, ...groups.flatMap((g) => g.words.flatMap((w) => w.es.split(" ").map((p) => p.length))))
  const phrases = groups.some((g) => g.words.some((w) => w.es.length > 13))
  const least = Math.max(keys ? 104 : 72, longest * 7.4 + 12, phrases ? 100 : 0)
  const count = groups.reduce((n, g) => n + g.words.length, 0)
  const most = Math.max(1, Math.min(keys ? 6 : 5, Math.floor((size.w + GAP) / (least + GAP))))
  // Small groups share a line when their pads and titles fit side by side
  const linesAt = (c: number) => {
    const wide = size.w / c, lines: { free: number; groups: number[] }[] = []
    groups.forEach((g, i) => {
      const last = lines[lines.length - 1], n = g.words.length, titled = (j: number) => groups[j].title.length * 7.2 + 16 <= groups[j].words.length * wide
      if (last && last.free >= n && titled(i) && last.groups.every(titled)) { last.free -= n; last.groups.push(i) }
      else lines.push({ free: n < c ? c - n : 0, groups: [i] })
    })
    return lines.map((l) => l.groups)
  }
  const rowsAt = (c: number) => linesAt(c).reduce((n, l) => n + (l.length > 1 ? 1 : Math.ceil(groups[l[0]].words.length / c)), 0)
  const tallAt = (c: number) => { const l = linesAt(c).length; return (size.h - l * HEAD - rowsAt(c) * GAP - (l - 1) * 4) / rowsAt(c) }
  // Fewer, bigger pads when there is room for them
  let cols = most
  while (cols > 3 && count > 0 && tallAt(cols - 1) >= (keys ? 84 : 62)) cols--
  const tall = Math.max(40, Math.min(keys ? 104 : 88, Math.floor(tallAt(cols))))
  // On pads that scroll, a tap counts when the finger lifts, so a swipe stays quiet
  const fits = tallAt(cols) >= 40
  let k = 0
  return (
    <div ref={box} data-testid="dj-pads" className="min-h-0 flex-1 overflow-y-auto overscroll-contain" style={{ scrollbarWidth: "none" }}>
      {size.w > 0 && linesAt(cols).map((line, li) => <div key={li} className="flex" style={{ marginTop: li ? 4 : 0, gap: GAP }}>{line.map((gi) => { const g = groups[gi], across = line.length > 1 ? g.words.length : cols; return (
        <section key={g.title} aria-label={g.title || "Words"} className="min-w-0" style={{ width: across === cols ? "100%" : `calc((100% - ${(cols - 1) * GAP}px) / ${cols} * ${across} + ${(across - 1) * GAP}px)` }}>
          {HEAD > 0 && <h3 className="flex items-center gap-1.5 truncate pl-0.5 text-[13px] font-bold leading-none" style={{ height: HEAD }}><span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: tint(groups, gi), boxShadow: "0 0 0 1.5px rgba(255,255,255,.75)" }} />{g.title}</h3>}
          <div className="grid" style={{ gridTemplateColumns: `repeat(${across}, minmax(0, 1fr))`, gap: GAP, paddingBottom: GAP }}>
            {g.words.map((w) => {
              const p = paint(gi, w), i = k++, long = Math.max(...w.es.split(" ").map((x) => x.length))
              return (
                <button key={w.es} data-dj-pad={i} onPointerDown={(e) => { if (fits && !e.button) onTap(w, e.currentTarget) }} onClick={(e) => { if (!fits || e.detail === 0) onTap(w, e.currentTarget) }}
                  className="relative flex min-w-0 flex-col items-center justify-center rounded-xl px-1 text-center"
                  style={{ height: tall, background: p.bg, color: p.ink, containerType: "inline-size", boxShadow: `inset 0 1.5px 0 rgba(255,255,255,.35), inset 0 -3px 0 rgba(0,0,0,.2)${p.line ? `, 0 0 0 1.5px ${p.line}` : ""}` }}>
                  <span lang="es" className="block max-w-full font-black leading-[1.05]" style={{ fontSize: `clamp(11px, ${(136 / Math.max(4, long)).toFixed(1)}cqw, ${tall > 60 ? 20 : w.es.length > 12 && w.es.includes(" ") ? 13 : 17}px)` }}>{w.es}</span>
                  {(tall > 52 || !w.es.includes(" ") || cols < 4) && <span className="block w-full truncate font-semibold leading-tight" style={{ fontSize: tall > 60 ? 12.5 : 11 }}>{w.en}</span>}
                  {keys && KEYS[i] && <kbd aria-hidden className="absolute right-1.5 top-1 font-sans text-[11px] font-bold opacity-70">{KEYS[i]}</kbd>}
                </button>
              )
            })}
          </div>
        </section>
      ) })}</div>)}
    </div>
  )
}

/** Send the song in the loop to a friend, or open one that a friend sent. */
function SendSong({ song, onOpen, onClose }: { song: SharedBeat; onOpen: (s: SharedBeat) => void; onClose: () => void }) {
  const [note, setNote] = useState("")
  const [pasted, setPasted] = useState("")
  const link = useMemo(() => (song.hits.length ? linkFor(song) : ""), [song])
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    title.current?.focus()
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose() } }
    window.addEventListener("keydown", esc, true)
    return () => window.removeEventListener("keydown", esc, true)
  }, [onClose])
  const copy = async () => { try { await navigator.clipboard.writeText(link); setNote("Link copied. Paste it in a message.") } catch { setNote("Press and hold the link below to copy it.") } }
  const send = async () => {
    if (!navigator.share) return copy()
    try { await navigator.share({ text: "Listen to the song I made in HablaBeat! 🎧", url: link }) } catch (e) { if ((e as Error).name !== "AbortError") await copy() }
  }
  const friend = readLink(pasted)
  const words = [...new Set(song.hits.flatMap((h) => h.word ?? []))]
  return (
    <div data-pad-layer="" className="fixed inset-0 z-[340] flex items-end justify-center sm:items-center sm:p-6" style={{ background: "rgba(5,8,25,.6)" }} onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="send-song" data-testid="send-song" onClick={(e) => e.stopPropagation()} className="max-h-[86dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white px-5 pt-4 text-left text-slate-900 sm:rounded-3xl" style={{ paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}>
        <div className="flex items-center gap-2"><h2 id="send-song" ref={title} tabIndex={-1} className="flex-1 text-2xl font-black outline-none">Send your song</h2><button data-pad-back="" onClick={onClose} aria-label="Close" className="-mr-2 grid h-11 w-11 place-items-center text-2xl">✕</button></div>
        {link ? <>
          <p className="mt-1 text-slate-700">Your friend taps the link, and DJ mode opens with your {beatOf(song.beat).name} song{words.length > 0 && <>: <span lang="es" className="font-bold">{words.join(", ")}</span></>}.</p>
          <div className="mt-4 flex gap-2">
            <button onClick={() => void send()} className="min-h-[52px] flex-[1.6] rounded-full font-black text-white active:scale-[.98] transition-transform" style={{ background: "#6D28D9" }}>Send to a friend</button>
            <button onClick={() => void copy()} className="min-h-[52px] flex-1 rounded-full font-bold active:scale-[.98] transition-transform" style={{ background: "#EDE9FE", color: "#5B21B6" }}>Copy link</button>
          </div>
          <p role="status" className="mt-2 min-h-[24px] text-sm font-semibold text-slate-700">{note}</p>
          {note.startsWith("Press") && <input readOnly value={link} aria-label="Link to your song" onFocus={(e) => e.currentTarget.select()} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base" />}
        </> : <p className="mt-1 text-slate-700">Press Record and tap some words first. Then you can send your song from here.</p>}
        <div className="mt-3 border-t border-slate-200 pt-4">
          <label htmlFor="friend-song" className="font-bold">Did a friend send you one?</label>
          <div className="mt-2 flex gap-2">
            <input id="friend-song" value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="Paste the link" autoCapitalize="none" autoCorrect="off" spellCheck={false} className="min-h-[48px] min-w-0 flex-1 rounded-2xl border border-slate-300 px-3.5 text-base outline-none focus-visible:ring-4 focus-visible:ring-violet-300" />
            <button disabled={!friend} onClick={() => friend && onOpen(friend)} className="min-h-[48px] rounded-full px-5 font-bold text-white disabled:opacity-40" style={{ background: "#6D28D9" }}>Open</button>
          </div>
          {pasted.trim() && !friend && <p role="status" className="mt-1.5 text-sm text-slate-700">That isn&apos;t a HablaBeat song link.</p>}
        </div>
      </div>
    </div>
  )
}

/** DJ mode. One choice sets the scene: a topic brings its words, its country's rhythm, and the bunny in its country's clothes. */
export default function DjBooth({ deck, start, shared, onClose }: { /** A friend's song, from a link. */ shared?: SharedBeat; /** The flashcards it was opened from. */ deck?: { title: string; words: RecallWord[]; songs?: number[] }; /** A song to open with. */ start?: Hit[]; onClose: () => void }) {
  const dj = useDj()
  const wide = useWide()
  const beat = beatOf(dj.beat)
  const known = useKnownCards()
  const mine = useDjWords()
  // Flashcards from one song or one country open right there; mixed ones get a page of their own
  const home = deck?.songs?.length ? TOPICS.find((t) => deck.songs!.every((n) => n >= t.songs[0] && n <= t.songs[1])) : undefined
  const [setId, setSetId] = useState(() => (shared?.topic ?? (home ? home.name : deck ? "deck" : TOPICS[0].name)))
  const [tab, setTab] = useState(() => (home && new Set(deck!.songs).size === 1 ? deck!.songs![0] - home.songs[0] : 0))
  const [mixed, setMixed] = useState<RecallWord[]>([])
  const [sending, setSending] = useState(false)
  /** A friend's song, waiting for the tap that lets it play. */
  const [gift, setGift] = useState<SharedBeat | null>(null)
  const receive = (s: SharedBeat) => {
    openSong(s)
    const t = TOPICS.find((x) => x.name === s.topic) ?? TOPICS.find((x) => x.beat === s.beat) ?? TOPICS[0]
    setSetId(t.name)
    // Open the page with the first of the friend's words
    const first = s.hits.find((h) => h.word)?.word, i = Array.from({ length: t.songs[1] - t.songs[0] + 1 }, (_, k) => SONG_WORDS[t.songs[0] + k]).findIndex((l) => l.some((w) => w.es === first))
    setTab(Math.max(0, i)); setSending(false); setRecording(false); setGift(s)
  }
  const topic = TOPICS.find((t) => t.name === setId)
  const everyKnown = useMemo(() => allWords().filter((w) => isKnown(known, w.es)), [known])
  const choices: Choice[] = [
    ...(deck && !home ? [{ id: "deck", flag: "🃏", name: deck.title, detail: `Your flashcards · ${beatOf(DECK_BEAT).name}` }] : []),
    ...TOPICS.map((t) => ({ id: t.name, flag: t.flag, name: t.name, detail: `${t.country} · ${beatOf(t.beat).name}` })),
    { id: "mix", flag: "🎲", name: "Surprise mix", detail: `Words from any song · ${beatOf(MIX_BEAT).name}` },
    ...(everyKnown.length >= 3 ? [{ id: "known", flag: "⭐", name: "Words I know", detail: `${once(everyKnown).length} so far · ${beatOf(KNOWN_BEAT).name}` }] : []),
  ]
  const tabs: Tab[] = useMemo(() => {
    if (topic) return Array.from({ length: topic.songs[1] - topic.songs[0] + 1 }, (_, i) => songTab(topic.songs[0] + i))
    if (setId === "mix") return [{ name: "Mix", groups: [{ title: "", words: mixed }] }]
    if (setId === "known") return [{ name: "Known", groups: TOPICS.map((t) => ({ title: `${t.flag} ${t.name}`, words: once(wordsIn(t.songs).filter((w) => isKnown(known, w.es))) })).filter((g) => g.words.length) }]
    return [{ name: deck!.title, groups: [{ title: "", words: once(deck!.words) }] }]
  }, [topic, setId, mixed, known, deck])
  const shown = tabs[Math.min(tab, tabs.length - 1)]
  // Words the player added come first, on every page
  const added = useMemo(() => { const all = allWords(); return mine.flatMap((es) => all.find((w) => w.es === es) ?? []) }, [mine])
  const groups = useMemo(() => {
    const rest = shown.groups.map((g) => ({ ...g, words: g.words.filter((w) => !mine.includes(w.es)) })).filter((g) => g.words.length)
    return added.length ? [{ title: MINE, words: added }, ...rest.map((g) => ({ ...g, title: g.title || "Words" }))] : rest
  }, [shown, added, mine])
  const pads = useMemo(() => groups.flatMap((g) => g.words), [groups])
  const paint = (gi: number, w: RecallWord): Paint => paintOf(w.es) ?? { bg: tint(groups, gi), ink: "#fff" }
  const deal = () => setMixed(mix(once(allWords())).slice(0, 20))
  const choose = (id: string) => {
    setSetId(id); setTab(0); setSaid(null)
    if (id === "mix") deal()
    pickBeat(TOPICS.find((t) => t.name === id)?.beat ?? (id === "mix" ? MIX_BEAT : id === "known" ? KNOWN_BEAT : DECK_BEAT))
  }
  const [story, setStory] = useState(false)
  const [finding, setFinding] = useState(false)
  const [mixer, setMixer] = useState(false)
  const [recording, setRecording] = useState(false)
  const [said, setSaid] = useState<RecallWord | null>(null)
  const last = useRef<{ es: string; chop: Chop; when: number } | null>(null)
  const bunny = useRef<HTMLDivElement>(null), lights = useRef<HTMLDivElement>(null), bar = useRef<HTMLSpanElement>(null)
  // A word in the loop keeps its color, even after the pads change
  const dots = useRef(new Map<string, string>())
  groups.forEach((g, gi) => g.words.forEach((w) => { if (!dots.current.has(w.es)) dots.current.set(w.es, paint(gi, w).bg) }))
  const colorOf = (es: string) => paintOf(es)?.bg ?? dots.current.get(es) ?? "#A78BFA"

  // The bunny dresses for the country just for the show; his closet stays as it is
  const place = topic && countryId(topic.country), rack = RACKS.find((r) => r.id === place)
  const dancer = (size: string) => <div ref={bunny} className="shrink-0" style={{ transformOrigin: "50% 100%" }}><Bunny className={size} {...(rack ? { trying: wholeRack(rack) } : place ? { trying: { head: "headphones" }, scarf: FLAGS[place] } : {})} /></div>

  useQuietWhenHidden()
  useEffect(() => {
    if (shared) receive(shared)
    else pickBeat(home?.beat ?? (deck ? DECK_BEAT : TOPICS[0].beat))
    warmUp()
    if (start) setHits(start)
    return () => { stopBeat(); setHits([]) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void loadWords(pads.map((w) => w.es)) }, [pads])
  useEffect(() => { if (gift) void loadWords(gift.hits.flatMap((h) => h.word ?? [])) }, [gift])

  useBeat(dj.on, (n) => {
    if (!calm()) bunny.current?.animate([{ transform: "translateY(0) rotate(0) scale(1.06,.93)" }, { transform: `translateY(-7px) rotate(${n % 2 ? 5 : -5}deg)` }, { transform: "none" }], { duration: (60000 / bpmNow(dj)) * 0.9, easing: "ease-out" })
    lights.current?.querySelectorAll("span").forEach((l, i) => { l.style.opacity = i === n % 4 ? "1" : ".25" })
  })
  useEffect(() => {
    if (!dj.on) return
    let f = 0
    const draw = () => { if (bar.current) bar.current.style.transform = `scaleX(${beatNow() / LOOP})`; f = requestAnimationFrame(draw) }
    draw()
    return () => cancelAnimationFrame(f)
  }, [dj.on])

  const flash = (el: HTMLElement) => el.animate([{ transform: "scale(.9)", filter: "brightness(1.45)" }, { transform: "scale(1)", filter: "none" }], { duration: 260, easing: "ease-out" })
  const add = (hit: Hit) => { if (recording) setHits([...dj.hits, hit].slice(-64)) }
  const begin = async () => { if (!dj.on) await startBeat() }
  const toggle = () => { if (dj.on) { stopBeat(); setRecording(false) } else void startBeat() }
  const tap = async (w: RecallWord, el?: HTMLElement) => {
    if (el) flash(el)
    setSaid(w)
    await begin()
    // Quick taps on the same word chop it up, a different way each time
    const now = performance.now(), again = last.current?.es === w.es && now - last.current.when < 2500
    const chop = (again ? (last.current!.chop + 1) % 4 : 0) as Chop
    last.current = { es: w.es, chop, when: now }
    const at = tapWord(w.es, chop)
    if (at) add({ ...at, word: w.es, chop })
  }
  const sound = async (fx: Fx, el: HTMLElement) => { flash(el); await begin(); const at = tapFx(fx); if (at) add({ ...at, fx }) }
  const record = async () => { if (!recording) await begin(); setRecording(!recording) }
  const shut = useCallback(() => setStory(false), []), found = useCallback(() => setFinding(false), []), sent = useCallback(() => setSending(false), [])

  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  keys.current = (e) => {
    if (!wide || story || finding || sending || gift || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
    const name = /^(?:Digit|Numpad|Key)(\w)$/.exec(e.code)?.[1] ?? "", n = KEYS.indexOf(name), q = FX_KEYS.indexOf(name)
    const el = document.querySelector<HTMLElement>(n >= 0 ? `[data-dj-pad="${n}"]` : q >= 0 ? `[data-dj-fx="${q}"]` : "none")
    if (!el) return
    e.preventDefault()
    if (n >= 0) void tap(pads[n], el); else void sound(FX[q].id, el)
  }
  useEffect(() => { const k = (e: KeyboardEvent) => keys.current(e); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k) }, [])

  const small = "min-h-[44px] flex-1 rounded-2xl text-sm font-bold active:scale-95 transition-transform disabled:opacity-40"
  const dark = { background: "rgba(255,255,255,.12)" }
  const label = "text-[13px] font-bold text-white/85"
  const square = "grid h-[50px] w-[50px] shrink-0 place-items-center rounded-2xl active:scale-95 transition-transform lg:h-14 lg:w-14"
  const line = { fill: "none", stroke: "currentColor", strokeWidth: 2.6, strokeLinecap: "round", strokeLinejoin: "round" } as const

  const turntable = (size: string, middle: string) => (
    <button data-pad-first="" onClick={toggle} aria-label={dj.on ? "Stop the beat" : "Start the beat"} data-testid="dj-play" className={`relative grid shrink-0 place-items-center rounded-full active:scale-95 transition-transform ${size}`} style={{ background: "#0b0b12", boxShadow: "0 6px 18px rgba(0,0,0,.45), 0 0 0 3px rgba(255,255,255,.16)" }}>
      <span aria-hidden className="dj-record absolute inset-0 rounded-full" style={{ animationPlayState: dj.on ? "running" : "paused", background: "conic-gradient(from 20deg, rgba(255,255,255,.22), transparent 12%, transparent 50%, rgba(255,255,255,.22) 56%, transparent 66%), repeating-radial-gradient(circle, #14141d 0 3px, #23232f 3px 5px)" }}><span className="absolute left-1/2 top-[10%] h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-pink-400" /></span>
      <span aria-hidden className={`relative grid place-items-center rounded-full ${middle}`} style={{ background: "#F472B6", color: "#1e1b4b" }}>{dj.on ? <svg width="55%" height="55%" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="4" width="5" height="16" rx="1.5" /><rect x="14" y="4" width="5" height="16" rx="1.5" /></svg> : <svg width="60%" height="60%" viewBox="0 0 24 24" fill="currentColor"><path d="M8 4.6v14.8a1 1 0 0 0 1.5.9l12-7.4a1 1 0 0 0 0-1.8l-12-7.4A1 1 0 0 0 8 4.6Z" transform="translate(-2)" /></svg>}</span>
    </button>
  )
  const learn = <button onClick={() => setStory(true)} data-testid="learn-beat" aria-label={`Learn about ${beat.name}`} className="flex min-h-[32px] max-w-full items-center gap-2 text-left text-[15px] font-black leading-tight lg:min-h-[44px] lg:text-xl"><span className="truncate">{beat.name}</span><span className="shrink-0 text-[13px] font-bold underline underline-offset-4 lg:text-base" style={{ color: "#DDD6FE" }}>{wide ? "Learn about it" : "Learn"}</span></button>
  const word = <p aria-live="polite" className="min-w-0 truncate leading-tight">{said ? <><span lang="es" className="font-black lg:text-2xl">{said.es}</span> <span className="text-sm font-semibold text-white/90 lg:text-lg">{said.en}</span></> : <span className="text-sm font-semibold text-white/85">{dj.on ? "Tap the words" : "Tap a word to start"}</span>}</p>
  const picker = (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1"><Picker label="Words, country and beat" testId="word-picker" value={{ ...(choices.find((c) => c.id === setId) ?? choices[0]), ...(topic && { detail: topic.country }) }} choices={choices} onPick={choose} /></div>
      <button onClick={() => setFinding(true)} aria-label="Find a word to add" data-testid="find-word" className={square} style={dark}><svg aria-hidden width="24" height="24" viewBox="0 0 24 24" {...line}><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg></button>
      {!wide && <button onClick={() => setMixer(!mixer)} aria-label="Speed and instruments" aria-expanded={mixer} data-testid="dj-mixer" className={square} style={mixer ? { background: "#fff", color: "#1e1b4b" } : dark}><svg aria-hidden width="24" height="24" viewBox="0 0 24 24" {...line}><path d="M5 4v16M12 4v16M19 4v16" /><g fill="currentColor"><circle cx="5" cy="14" r="2.2" /><circle cx="12" cy="8" r="2.2" /><circle cx="19" cy="15" r="2.2" /></g></svg></button>}
    </div>
  )
  const controls = (
    <div className="flex flex-col gap-2.5 lg:gap-4" data-testid="dj-controls">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
        <div>
          <label htmlFor="dj-tempo" className={`${label} flex justify-between`}>Tempo <span className="tabular-nums">{bpmNow(dj)} BPM</span></label>
          <input id="dj-tempo" type="range" min={TEMPO.min * 100} max={TEMPO.max * 100} step={5} value={Math.round(dj.tempo * 100)} onChange={(e) => setTempo(Number(e.target.value) / 100)} aria-valuetext={`${bpmNow(dj)} beats per minute`} className="mt-0.5 h-10 w-full" style={{ accentColor: "#F472B6" }} />
        </div>
        <div role="radiogroup" aria-label="Voice speed">
          <p className={label}>Voice speed</p>
          <div className="mt-1 flex gap-1 rounded-2xl p-1" style={dark}>{(["slow", "normal", "fast"] as Pace[]).map((p) => <button key={p} role="radio" aria-checked={dj.pace === p} onClick={() => setPace(p)} className="min-h-[36px] flex-1 rounded-xl text-[13px] font-bold capitalize active:scale-95 transition-transform" style={dj.pace === p ? { background: "#fff", color: "#1e1b4b" } : undefined}>{p}</button>)}</div>
        </div>
      </div>
      <div className="flex gap-2">{LAYERS.map((l) => <button key={l.id} role="switch" aria-checked={dj.layers[l.id]} onClick={() => toggleLayer(l.id)} className={small} style={dj.layers[l.id] ? { background: "rgba(167,139,250,.38)", border: "1px solid #A78BFA" } : { ...dark, border: "1px solid transparent", opacity: 0.6 }}><span aria-hidden>{l.icon}</span> {l.name}</button>)}</div>
    </div>
  )
  const songs = tabs.length > 1 ? (
    <div role="tablist" aria-label="Songs" className="flex gap-1 rounded-2xl p-1" style={dark}>
      {tabs.map((t, i) => <button key={t.name} role="tab" aria-selected={t === shown} onClick={() => setTab(i)} className={`min-h-[38px] min-w-0 flex-auto rounded-xl px-1.5 font-bold leading-tight active:scale-95 transition-transform ${tabs.length > 3 ? "text-xs" : "text-[13px]"} lg:text-base`} style={t === shown ? { background: "#fff", color: "#1e1b4b" } : undefined}>{t.name}</button>)}
    </div>
  ) : setId === "mix" ? <button onClick={deal} className={`${small} flex-none`} style={dark}>🎲 New words</button> : null
  const effects = (
    <div role="group" aria-label="Sound effects" className="grid grid-cols-4 gap-1.5 lg:gap-2.5">
      {FX.map((f, i) => <button key={f.id} data-dj-fx={i} onPointerDown={(e) => { e.preventDefault(); void sound(f.id, e.currentTarget) }} onClick={(e) => { if (e.detail === 0) void sound(f.id, e.currentTarget) }} className="relative flex min-h-[44px] items-center justify-center gap-1 rounded-2xl text-[13px] font-bold lg:min-h-[56px] lg:text-base" style={{ ...dark, border: "1px solid rgba(255,255,255,.22)" }}><span aria-hidden className="text-lg leading-none">{f.icon}</span>{f.name}{wide && <kbd aria-hidden className="absolute right-2 top-1 font-sans text-[11px] opacity-70">{FX_KEYS[i]}</kbd>}</button>)}
    </div>
  )
  const loop = (
    <div className="rounded-2xl p-1.5 lg:p-2.5" style={dark}>
      <div aria-hidden className="relative mb-1.5 h-3.5 overflow-hidden rounded-full lg:h-5" style={{ background: "rgba(0,0,0,.35)" }}>
        <span ref={bar} className="absolute inset-0 origin-left" style={{ background: recording ? "rgba(244,63,94,.55)" : "rgba(167,139,250,.4)", transform: "scaleX(0)" }} />
        {dj.hits.map((h, i) => <span key={i} className="absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full" style={{ left: `${(h.at / LOOP) * 97 + 0.5}%`, background: h.word ? colorOf(h.word) : "#fff", boxShadow: "0 0 0 1px rgba(255,255,255,.7)" }} />)}
      </div>
      <div className="flex gap-1.5">
        <button onClick={() => void record()} aria-pressed={recording} data-testid="dj-record" className={`${small} flex-[1.6]`} style={{ background: recording ? "#fff" : "#E11D48", color: recording ? "#BE123C" : "#fff" }}><span aria-hidden>●</span> {recording ? "Stop" : "Record"}</button>
        <button disabled={!dj.hits.length} onClick={() => setHits(dj.hits.slice(0, -1))} className={small} style={dark}>Undo</button>
        <button disabled={!dj.hits.length} onClick={() => setHits([])} className={small} style={dark}>Clear</button>
        <button onClick={() => { setRecording(false); setSending(true) }} data-testid="dj-send" className={small} style={dj.hits.length ? { background: "#fff", color: "#1e1b4b" } : dark}>Send</button>
      </div>
    </div>
  )
  const pulse = <div ref={lights} aria-hidden className="flex gap-1.5">{[0, 1, 2, 3].map((i) => <span key={i} className="h-2.5 w-2.5 rounded-full" style={{ background: i ? "#A78BFA" : "#F472B6", opacity: 0.25 }} />)}</div>
  const close = <button data-pad-back="" onClick={onClose} aria-label="Close DJ mode" className="-ml-2 grid h-11 w-10 shrink-0 place-items-center text-2xl">✕</button>
  const grid = <Pads key={`${setId} ${tab}`} groups={groups} paint={paint} keys={wide} onTap={(w, el) => void tap(w, el)} />

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="DJ mode" data-testid="dj" data-pad-layer="" className="fixed inset-0 z-[330] safe-screen overflow-y-auto text-white" style={{ background: "radial-gradient(120% 70% at 50% 0%, #4c1d95 0%, #1e1b4b 45%, #0b1026 100%)", touchAction: "manipulation" }}>
      {wide ? (
        <div className="mx-auto flex h-full min-h-[600px] max-w-[1500px] flex-col px-6 pb-5">
          <div className="flex items-center gap-2 py-2">{close}<h2 className="flex-1 text-xl font-black">DJ mode</h2>{pulse}</div>
          <div className="flex min-h-0 flex-1 gap-8">
            <div className="flex w-[340px] shrink-0 flex-col gap-4 overflow-y-auto pb-2 pl-1 pr-1 pt-1">
              {picker}
              <div className="flex items-end justify-between gap-2">{turntable("h-40 w-40", "h-16 w-16")}{dancer("h-40 w-40")}</div>
              <div>{learn}{word}</div>
              {controls}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-3">{songs}{grid}{effects}{loop}</div>
          </div>
        </div>
      ) : (
        <div className="mx-auto flex h-full min-h-[540px] max-w-xl flex-col gap-1.5 px-3 pb-2">
          <div className="flex items-center gap-2 pt-1">
            {close}{turntable("h-[52px] w-[52px]", "h-7 w-7")}
            <div className="min-w-0 flex-1 pl-1">{learn}{word}</div>
            <div className="flex shrink-0 flex-col items-center gap-1">{dancer("h-[58px] w-[58px]")}{pulse}</div>
          </div>
          {picker}
          {mixer && controls}
          {songs}
          {grid}
          {effects}
          {loop}
        </div>
      )}
      {story && <BeatStory beat={beat} playing={dj.on} onPlay={toggle} onClose={shut} />}
      {sending && <SendSong song={{ topic: topic?.name, beat: dj.beat, tempo: dj.tempo, pace: dj.pace, layers: dj.layers, hits: dj.hits }} onOpen={receive} onClose={sent} />}
      {gift && (
        <div data-pad-layer="" className="fixed inset-0 z-[340] grid place-items-center p-6" style={{ background: "rgba(5,8,25,.72)" }}>
          <div role="dialog" aria-modal="true" aria-labelledby="friend-beat" data-testid="friend-beat" className="w-full max-w-sm rounded-3xl bg-white p-6 text-center text-slate-900">
            <Bunny className="mx-auto h-28 w-28" {...(rack ? { trying: wholeRack(rack) } : place ? { trying: { head: "headphones" }, scarf: FLAGS[place] } : {})} />
            <h2 id="friend-beat" className="mt-2 text-2xl font-black">Your friend made you a song!</h2>
            <p className="mt-1 text-slate-700">{topic?.flag} {beatOf(gift.beat).name}{gift.hits.some((h) => h.word) && <>: <span lang="es" className="font-bold">{[...new Set(gift.hits.flatMap((h) => h.word ?? []))].join(", ")}</span></>}</p>
            <button autoFocus data-pad-first="" onClick={() => { setGift(null); void startBeat() }} className="mt-5 min-h-[56px] w-full rounded-full text-lg font-black text-white active:scale-[.98] transition-transform" style={{ background: "#6D28D9" }}>Play it</button>
            <button data-pad-back="" onClick={() => setGift(null)} className="mt-1 min-h-[44px] w-full font-bold text-slate-700">Not now</button>
          </div>
        </div>
      )}
      {finding && <WordSearch onHear={(w) => { void loadWords([w.es]).then(() => tap(w)) }} onClose={found} />}
    </div>, document.body)
}
