// Countries the bunny has been to. Going somewhere new unlocks its clothes in the closet.
import { useSyncExternalStore } from "react"

const KEY = "hablabeat-visited", NEW = "hablabeat-closet-new"
const NONE: string[] = []
let been: string[] | null = null, fresh: string[] | null = null
const listeners = new Set<() => void>()
const read = (k: string): string[] => { try { const v = JSON.parse(localStorage.getItem(k) ?? "[]"); return Array.isArray(v) ? v : [] } catch { return [] } }
const save = (k: string, v: string[]) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
const watch = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
const loadBeen = () => (been ??= read(KEY)), loadNew = () => (fresh ??= read(NEW))

/** Ids of the countries visited, such as "costa-rica". */
export const useVisited = () => useSyncExternalStore(watch, loadBeen, () => NONE)
/** Countries whose clothes were unlocked and not looked at yet. */
export const useNewClothes = () => useSyncExternalStore(watch, loadNew, () => NONE)
export const countryId = (name: string) => name.toLowerCase().replace(/ /g, "-")

/** True the first time. */
export function visit(id: string, hasClothes: boolean): boolean {
  if (loadBeen().includes(id)) return false
  save(KEY, (been = [...loadBeen(), id]))
  if (hasClothes) save(NEW, (fresh = [...loadNew(), id]))
  listeners.forEach((l) => l())
  return true
}
export function sawClothes(id: string) {
  if (!loadNew().includes(id)) return
  save(NEW, (fresh = loadNew().filter((x) => x !== id)))
  listeners.forEach((l) => l())
}
