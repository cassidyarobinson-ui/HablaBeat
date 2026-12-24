"use client"

import { useState } from "react"
import { SONG_WORDS, type RecallWord } from "@/lib/songs/words"

const PAIRS = 4
const shuffle = <T,>(list: T[]) => list.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x)

/** Words from the song with no two alike, new ones first. */
function deal(song: number, used: Set<string>): { words: RecallWord[]; english: RecallWord[] } {
  const words: RecallWord[] = []
  // Words spelled the same in both languages give the answer away: last choice.
  const rank = (w: RecallWord) => Number(used.has(w.es)) + (w.es.toLowerCase() === w.en.toLowerCase() ? 2 : 0)
  const all = shuffle(SONG_WORDS[song] ?? []).sort((a, b) => rank(a) - rank(b))
  for (const w of all) {
    if (words.length < PAIRS && !words.some((x) => x.es === w.es || x.en.toLowerCase() === w.en.toLowerCase())) words.push(w)
  }
  return { words: shuffle(words), english: shuffle(words) }
}

export const hasWarmUp = (song: number) => deal(song, new Set()).words.length === PAIRS

/** Match four words from the song while it downloads. Practice only: nothing is scored. */
export default function WarmUp({ song, onTouch }: { song: number; onTouch: () => void }) {
  const [used, setUsed] = useState<Set<string>>(new Set())
  const [round, setRound] = useState(() => deal(song, new Set()))
  const [picked, setPicked] = useState<{ side: "es" | "en"; word: RecallWord } | null>(null)
  const [matched, setMatched] = useState<string[]>([])
  const [wrong, setWrong] = useState<string | null>(null)
  const complete = matched.length === round.words.length

  const tap = (side: "es" | "en", word: RecallWord) => {
    onTouch()
    setWrong(null)
    if (!picked || picked.side === side) { setPicked({ side, word }); return }
    setPicked(null)
    if (picked.word.es === word.es) setMatched((m) => [...m, word.es])
    else setWrong(`${side}-${word.es}`)
  }
  const again = () => {
    const next = new Set([...used, ...matched])
    setUsed(next)
    setRound(deal(song, next))
    setMatched([])
  }

  const column = (side: "es" | "en", list: RecallWord[]) => (
    <div className="flex-1 space-y-2">
      {list.map((w) => {
        const done = matched.includes(w.es)
        const on = picked?.side === side && picked.word.es === w.es
        const no = wrong === `${side}-${w.es}`
        return (
          <button key={w.es} lang={side} disabled={done} aria-pressed={on} onClick={() => tap(side, w)}
            className="min-h-[52px] w-full rounded-2xl px-2 font-extrabold leading-tight active:scale-95 transition-transform"
            style={{ background: done ? "#dcfce7" : no ? "#fee2e2" : on ? "#e6f1fd" : "#fff", color: done ? "#14532d" : "#0f172a", border: `2px solid ${done ? "#15803d" : no ? "#b91c1c" : on ? "#0A75D3" : "#cfdcf0"}` }}>
            {w[side]}{done && <span className="sr-only">, matched</span>}
          </button>
        )
      })}
    </div>
  )
  return (
    <div className="mt-5 w-full" data-testid="warm-up">
      <h2 className="mb-2 text-lg font-black">{complete ? "¡Muy bien!" : "Warm up: match the words"}</h2>
      <div className="flex gap-2">{column("es", round.words)}{column("en", round.english)}</div>
      <p aria-live="polite" className="sr-only">{wrong ? "Not a match. Try again." : complete ? "All matched." : ""}</p>
      {complete && <button onClick={again} className="mt-2 min-h-[48px] px-6 font-extrabold" style={{ color: "#075AA3" }}>More words</button>}
    </div>
  )
}
