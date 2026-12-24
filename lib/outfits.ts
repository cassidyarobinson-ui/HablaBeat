// What the bunny is wearing. Bought with coins earned in songs.
import { useSyncExternalStore } from "react"

export type OutfitId = "hat" | "sunglasses" | "guitar" | "scarf" | "crown" | "headphones"
export const OUTFITS: { id: OutfitId; name: string; icon: string; cost: number }[] = [
  { id: "hat", name: "Sun hat", icon: "👒", cost: 50 },
  { id: "sunglasses", name: "Sunglasses", icon: "🕶️", cost: 80 },
  { id: "guitar", name: "Guitar", icon: "🎸", cost: 150 },
  { id: "scarf", name: "Scarf", icon: "🧣", cost: 200 },
  { id: "crown", name: "Crown", icon: "👑", cost: 500 },
  { id: "headphones", name: "Headphones", icon: "🎧", cost: 600 },
]
/** How an outfit is named in the list of things the player owns. */
export const ownedKey = (id: OutfitId) => `outfit-${id}`

const KEY = "hablabeat-bunny-outfit"
let worn: OutfitId | null | undefined
const listeners = new Set<() => void>()
const load = () => {
  if (worn === undefined) {
    try { const v = localStorage.getItem(KEY); worn = OUTFITS.find((o) => o.id === v)?.id ?? null } catch { worn = null }
  }
  return worn
}
export function wear(id: OutfitId | null) {
  worn = id
  try { if (id) localStorage.setItem(KEY, id); else localStorage.removeItem(KEY) } catch {}
  listeners.forEach((l) => l())
}
export const useOutfit = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, load, () => null)
