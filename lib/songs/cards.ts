// Which flashcards the player knows. Kept apart from test results (Comprehension):
// this is the player's own word for it, and "Still learning" takes a card back off.
import { useSyncExternalStore } from "react"

const KEY = "hablabeat-cards-known"
const EMPTY: ReadonlySet<string> = new Set()
let known: ReadonlySet<string> | null = null
const listeners = new Set<() => void>()
const id = (es: string) => es.trim().toLowerCase()

function load(): ReadonlySet<string> {
  if (known) return known
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    known = new Set(Array.isArray(list) ? list : [])
  } catch { known = new Set() }
  return known
}

export function setCardKnown(es: string, knows: boolean) {
  const next = new Set(load())
  if (knows) next.add(id(es))
  else next.delete(id(es))
  known = next
  try { localStorage.setItem(KEY, JSON.stringify([...next])) } catch {}
  listeners.forEach((l) => l())
}

export const isKnown = (set: ReadonlySet<string>, es: string) => set.has(id(es))

export function useKnownCards(): ReadonlySet<string> {
  return useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, load, () => EMPTY)
}
