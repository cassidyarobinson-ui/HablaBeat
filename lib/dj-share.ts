// A DJ song packed into a link. Everything is in the link itself, after the #, so nothing is stored or sent to a server.
import { beatOf } from "@/lib/beats"
import { LOOP, type Chop, type Fx, type Hit, type Layer, type Pace } from "@/lib/dj"
import { SITE } from "@/lib/songs/downloads"
import { allWords, TOPICS } from "@/lib/songs/topics"

export type SharedBeat = { topic?: string; beat: string; tempo: number; pace: Pace; layers: Record<Layer, boolean>; hits: Hit[] }
const FX: Fx[] = ["sax", "scratch", "clap", "drop"], PACES: Pace[] = ["slow", "normal", "fast"], LAYERS: Layer[] = ["drums", "bass", "melody"]
/** Places in the loop are counted in twelfths of a beat, which fits every rhythm. */
const FINE = 12
const MARK = "dj="

export function linkFor(s: SharedBeat): string {
  const words = [...new Set(s.hits.flatMap((h) => h.word ?? []))]
  const data = [1, TOPICS.findIndex((t) => t.name === s.topic), s.beat, Math.round(s.tempo * 100), PACES.indexOf(s.pace), LAYERS.map((l) => (s.layers[l] ? 1 : 0)).join(""), words,
    s.hits.map((h) => [Math.round(h.at * FINE), h.word ? words.indexOf(h.word) : -1 - FX.indexOf(h.fx!), h.chop ?? 0])]
  const code = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(data)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
  // Test versions of the website link to themselves
  const test = typeof location !== "undefined" && /^(localhost|.*\.vercel\.app)$/.test(location.hostname)
  return `${test ? location.origin : SITE}/play#${MARK}${code}`
}

/** Reads a link, or just its last part. Anything that isn't a real DJ song gives null. */
export function readLink(text: string): SharedBeat | null {
  try {
    const code = /(?:^|[#?&\s])dj=([\w-]+)/.exec(text)?.[1]
    if (!code || code.length > 6000) return null
    const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))))
    if (!Array.isArray(d) || d[0] !== 1 || !Array.isArray(d[6]) || !Array.isArray(d[7]) || beatOf(d[2]).id !== d[2]) return null
    const real = new Set(allWords().map((w) => w.es)), words = d[6] as unknown[]
    const hits = (d[7] as unknown[]).slice(0, 64).flatMap((h): Hit[] => {
      if (!Array.isArray(h) || !h.every(Number.isInteger)) return []
      const [place, what, chop] = h as number[], at = place / FINE
      if (at < 0 || at >= LOOP) return []
      if (what < 0) return FX[-1 - what] ? [{ at, born: -1, fx: FX[-1 - what] }] : []
      const word = words[what]
      return typeof word === "string" && real.has(word) ? [{ at, born: -1, word, chop: (chop >= 0 && chop < 4 ? chop : 0) as Chop }] : []
    })
    if (!hits.length) return null
    const on = String(d[5])
    return { topic: TOPICS[d[1]]?.name, beat: d[2], tempo: Math.min(1.3, Math.max(0.7, Number(d[3]) / 100 || 1)), pace: PACES[d[4]] ?? "normal", layers: { drums: on[0] !== "0", bass: on[1] !== "0", melody: on[2] !== "0" }, hits }
  } catch { return null }
}
