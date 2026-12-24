"use client"

import { useState } from "react"
import RecallTest from "./recall-test"
import { isWeak, removeFromLater, useComprehension, weakWords, type Mastery } from "@/lib/songs/comprehension"
import { hasRecall } from "@/lib/songs/quiz"

type Song = { number: number; title: string }
const LABEL: Record<Mastery, string> = { not_started: "Not tried", learning: "Learning", mastered: "Mastered" }

function lastTried(iso: string) {
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 86400000)
  if (days <= 0) return "today"
  if (days === 1) return "yesterday"
  if (days < 14) return `${days} days ago`
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" })
}

export default function MyWordsView({ songs, onCoins, onPickSong }: { songs: Song[]; onCoins: (n: number) => void; onPickSong: () => void }) {
  const store = useComprehension()
  const [test, setTest] = useState<{ song: number } | { practice: ReturnType<typeof weakWords> } | null>(null)
  const [filter, setFilter] = useState<"all" | "learning" | "mastered">("all")
  const [open, setOpen] = useState<number | null>(null)

  const title = (n: number) => songs.find((s) => s.number === n)?.title ?? `Song ${n}`
  const weak = weakWords(store)
  const later = store.later.filter(hasRecall)
  const tried = songs.filter((s) => store.songs[s.number])
  const shown = tried.filter((s) => filter === "all" || store.songs[s.number].mastery === filter)
  const learned = Object.values(store.songs).flatMap((s) => Object.values(s.words)).filter((w) => w.streak >= 2).length
  const pill = "min-h-[44px] px-4 rounded-full font-black text-sm active:scale-95 transition-transform flex-shrink-0"

  const dialog = test && ("song" in test
    ? <RecallTest title={title(test.song)} song={test.song} onCoins={onCoins} onClose={() => setTest(null)} />
    : <RecallTest title="Words to practice" practice={test.practice} onClose={() => setTest(null)} />)

  if (tried.length === 0 && later.length === 0) {
    return (
      <div className="text-center px-6 py-16">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/me-bunny.svg" alt="" className="w-24 h-24 mx-auto object-contain" />
        <h2 className="font-black text-xl mt-4">No words yet</h2>
        <p className="text-gray-700 mt-1">Finish a song, then try 5 quick questions.</p>
        <button onClick={onPickSong} className={`${pill} mt-5 px-8 text-white`} style={{ background: "#0A75D3" }}>Pick a song</button>
        {dialog}
      </div>
    )
  }

  return (
    <div className="px-4 pt-4 pb-16 max-w-md mx-auto text-gray-900" data-testid="my-words">
      <div className="grid grid-cols-2 gap-2 mb-5">
        {[[learned, "words learned"], [tried.filter((s) => store.songs[s.number].mastery === "mastered").length, "songs mastered"]].map(([n, l]) => (
          <div key={l} className="rounded-2xl bg-white px-4 py-3" style={{ border: "1px solid #dfe7f3" }}>
            <div className="text-2xl font-black tabular-nums">{n}</div>
            <div className="text-sm font-semibold text-gray-700">{l}</div>
          </div>
        ))}
      </div>

      {later.length > 0 && (
        <section className="mb-6">
          <h2 className="font-black mb-2">Ready when you are</h2>
          {later.map((n) => (
            <div key={n} className="flex items-center gap-2 mb-2 rounded-2xl bg-white pl-4 pr-2 py-2" style={{ border: "1px solid #dfe7f3" }}>
              <span className="flex-1 font-bold truncate">{title(n)}</span>
              <button onClick={() => removeFromLater(n)} aria-label={`Remove ${title(n)} from this list`} className="w-11 h-11 text-gray-600">✕</button>
              <button onClick={() => setTest({ song: n })} className={`${pill} text-white`} style={{ background: "#0A75D3" }}>Try it</button>
            </div>
          ))}
        </section>
      )}

      {weak.length > 0 && (
        <section className="mb-6 rounded-2xl p-4" style={{ background: "#fff7e0" }}>
          <h2 className="font-black">Words to practice</h2>
          <ul className="my-2">
            {weak.slice(0, 6).map(({ song, word }) => (
              <li key={`${song}-${word.es}`} className="py-1.5"><b lang="es">{word.es}</b> <span className="text-gray-700">{word.en}</span></li>
            ))}
          </ul>
          {weak.length > 6 && <p className="text-sm text-gray-700 mb-2">and {weak.length - 6} more</p>}
          <button onClick={() => setTest({ practice: weak })} className={`${pill} w-full text-white`} style={{ background: "#0A75D3" }}>Practice these words</button>
        </section>
      )}

      {tried.length > 0 && (
        <section>
          <h2 className="font-black mb-2">Songs</h2>
          <div className="flex gap-2 mb-3">
            {(["all", "learning", "mastered"] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={pill}
                style={filter === f ? { background: "#0f172a", color: "#fff" } : { background: "#fff", border: "1px solid #cfdcf0" }}>
                {f === "all" ? "All" : LABEL[f]}
              </button>
            ))}
          </div>
          {shown.length === 0 && <p className="text-gray-700 py-4">Nothing here yet.</p>}
          {shown.map((s) => {
            const c = store.songs[s.number]
            const words = Object.values(c.words)
            return (
              <div key={s.number} className="mb-2 rounded-2xl bg-white" style={{ border: "1px solid #dfe7f3" }}>
                <button onClick={() => setOpen(open === s.number ? null : s.number)} aria-expanded={open === s.number} className="w-full text-left px-4 py-3 flex items-center gap-3">
                  <span className="flex-1 min-w-0">
                    <span className="block font-black truncate">{s.title}</span>
                    <span className="block text-sm text-gray-700">{c.lastAttemptedAt ? `Last test ${lastTried(c.lastAttemptedAt)}` : "Test not finished yet"}</span>
                  </span>
                  <span className="text-right">
                    <span className="block font-black tabular-nums">{c.lastAttemptedAt ? `${Math.round(c.lastAccuracy * 100)}%` : ""}</span>
                    <span className="block text-sm font-bold" style={{ color: c.mastery === "mastered" ? "#15803d" : "#8a4b00" }}>{LABEL[c.mastery]}</span>
                  </span>
                </button>
                {open === s.number && (
                  <div className="px-4 pb-4">
                    {words.map((w) => (
                      <p key={w.es} className="py-1.5 border-t border-gray-100 flex gap-2">
                        <span className="flex-1"><b lang="es">{w.es}</b> <span className="text-gray-700">{w.en}</span></span>
                        <span className="text-sm font-bold" style={{ color: isWeak(w) ? "#8a4b00" : "#15803d" }}>{isWeak(w) ? "Practice" : "Got it"}</span>
                      </p>
                    ))}
                    <button onClick={() => setTest({ song: s.number })} className={`${pill} w-full mt-2 text-white`} style={{ background: "#0A75D3" }}>Test me again</button>
                  </div>
                )}
              </div>
            )
          })}
        </section>
      )}
      {dialog}
    </div>
  )
}
