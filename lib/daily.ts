// The daily habit: a streak that grows when a song is finished, and today's review.
// Days are the player's own calendar days. Saved on this phone only.
import { useEffect, useSyncExternalStore } from "react"

/** YYYY-MM-DD where the player is, so evening practice counts for today. */
export const dayKey = (d: Date = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
const dayNumber = (key: string) => {
  const [y, m, d] = key.split("-").map(Number)
  return Date.UTC(y, m - 1, d) / 86_400_000
}
export const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from)
export const addDays = (key: string, n: number) => new Date((dayNumber(key) + n) * 86_400_000).toISOString().slice(0, 10)

interface Daily {
  v: 1
  streak: number
  /** Last day a song was finished. */
  lastDay: string | null
  /** Song finished first on that day. */
  song: number | null
  reviewDay: string | null
  /** Days off that didn't break the streak. */
  saved: string[]
  /** Recent days with a finished song. */
  days: string[]
}

const KEY = "hablabeat-daily"
const EMPTY: Daily = { v: 1, streak: 0, lastDay: null, song: null, reviewDay: null, saved: [], days: [] }
let store: Daily | null = null
const listeners = new Set<() => void>()

/** The old streak counted opening the app. Keep the number; today's song adds to it. */
function fromOldStreak(): Daily {
  const read = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? "null") } catch { return null } }
  const streak = Number(read("hablabeat-daily-streak")) || 0
  const last = read("hablabeat-last-play-date")
  if (!streak || typeof last !== "string" || !/^\d{4}-\d\d-\d\d$/.test(last)) return EMPTY
  const today = dayKey()
  if (last < today) return { ...EMPTY, streak, lastDay: last }
  return streak > 1 ? { ...EMPTY, streak: streak - 1, lastDay: addDays(today, -1) } : EMPTY
}

function load(): Daily {
  if (store) return store
  if (typeof window === "undefined") return EMPTY
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? "null")
    store = data ? { ...EMPTY, ...data } : fromOldStreak()
  } catch { store = EMPTY }
  return store!
}
function save(next: Daily) {
  store = next
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch {}
  listeners.forEach((l) => l())
}

/** One missed day a week is forgiven. */
const canSave = (d: Daily, missed: string) => {
  const last = d.saved.at(-1)
  return !last || daysBetween(last, missed) >= 7
}

export function streakOn(d: Daily, today: string): number {
  if (!d.lastDay) return 0
  const gap = daysBetween(d.lastDay, today)
  return gap <= 1 || (gap === 2 && canSave(d, addDays(today, -1))) ? d.streak : 0
}

/** Call when a song is finished. Tells whether it was the first one today. */
export function finishSong(song: number): { first: boolean; streak: number; saved: boolean } {
  const d = load()
  const today = dayKey()
  const gap = d.lastDay ? daysBetween(d.lastDay, today) : null
  if (gap !== null && gap <= 0) return { first: false, streak: d.streak, saved: false }
  const alive = streakOn(d, today)
  const saved = gap === 2 && alive > 0
  const streak = alive + 1
  save({
    ...d, streak, song, lastDay: today,
    saved: saved ? [...d.saved, addDays(today, -1)].slice(-10) : d.saved,
    days: [...d.days, today].slice(-30),
  })
  return { first: true, streak, saved }
}

export const finishReview = () => save({ ...load(), reviewDay: dayKey() })

export function useDaily() {
  const d = useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, load, () => EMPTY)
  // The app can stay open past midnight: look again when it comes back on screen.
  useEffect(() => {
    let seen = dayKey()
    const check = () => { if (dayKey() !== seen) { seen = dayKey(); store = { ...load() }; listeners.forEach((l) => l()) } }
    document.addEventListener("visibilitychange", check)
    const t = setInterval(check, 60_000)
    return () => { document.removeEventListener("visibilitychange", check); clearInterval(t) }
  }, [])
  const today = dayKey()
  return {
    today,
    streak: streakOn(d, today),
    songDone: d.lastDay !== null && d.lastDay >= today,
    song: d.song,
    reviewDone: d.reviewDay === today,
    days: d.days,
    saved: d.saved,
  }
}
