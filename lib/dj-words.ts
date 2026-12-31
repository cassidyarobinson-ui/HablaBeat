// Words the player searched for and added to their DJ pads. Kept on this device.
import { useSyncExternalStore } from "react"

const KEY = "hablabeat-dj-words"
const NONE: string[] = []
let mine: string[] | null = null
const listeners = new Set<() => void>()
function load(): string[] {
  if (mine) return mine
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); mine = Array.isArray(v) ? v.filter((x) => typeof x === "string") : [] } catch { mine = [] }
  return mine!
}
function save(next: string[]) {
  mine = next
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch {}
  listeners.forEach((l) => l())
}
/** Spanish words, the newest last. */
export const useDjWords = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, load, () => NONE)
export const toggleDjWord = (es: string) => save(load().includes(es) ? load().filter((w) => w !== es) : [...load(), es])
export const clearDjWords = () => save([])
