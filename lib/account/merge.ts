// Combines the progress on this device with the progress in the account.
// `base` is what both had the last time they matched, so nothing is counted twice.

export type Snapshot = Record<string, string>
type Json = null | boolean | number | string | Json[] | { [k: string]: Json }

/** Everything that belongs to the player. Names and photos stay on the device. */
export const PROGRESS_KEYS = [
  "best-flow", "total-vocab-bank", "best-grades", "song-play-counts", "pop-high-scores", "fly-high-scores", "favorites",
  "challenges-sent", "challenges-won", "challenge-coins", "store-owned", "active-theme", "active-pointer", "lunas-purse",
  "daily-time", "tutorial-done", "daily", "comprehension", "cards-known", "time-goal", "bunny-outfit", "outfit-auto", "visited", "closet-new",
].map((k) => `hablabeat-${k}`)

/** These grow by adding: coins, times played, seconds in the app. */
const ADDS = new Set(["total-vocab-bank", "song-play-counts", "challenges-sent", "challenges-won", "challenge-coins", "daily-time"].map((k) => `hablabeat-${k}`))
const GRADES = ["F", "D-", "D", "D+", "C-", "C", "C+", "B-", "B", "B+", "A-", "A", "A+"]

const isMap = (v: Json | undefined): v is { [k: string]: Json } => !!v && typeof v === "object" && !Array.isArray(v)
const text = (v: Json | undefined): string => {
  if (Array.isArray(v)) return `[${v.map(text).join()}]`
  if (isMap(v)) return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${text(v[k])}`).join()}}`
  return JSON.stringify(v) ?? "undefined"
}
const read = (raw: string | undefined): Json | undefined => {
  if (raw === undefined) return undefined
  try { return JSON.parse(raw) as Json } catch { return raw }
}
export const same = (a: Snapshot, b: Snapshot) =>
  PROGRESS_KEYS.every((k) => a[k] === b[k] || text(read(a[k])) === text(read(b[k])))

function combine(base: Json | undefined, here: Json | undefined, there: Json | undefined, adds: boolean): Json | undefined {
  if (text(here) === text(there)) return there
  if (here === undefined) return base === undefined ? there : undefined
  if (there === undefined) return base === undefined ? here : undefined
  if (text(here) === text(base)) return there
  if (text(there) === text(base)) return here
  if (typeof here === "number" && typeof there === "number") return adds ? Math.max(0, there + here - (typeof base === "number" ? base : 0)) : Math.max(here, there)
  if (Array.isArray(here) && Array.isArray(there)) {
    const was = new Set((Array.isArray(base) ? base : []).map(text)), h = new Set(here.map(text)), t = new Set(there.map(text))
    const seen = new Set<string>()
    // Added on either side stays; removed on either side goes
    return [...there, ...here].filter((v) => { const x = text(v); if (seen.has(x) || (was.has(x) && !(h.has(x) && t.has(x)))) return false; seen.add(x); return true })
  }
  if (isMap(here) && isMap(there)) {
    const out: { [k: string]: Json } = {}
    for (const k of new Set([...Object.keys(there), ...Object.keys(here)])) {
      const v = combine(isMap(base) ? base[k] : undefined, here[k], there[k], adds)
      if (v !== undefined) out[k] = v
    }
    return out
  }
  if (typeof here === "string" && typeof there === "string" && GRADES.includes(here) && GRADES.includes(there)) return GRADES.indexOf(here) > GRADES.indexOf(there) ? here : there
  return here
}

/** The streak and its dates only make sense together, so the most recent one wins whole. */
function combineDaily(here: Json | undefined, there: Json | undefined) {
  if (!isMap(here) || !isMap(there)) return here ?? there
  const day = (d: { [k: string]: Json }) => String(d.lastDay ?? "")
  const later = day(here) !== day(there) ? day(here) > day(there) : Number(here.streak) >= Number(there.streak)
  return later ? here : there
}

export function merge(base: Snapshot, here: Snapshot, there: Snapshot): Snapshot {
  const out: Snapshot = {}
  for (const k of PROGRESS_KEYS) {
    const h = read(here[k]), t = read(there[k])
    if (here[k] !== undefined && text(h) === text(t)) { out[k] = here[k]; continue }
    const v = k === "hablabeat-daily" ? combineDaily(h, t) : combine(read(base[k]), h, t, ADDS.has(k))
    if (v === undefined) continue
    out[k] = here[k] !== undefined && text(v) === text(h) ? here[k] : there[k] !== undefined && text(v) === text(t) ? there[k] : JSON.stringify(v)
  }
  return out
}
