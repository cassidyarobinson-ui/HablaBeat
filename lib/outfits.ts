// What the bunny is wearing. Each country's clothes are free once the bunny has been there;
// everyday things are bought with coins earned in songs.
import { useSyncExternalStore } from "react"

/** One thing per place. Listed from the back to the front, the order they are drawn in. */
export const SLOTS = ["feet", "body", "waist", "belt", "hand", "neck", "spur", "face", "head", "pin"] as const
/** These go behind the arm that hangs in front of him. */
export const BEHIND_ARM: readonly string[] = ["body", "waist", "belt", "hand"]
export const BARE_ARM: Box = [551, 470, 86, 168]
export type Slot = (typeof SLOTS)[number]
export type Worn = Partial<Record<Slot, string>>

type Box = [number, number, number, number]
export type Item = {
  id: string; slot: Slot
  /** In coins. 0 for a country's clothes. */
  cost: number
  /** Spanish for the country clothes, with the English underneath. */
  name: string; english?: string
  /** An emoji for drawn items. The others have pictures in public/images/closet. */
  icon?: string
  /** Where the picture goes on the bunny's 824 x 824 square: left, top, width, height. */
  at?: Box
  /** For a main outfit: the arm that hangs in front of it, in its sleeve. */
  arm?: Box
}
export type Rack = { id: string; name: string; flag: string; note?: string; items: Item[] }

const piece = (country: string, file: string, slot: Slot, name: string, english: string, at: Item["at"], arm?: Item["arm"]): Item =>
  ({ id: `${country}-${file}`, slot, cost: 0, name, english, at, arm })

/** A new country: add its pictures to public/images/closet, then its rack here, in the order of the song path. */
export const RACKS: Rack[] = [
  { id: "everyday", name: "Everyday", flag: "🎒", items: [
    { id: "hat", slot: "head", name: "Sun hat", icon: "👒", cost: 50 },
    { id: "sunglasses", slot: "face", name: "Sunglasses", icon: "🕶️", cost: 80 },
    { id: "guitar", slot: "hand", name: "Guitar", icon: "🎸", cost: 150 },
    { id: "scarf", slot: "neck", name: "Scarf", icon: "🧣", cost: 200 },
    { id: "crown", slot: "head", name: "Crown", icon: "👑", cost: 500 },
    { id: "headphones", slot: "head", name: "Headphones", icon: "🎧", cost: 600 },
  ] },
  { id: "colombia", name: "Colombia", flag: "🇨🇴", note: "The easy style of the Caribbean coast, with weaving by Zenú and Wayuu artists.", items: [
    piece("colombia", "body", "body", "Guayabera y pollera", "Shirt and ruffled skirt", [156, 431, 444, 281], [549, 470, 88, 168]),
    piece("colombia", "head", "head", "Sombrero vueltiao", "Woven hat", [150, 49, 540, 299]),
    piece("colombia", "feet", "feet", "Alpargatas", "Woven shoes", [242, 679, 306, 85]),
    piece("colombia", "bag", "hand", "Mochila wayuu", "Woven bag", [564, 605, 96, 180]),
    piece("colombia", "collar", "neck", "Collar", "Beaded necklace", [240, 431, 316, 175]),
  ] },
  { id: "bolivia", name: "Bolivia", flag: "🇧🇴", note: "Bright wool and bold shapes from Quechua and Aymara weavers in the mountains.", items: [
    piece("bolivia", "body", "body", "Pollera y aguayo", "Skirt and shawl", [194, 431, 440, 281], [548, 470, 90, 168]),
    piece("bolivia", "head", "head", "Bombín", "Bowler hat", [229, 49, 408, 284]),
    piece("bolivia", "feet", "feet", "Abarcas", "Sandals", [242, 683, 306, 83]),
    piece("bolivia", "bag", "hand", "Chuspa", "Woven pouch", [560, 606, 104, 178]),
    piece("bolivia", "pin", "pin", "T'ika", "Pom-pom pin", [557, 233, 86, 130]),
  ] },
  { id: "chile", name: "Chile", flag: "🇨🇱", note: "What huasos, the riders of the central valley, wear for sun and cold.", items: [
    piece("chile", "body", "body", "Poncho de huaso", "Poncho and shirt", [150, 414, 479, 304], [548, 470, 90, 168]),
    piece("chile", "head", "head", "Chupalla", "Straw hat", [148, 49, 544, 297]),
    piece("chile", "feet", "feet", "Botas", "Riding boots", [244, 679, 300, 89]),
    piece("chile", "wrap", "neck", "Manta", "Striped wrap", [200, 431, 414, 218]),
    piece("chile", "spur", "spur", "Espuela", "Silver spur", [512, 700, 94, 66]),
  ] },
  { id: "argentina", name: "Argentina", flag: "🇦🇷", note: "Roomy pants and strong boots, made for gauchos riding across the Pampas.", items: [
    piece("argentina", "body", "body", "Bombachas y chaleco", "Baggy pants and vest", [161, 425, 437, 285], [549, 470, 88, 168]),
    piece("argentina", "head", "head", "Boina", "Beret", [221, 49, 416, 272]),
    piece("argentina", "feet", "feet", "Botas de potro", "Riding boots", [244, 679, 300, 89]),
    piece("argentina", "sash", "waist", "Faja", "Woven sash", [200, 583, 390, 137]),
    piece("argentina", "belt", "belt", "Rastra", "Silver belt", [198, 581, 399, 61]),
  ] },
]
export const ITEMS: Record<string, Item> = Object.fromEntries(RACKS.flatMap((r) => r.items).map((i) => [i.id, i]))
/** How an item is named in the list of things the player owns. */
export const ownedKey = (id: string) => `outfit-${id}`

export const wholeRack = (r: Rack): Worn => Object.fromEntries(r.items.map((i) => [i.slot, i.id]))

const KEY = "hablabeat-bunny-outfit", AUTO = "hablabeat-outfit-auto"
const NONE: Worn = {}
/** The look the player picked. */
let mine: Worn | undefined
/** Changing into local clothes in each country, until the player picks something else. */
let auto: boolean | undefined
/** The country the bunny is in, if it has clothes. */
let here: Rack | undefined
let shown: Worn | undefined
const listeners = new Set<() => void>()
const changed = () => { shown = undefined; listeners.forEach((l) => l()) }
const watch = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

/** Only things that still exist, each in its own place. */
const tidy = (w: Worn): Worn => Object.fromEntries(SLOTS.flatMap((s) => { const i = w[s]; return i && ITEMS[i]?.slot === s ? [[s, i]] : [] }))
function load() {
  if (mine && auto !== undefined) return
  let v = "", a: string | null = null
  try { v = localStorage.getItem(KEY) ?? ""; a = localStorage.getItem(AUTO) } catch {}
  // Before the country clothes the bunny wore one thing, saved by its name
  try { mine = ITEMS[v] ? { [ITEMS[v].slot]: v } : tidy(JSON.parse(v || "{}")) } catch { mine = NONE }
  auto = a ? a === "on" : !Object.keys(mine!).length
}
const look = (): Worn => { load(); return (shown ??= auto && here ? wholeRack(here) : mine!) }
const isAuto = () => { load(); return auto! }

/** The player's own choice. It stays on in every country. */
export function wear(next: Worn) {
  load()
  mine = tidy(next); auto = false
  try { localStorage.setItem(KEY, JSON.stringify(mine)); localStorage.setItem(AUTO, "off") } catch {}
  changed()
}
export function dressForCountries(on: boolean) {
  load()
  // Turning it off keeps on whatever the bunny has on now
  if (!on) return wear(look())
  auto = true
  try { localStorage.setItem(AUTO, "on") } catch {}
  changed()
}
/** The bunny has arrived in a country. */
export function arrive(rackId: string) {
  const next = RACKS.find((r) => r.id === rackId)
  if (next === here) return
  here = next
  changed()
}
export const useOutfit = () => useSyncExternalStore(watch, look, () => NONE)
export const useAutoDress = () => useSyncExternalStore(watch, isAuto, () => true)
