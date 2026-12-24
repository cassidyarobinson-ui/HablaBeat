// Comprehension: what the player remembers from each song.
//
// Kept apart from game scores on purpose: a Recall Test never changes a score,
// grade or stamp. Saved on this phone only. Every attempt has its own id so a
// future sync can send attempts more than once without double counting.
import { useSyncExternalStore } from "react"
import { addDays, dayKey } from "@/lib/daily"
import { hasRecall } from "./quiz"
import { SONG_WORDS, type RecallWord } from "./words"

export type Mastery = "not_started" | "learning" | "mastered"

export interface WordStat {
  es: string
  en: string
  seen: number
  correct: number
  /** Correct answers in a row. A word leaves the practice list at 2. */
  streak: number
  lastSeenAt: string
  /** Day a missed word comes back, and how many reviews it has passed. */
  due?: string
  step?: number
}

export interface RecallAttempt {
  id: string
  song: number
  endedAt: string
  outcome: "completed" | "abandoned"
  asked: number
  correct: number
  missed: string[]
}

export interface SongComprehension {
  /** Completed tests only. */
  attempts: number
  lastAccuracy: number
  bestAccuracy: number
  lastAttemptedAt: string | null
  mastery: Mastery
  words: Record<string, WordStat>
}

export interface ComprehensionStore {
  v: 1
  songs: Record<number, SongComprehension>
  attempts: RecallAttempt[]
  /** Songs the player chose "Later" for. */
  later: number[]
}

const KEY = "hablabeat-comprehension"
const MAX_ATTEMPTS = 500
const EMPTY: ComprehensionStore = { v: 1, songs: {}, attempts: [], later: [] }

let store: ComprehensionStore | null = null
let readOnly = false
const listeners = new Set<() => void>()

function load(): ComprehensionStore {
  if (store) return store
  if (typeof window === "undefined") return EMPTY
  let raw: string | null = null
  try {
    raw = localStorage.getItem(KEY)
    const data = raw ? JSON.parse(raw) : null
    if (data && data.v > 1) {
      // Written by a newer version of the app: show nothing, but never overwrite it.
      readOnly = true
      return (store = EMPTY)
    }
    if (data && (data.v !== 1 || typeof data.songs !== "object" || !Array.isArray(data.attempts))) throw new Error("Unreadable")
    store = data ? { ...EMPTY, ...data } : EMPTY
  } catch {
    // Damaged: keep a copy, start clean.
    try { if (raw) localStorage.setItem(`${KEY}.bak`, raw) } catch {}
    store = EMPTY
  }
  return store!
}

function save(next: ComprehensionStore) {
  store = next
  if (!readOnly) {
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch {}
  }
  listeners.forEach((l) => l())
}

export function useComprehension(): ComprehensionStore {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l) } },
    load,
    () => EMPTY,
  )
}

const emptySong = (): SongComprehension => ({
  attempts: 0, lastAccuracy: 0, bestAccuracy: 0, lastAttemptedAt: null, mastery: "not_started", words: {},
})
const day = (iso: string) => new Date(iso).toLocaleDateString("en-CA")

/** A missed word comes back after 1 day, then 3, then 7. */
const STEPS = [1, 3, 7]
function schedule(old: WordStat | undefined, correct: boolean): Pick<WordStat, "due" | "step"> {
  const today = dayKey()
  if (!correct) return { step: 0, due: addDays(today, STEPS[0]) }
  // Missed before this schedule existed: treat it as due now.
  const due = old && (old.due ?? (isWeak(old) ? today : undefined))
  if (!old || !due || due > today) return { due: old?.due, step: old?.step }
  const step = (old.step ?? 0) + 1
  return step < STEPS.length ? { step, due: addDays(today, STEPS[step]) } : {}
}

/** Saved after every answer, so leaving halfway keeps what was learned. */
export function recordAnswer(song: number, word: { es: string; en: string }, correct: boolean) {
  const s = load()
  const sc = s.songs[song] ?? emptySong()
  const old = sc.words[word.es]
  const stat: WordStat = {
    es: word.es,
    en: word.en,
    seen: (old?.seen ?? 0) + 1,
    correct: (old?.correct ?? 0) + (correct ? 1 : 0),
    streak: correct ? (old?.streak ?? 0) + 1 : 0,
    lastSeenAt: new Date().toISOString(),
    ...schedule(old, correct),
  }
  save({
    ...s,
    songs: {
      ...s.songs,
      [song]: { ...sc, mastery: sc.mastery === "not_started" ? "learning" : sc.mastery, words: { ...sc.words, [word.es]: stat } },
    },
  })
}

/** Mastered = the last two tests both 80% or better, on different days.
 *  It drops back to Learning only if a later test is under 60%. */
function masteryAfter(prev: Mastery, history: RecallAttempt[]): Mastery {
  const [last, before] = history.slice(-2).reverse()
  const pct = (a: RecallAttempt) => a.correct / a.asked
  if (prev === "mastered") return pct(last) < 0.6 ? "learning" : "mastered"
  return before && pct(last) >= 0.8 && pct(before) >= 0.8 && day(last.endedAt) !== day(before.endedAt) ? "mastered" : "learning"
}

/** Ends a test. Returns true when it is the first finished test of this song today (it earns coins). */
export function recordAttempt(a: Omit<RecallAttempt, "id" | "endedAt">): boolean {
  const s = load()
  const endedAt = new Date().toISOString()
  const attempt: RecallAttempt = { ...a, id: newId(), endedAt }
  const done = s.attempts.filter((x) => x.song === a.song && x.outcome === "completed")
  const firstToday = !done.some((x) => day(x.endedAt) === day(endedAt))
  const songs = { ...s.songs }
  if (a.outcome === "completed" && a.asked > 0) {
    const sc = songs[a.song] ?? emptySong()
    const accuracy = a.correct / a.asked
    songs[a.song] = {
      ...sc,
      attempts: sc.attempts + 1,
      lastAccuracy: accuracy,
      bestAccuracy: Math.max(sc.bestAccuracy, accuracy),
      lastAttemptedAt: endedAt,
      mastery: masteryAfter(sc.mastery, [...done, attempt]),
    }
  }
  save({
    ...s,
    songs,
    attempts: [...s.attempts, attempt].slice(-MAX_ATTEMPTS),
    later: a.outcome === "completed" ? s.later.filter((n) => n !== a.song) : addTo(s.later, a.song),
  })
  return a.outcome === "completed" && firstToday
}

export function saveForLater(song: number) {
  const s = load()
  save({ ...s, later: addTo(s.later, song) })
}
export function removeFromLater(song: number) {
  const s = load()
  save({ ...s, later: s.later.filter((n) => n !== song) })
}
const addTo = (list: number[], n: number) => (list.includes(n) ? list : [...list, n])

const newId = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

export const isWeak = (w: WordStat) => w.correct < w.seen && w.streak < 2

export function weakWords(s: ComprehensionStore): { song: number; word: WordStat }[] {
  return Object.entries(s.songs)
    .flatMap(([n, sc]) => Object.values(sc.words).filter(isWeak).map((word) => ({ song: Number(n), word })))
    .sort((a, b) => a.word.correct / a.word.seen - b.word.correct / b.word.seen)
}

/** Five words for today: missed words that are due, then words from songs already played. */
export function dailyReview(s: ComprehensionStore, played: number[], size = 5): { song: number; word: RecallWord }[] {
  const today = dayKey()
  const out: { song: number; word: RecallWord }[] = []
  const add = (song: number, word: RecallWord) => {
    if (out.length < size && !out.some((o) => o.word.es.toLowerCase() === word.es.toLowerCase())) out.push({ song, word })
  }
  Object.entries(s.songs)
    .flatMap(([n, sc]) => Object.values(sc.words).map((w) => ({ song: Number(n), w, due: w.due ?? (isWeak(w) ? today : "") })))
    .filter((x) => x.due && x.due <= today)
    .sort((a, b) => a.due.localeCompare(b.due))
    .forEach((x) => add(x.song, { es: x.w.es, en: x.w.en }))
  const seen = (song: number, w: RecallWord) => s.songs[song]?.words[w.es]?.seen ?? 0
  played.filter(hasRecall)
    .flatMap((song) => SONG_WORDS[song].map((word) => ({ song, word, order: seen(song, word) + Math.random() })))
    .sort((a, b) => a.order - b.order)
    .forEach((x) => add(x.song, x.word))
  return out
}

/** The shape a future account sync would send. Nothing is sent today. */
export function exportAttempts() {
  return { schema: "hablabeat.comprehension/1" as const, exportedAt: new Date().toISOString(), attempts: load().attempts }
}
