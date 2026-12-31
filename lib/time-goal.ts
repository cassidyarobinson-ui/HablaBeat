// How long the player wants to practice each day or week, and how much of it is done. Saved on this phone only.
import { useSyncExternalStore } from "react"
import { addDays, dayKey } from "./daily"

export type Period = "day" | "week"
export type Goal = { per: Period; day: number; week: number }

const KEY = "hablabeat-time-goal"
/** About one song a day, or a little more. */
const DEFAULT: Goal = { per: "week", day: 10, week: 30 }
export const MIN_GOAL = 5
export const MAX_GOAL: Record<Period, number> = { day: 180, week: 900 }

let current: Goal | null = null
let open = false
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((l) => l())
const watch = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

const fit = (m: unknown, per: Period) => (Number(m) >= MIN_GOAL ? Math.min(MAX_GOAL[per], Math.round(Number(m))) : DEFAULT[per])
function goal(): Goal {
  if (!current) {
    let saved: Partial<Goal> = {}
    try { saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {} } catch {}
    current = { per: saved.per === "day" ? "day" : "week", day: fit(saved.day, "day"), week: fit(saved.week, "week") }
  }
  return current
}
export function setGoal(next: Goal) {
  current = { per: next.per, day: fit(next.day, "day"), week: fit(next.week, "week") }
  try { localStorage.setItem(KEY, JSON.stringify(current)) } catch {}
  tell()
}
/** The daily or weekly goal, whichever the player chose. Each keeps its own minutes. */
export const useGoal = () => useSyncExternalStore(watch, goal, () => DEFAULT)

/** The goal screen can be opened from any page. */
export const showGoal = (on: boolean) => { open = on; tell() }
export const useGoalOpen = () => useSyncExternalStore(watch, () => open, () => false)

/** Minutes in the app today, and since Monday. */
export function timeSpent(seconds: Record<string, number>, today = dayKey()): Record<Period, number> {
  const [y, m, d] = today.split("-").map(Number)
  const since = (new Date(y, m - 1, d).getDay() + 6) % 7
  let sum = 0
  for (let i = 0; i <= since; i++) sum += seconds[addDays(today, -i)] ?? 0
  return { day: Math.floor((seconds[today] ?? 0) / 60), week: Math.floor(sum / 60) }
}
