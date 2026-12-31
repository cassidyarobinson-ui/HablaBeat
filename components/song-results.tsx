"use client"

import Bunny from "./bunny"

type Note = { text: string; english: string; caught?: boolean; isFill?: boolean }
type Word = { es: string; en: string; hits: number; total: number }

/** Each word once, however often the song repeats it. */
function wordsOf(notes: Note[]): Word[] {
  const map = new Map<string, Word>()
  for (const n of notes) {
    const es = n.text.replace(/[^\p{L}\s]/gu, "").trim().toLowerCase()
    if (n.isFill || !es) continue
    const w = map.get(es) ?? { es, en: n.english?.toLowerCase() === es ? "" : n.english ?? "", hits: 0, total: 0 }
    w.total++
    if (n.caught) w.hits++
    map.set(es, w)
  }
  return [...map.values()]
}

export const starsFor = (hits: number, total: number) => (total && hits / total >= 0.8 ? 3 : total && hits / total >= 0.5 ? 2 : 1)
/** Best results are saved as letter grades; players see stars. */
export const gradeStars = (grade: string) => (/^[AB]/.test(grade) ? 3 : /^[CD]/.test(grade) ? 2 : 1)
export const Stars = ({ n }: { n: number }) => <span role="img" aria-label={`${n} of 3 stars`} className="whitespace-nowrap">{"★".repeat(n)}<span className="opacity-30">{"★".repeat(3 - n)}</span></span>

const Chips = ({ title, words, color }: { title: string; words: Word[]; color: string }) => words.length === 0 ? null : (
  <div className="mt-3 first:mt-0">
    <h2 className="font-extrabold">{title}</h2>
    <ul className="mt-1.5 flex flex-wrap gap-2">
      {words.slice(0, 5).map((w) => (
        <li key={w.es} className={`rounded-full px-3 py-1.5 text-[15px] ${color}`}><b lang="es">{w.es}</b>{w.en && w.en.length <= 14 && <span className="font-medium"> {w.en}</span>}</li>
      ))}
    </ul>
  </div>
)

export default function SongResults({ place, title, notes, best, coins, children, primary, onPrimary, onAgain, onSlower, onSongs, onChallenge, challengeText, pad }: {
  place: string; title: string; notes: Note[]; best: number; coins: number
  /** The optional quiz. */
  children?: React.ReactNode
  primary: string; onPrimary: () => void
  onAgain: () => void; onSlower: () => void; onSongs: () => void; onChallenge: () => void
  challengeText: string; pad: boolean
}) {
  const words = wordsOf(notes)
  const caught = words.filter((w) => w.hits > 0)
  const hits = notes.filter((n) => n.caught).length
  const stars = starsFor(hits, notes.length)
  const good = caught.filter((w) => w.hits / w.total >= 0.5).sort((a, b) => b.hits - a.hits)
  const again = words.filter((w) => w.hits / w.total < 0.5).sort((a, b) => b.total - a.total)
  const link = "min-h-[48px] flex-1 rounded-full bg-white font-extrabold active:scale-95 transition-transform"
  return (
    <div className="mx-auto flex min-h-full w-full max-w-md flex-col items-center justify-center px-5 py-4 text-center text-slate-900" data-testid="results" data-pad-wait="2500">
      <p className="text-sm font-bold text-slate-700">{place} · {title}</p>
      <div role="img" aria-label={`${stars} of 3 stars`} className="mt-1 flex items-end leading-none">
        {[0, 1, 2].map((i) => <span key={i} aria-hidden className={i === 1 ? "text-6xl" : "text-5xl"} style={i < stars ? undefined : { filter: "grayscale(1)", opacity: 0.3 }}>⭐</span>)}
      </div>
      <Bunny className="bunny-dance mt-2 h-24 w-24" />
      <h1 className="mt-1 text-3xl font-black leading-tight">{caught.length > 0 ? `You practiced ${caught.length} ${caught.length === 1 ? "word" : "words"}!` : "You finished the song!"}</h1>
      <p className="mt-1 font-semibold text-slate-700">{hits > 0 ? `Best run: ${best} in a row${coins > 0 ? ` · 💰 +${coins}` : ""}` : "Try it slower and tap along."}</p>

      {(good.length > 0 || again.length > 0) && (
        <div className="mt-4 w-full rounded-3xl bg-white p-4 text-left" data-testid="result-words" style={{ boxShadow: "0 4px 14px rgba(15,23,42,.08)" }}>
          <Chips title="You hit these" words={good} color="bg-green-100 text-green-900" />
          <Chips title={good.length ? "Practice these again" : "Words in this song"} words={again} color="bg-orange-100 text-orange-900" />
        </div>
      )}
      {children}

      {pad && <p className="mt-3 text-sm font-bold">On your pad: step on ← and → together to pick</p>}
      <button data-pad-first onClick={onPrimary} className="mt-4 min-h-[54px] w-full rounded-2xl text-lg font-black text-white active:scale-95 transition-transform" style={{ background: "#0A75D3" }}>{primary}</button>
      <div className="mt-2 flex w-full gap-2">
        <button onClick={onAgain} className={link}>Play again</button>
        <button data-pad-back onClick={onSongs} className={link}>Songs</button>
      </div>
      {stars < 3 && <button onClick={onSlower} className="mt-1 min-h-[48px] px-4 font-extrabold" style={{ color: "#075AA3" }}>Play again, a little slower</button>}
      <button onClick={onChallenge} className="min-h-[48px] px-4 font-bold" style={{ color: "#075AA3" }}>{challengeText}</button>
    </div>
  )
}
