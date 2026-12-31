// The DJ: beats made from scratch in code, with Spanish words and sounds dropped in on time.
import { useSyncExternalStore } from "react"
import { canSpeak, speak } from "@/lib/speak"
import { WORD_AUDIO } from "@/lib/songs/word-audio"

export type BeatId = "reggaeton" | "cumbia" | "house" | "hiphop"
export type Layer = "drums" | "bass" | "melody"
export type Fx = "horn" | "scratch" | "clap" | "drop"
/** How a word is said. Tapping the same word again moves to the next one. */
export type Chop = 0 | 1 | 2 | 3
/** Where a tap landed: the sixteenth in the loop, and the moment itself, so the loop doesn't say it twice at once. */
export type Landed = { at: number; born: number }
/** Something the player put in the loop. `at` counts sixteenth notes from the start of the loop. */
export type Hit = Landed & { word?: string; chop?: Chop; fx?: Fx }

/** Four bars of sixteenths. */
export const LOOP = 64

type Beat = {
  name: string; flag: string; bpm: number; swing: number
  kick: string; snare: string; clap: string; hat: string; shaker: string
  /** One chord a bar, as notes above the bass note. */
  chords: { root: number; notes: number[] }[]
  bass: string; stab: string; tune: number[]; voice: "pluck" | "organ" | "piano" | "keys"
}
// Patterns are sixteen steps: x is a hit, o a soft one
export const BEATS: Record<BeatId, Beat> = {
  reggaeton: { name: "Reggaetón", flag: "🇵🇷", bpm: 94, swing: 0,
    kick: "x...x...x...x...", snare: "...x..x....x..x.", clap: "................", hat: "o.o.o.o.o.o.o.o.", shaker: "................",
    chords: [{ root: 33, notes: [57, 60, 64] }, { root: 29, notes: [57, 60, 65] }, { root: 36, notes: [55, 60, 64] }, { root: 31, notes: [55, 59, 62] }],
    bass: "x..x..x.x..x..x.", stab: "..............x.", tune: [76, 0, 0, 74, 0, 0, 72, 0, 0, 0, 69, 0, 72, 0, 0, 0], voice: "pluck" },
  cumbia: { name: "Cumbia", flag: "🇨🇴", bpm: 96, swing: 0,
    kick: "x.......x.......", snare: "................", clap: "....x.......x...", hat: "................", shaker: "x.oox.oox.oox.oo",
    chords: [{ root: 33, notes: [57, 60, 64] }, { root: 33, notes: [57, 60, 64] }, { root: 28, notes: [56, 59, 64] }, { root: 33, notes: [57, 60, 64] }],
    bass: "x.....x.x...x...", stab: "..x...x...x...x.", tune: [69, 0, 72, 0, 76, 0, 0, 0, 74, 0, 72, 0, 71, 0, 0, 0], voice: "organ" },
  house: { name: "House", flag: "🪩", bpm: 120, swing: 0,
    kick: "x...x...x...x...", snare: "................", clap: "....x.......x...", hat: "..x...x...x...x.", shaker: "o.o.o.o.o.o.o.o.",
    chords: [{ root: 29, notes: [60, 65, 69] }, { root: 31, notes: [59, 62, 67] }, { root: 33, notes: [60, 64, 69] }, { root: 33, notes: [60, 64, 67] }],
    bass: "..x...x...x...x.", stab: "x..x..x...x..x..", tune: [0, 0, 0, 0, 81, 0, 79, 0, 0, 0, 76, 0, 0, 0, 79, 0], voice: "piano" },
  hiphop: { name: "Hip-hop", flag: "🧢", bpm: 86, swing: 0.22,
    kick: "x......x..x.....", snare: "....x.......x...", clap: "................", hat: "x.x.x.x.x.x.x.x.", shaker: "................",
    chords: [{ root: 38, notes: [57, 60, 65] }, { root: 31, notes: [57, 59, 65] }, { root: 36, notes: [55, 59, 64] }, { root: 33, notes: [55, 60, 64] }],
    bass: "x......x..x...x.", stab: "x.........x.....", tune: [0, 0, 76, 0, 0, 0, 74, 0, 72, 0, 0, 0, 0, 0, 0, 0], voice: "keys" },
}
export const BEAT_IDS = Object.keys(BEATS) as BeatId[]

type State = { on: boolean; beat: BeatId; layers: Record<Layer, boolean>; hits: Hit[] }
let state: State = { on: false, beat: "reggaeton", layers: { drums: true, bass: true, melody: true }, hits: [] }
const listeners = new Set<() => void>()
const set = (part: Partial<State>) => { state = { ...state, ...part }; listeners.forEach((l) => l()) }
const FIRST = state
export const useDj = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => state, () => FIRST)

let ctx: AudioContext | null = null
let out!: GainNode, words!: GainNode, echo!: GainNode, noise!: AudioBuffer
const buses = {} as Record<Layer, GainNode>
let timer: ReturnType<typeof setInterval> | undefined
/** The next sixteenth to schedule, and when it sounds. */
let step = 0, nextTime = 0, ticks = 0
const live = new Set<AudioScheduledSourceNode>()

const sixteenth = () => 60 / BEATS[state.beat].bpm / 4
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

function build() {
  if (ctx) return ctx
  const c = (ctx = new AudioContext({ latencyHint: "interactive" }))
  // On iPhones, plays even when the ringer is off, as songs do
  try { (navigator as unknown as { audioSession?: { type: string } }).audioSession!.type = "playback" } catch {}
  const squash = c.createDynamicsCompressor()
  squash.threshold.value = -14; squash.ratio.value = 5; squash.attack.value = 0.004; squash.release.value = 0.16
  out = c.createGain(); out.connect(squash).connect(c.destination)
  for (const l of ["drums", "bass", "melody"] as Layer[]) { buses[l] = c.createGain(); buses[l].gain.value = state.layers[l] ? 1 : 0; buses[l].connect(out) }
  words = c.createGain(); words.gain.value = 1.5; words.connect(out)
  echo = c.createGain()
  const delay = c.createDelay(1), back = c.createGain()
  delay.delayTime.value = 0.3; back.gain.value = 0.42
  echo.connect(delay); delay.connect(back).connect(delay); delay.connect(out)
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
  const d = noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return c
}

/* ── Instruments ───────────────────────────────────────────── */
function ring(node: AudioScheduledSourceNode, at: number, length: number) {
  node.start(at); node.stop(at + length); live.add(node); node.onended = () => live.delete(node)
}
function env(at: number, peak: number, length: number, to: AudioNode, attack = 0.002) {
  const g = ctx!.createGain()
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + length)
  g.connect(to); return g
}
function hiss(at: number, peak: number, length: number, type: BiquadFilterType, freq: number, to: AudioNode, q = 0.8) {
  const n = ctx!.createBufferSource(), f = ctx!.createBiquadFilter()
  n.buffer = noise; n.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q
  n.connect(f).connect(env(at, peak, length, to)); ring(n, at, length + 0.02); return f
}
function tone(at: number, midi: number, peak: number, length: number, type: OscillatorType, cut: number, to: AudioNode, detune = 0) {
  const o = ctx!.createOscillator(), f = ctx!.createBiquadFilter()
  o.type = type; o.frequency.value = hz(midi); o.detune.value = detune; f.type = "lowpass"
  f.frequency.setValueAtTime(cut, at); f.frequency.exponentialRampToValueAtTime(Math.max(180, cut * 0.35), at + length)
  o.connect(f).connect(env(at, peak, length, to, 0.006)); ring(o, at, length + 0.02)
}
function kick(at: number, to: AudioNode, peak = 0.95) {
  const o = ctx!.createOscillator()
  o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(46, at + 0.11)
  o.connect(env(at, peak, 0.34, to)); ring(o, at, 0.36)
}
function snare(at: number, to: AudioNode, peak = 0.42) { hiss(at, peak, 0.17, "highpass", 1500, to); tone(at, 55, peak * 0.7, 0.1, "triangle", 2000, to) }
function clap(at: number, to: AudioNode, peak = 0.4) { for (const d of [0, 0.011, 0.024]) hiss(at + d, peak, d === 0.024 ? 0.17 : 0.03, "bandpass", 1500, to, 1.2) }
const VOICES: Record<Beat["voice"], (at: number, m: number, peak: number, long: number, to: AudioNode) => void> = {
  pluck: (t, m, p, l, to) => { tone(t, m, p, l * 0.8, "square", 2400, to); tone(t, m, p * 0.7, l * 0.8, "sawtooth", 2000, to, 8) },
  organ: (t, m, p, l, to) => { tone(t, m, p, l * 0.7, "square", 1900, to, -6); tone(t, m + 12, p * 0.6, l * 0.7, "sawtooth", 2600, to, 6) },
  piano: (t, m, p, l, to) => { tone(t, m, p * 1.1, l, "triangle", 5200, to); tone(t, m, p * 0.5, l * 0.7, "sawtooth", 3000, to, 4) },
  keys: (t, m, p, l, to) => { tone(t, m, p * 1.3, l * 1.6, "sine", 5000, to); tone(t, m + 12, p * 0.35, l, "triangle", 3000, to) },
}

function playStep(n: number, at: number) {
  const b = BEATS[state.beat], s = n % 16, bar = Math.floor(n / 16) % 4, chord = b.chords[bar], six = sixteenth()
  const t = at + (s % 2 ? six * b.swing : 0)
  const on = (p: string) => (p[s] === "x" ? 1 : p[s] === "o" ? 0.45 : 0)
  if (on(b.kick)) kick(t, buses.drums)
  if (on(b.snare)) snare(t, buses.drums, 0.42)
  if (on(b.clap)) clap(t, buses.drums)
  if (on(b.hat)) hiss(t, 0.16 * on(b.hat), 0.045, "highpass", 7600, buses.drums)
  if (on(b.shaker)) hiss(t, 0.15 * on(b.shaker), 0.07, "bandpass", 5200, buses.drums, 1.6)
  // A little roll into the next time round
  if (bar === 3 && s >= 13) snare(t, buses.drums, 0.16 + (s - 13) * 0.08)
  if (on(b.bass)) tone(t, chord.root + (state.beat === "cumbia" && s === 8 ? 7 : 0) + 12, 0.42, six * 2.6, "sawtooth", 520, buses.bass)
  if (on(b.stab)) chord.notes.forEach((m) => VOICES[b.voice](t, m, 0.07, six * 2.4, buses.melody))
  const m = b.tune[s]
  if (m && bar % 2 === 0) VOICES[b.voice](t, m, 0.075, six * 2, buses.melody)
  for (const h of state.hits) if (h.at === n && h.born !== ticks) (h.word ? sayAt(h.word, h.chop ?? 0, t, 0.85) : fxAt(h.fx!, t))
}

/* ── Words ─────────────────────────────────────────────────── */
type Clip = { buffer: AudioBuffer; from: number }
const clips = new Map<string, Promise<Clip | null>>()
const ready = new Map<string, Clip>()
export const wordFile = (es: string) => { const n = WORD_AUDIO[es]; return n === undefined ? null : `/audio/words/${n}.mp3` }

/** Gets words ready so the first tap is on time. */
export function loadWords(list: string[]) {
  const c = build()
  return Promise.all(list.map((es) => {
    if (!clips.has(es)) {
      const file = wordFile(es)
      clips.set(es, !file ? Promise.resolve(null) : fetch(file).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer() }).then((d) => c.decodeAudioData(d)).then((buffer) => {
        // Skip the quiet before the word, so it lands on the beat
        const d = buffer.getChannelData(0); let i = 0
        while (i < d.length && Math.abs(d[i]) < 0.03) i++
        const clip = { buffer, from: Math.max(0, i / buffer.sampleRate - 0.012) }
        ready.set(es, clip); return clip
      }).catch(() => { clips.delete(es); return null }))
    }
    return clips.get(es)!
  }))
}
function piece(clip: Clip, at: number, rate: number, length: number, vol: number, wet: number) {
  const c = ctx!, s = c.createBufferSource(), g = c.createGain(), long = Math.min(length, (clip.buffer.duration - clip.from) / rate)
  s.buffer = clip.buffer; s.playbackRate.value = rate
  g.gain.setValueAtTime(vol, at); g.gain.setValueAtTime(vol, at + Math.max(0, long - 0.02)); g.gain.linearRampToValueAtTime(0, at + long)
  s.connect(g).connect(words)
  if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(echo) }
  s.start(at, clip.from); s.stop(at + long + 0.01); live.add(s); s.onended = () => live.delete(s)
}
function sayAt(es: string, chop: Chop, at: number, vol = 1) {
  const clip = ready.get(es)
  if (!clip) return void loadWords([es])
  const six = sixteenth()
  // The music steps back a little while a word is said
  for (const l of ["bass", "melody"] as Layer[]) if (state.layers[l]) { const g = buses[l].gain; g.cancelScheduledValues(at); g.setTargetAtTime(0.5, at, 0.02); g.setTargetAtTime(1, at + 0.45, 0.12) }
  if (chop === 1) { for (const i of [0, 1, 2]) piece(clip, at + i * six, 1, six * 0.92, vol * 0.9, 0); piece(clip, at + 4 * six, 1, 9, vol, 0.25) } // ga-ga-ga… gato
  else if (chop === 2) piece(clip, at, 2 ** (4 / 12), 9, vol, 0.45) // high, with an echo
  else if (chop === 3) piece(clip, at, 2 ** (-5 / 12), 9, vol, 0.3) // low
  else piece(clip, at, 1, 9, vol, 0.12)
}

/* ── Sounds ────────────────────────────────────────────────── */
function fxAt(fx: Fx, at: number) {
  const six = sixteenth()
  if (fx === "clap") return [0, 2, 3].forEach((n) => clap(at + n * six, out, 0.5))
  if (fx === "horn") return [0, 1, 2, 4].forEach((n) => [57, 61, 64].forEach((m, i) => tone(at + n * six, m, 0.13, n === 4 ? 0.7 : six * 0.85, "sawtooth", 3200, out, i * 7)))
  if (fx === "scratch") return [0, 0.09, 0.2, 0.28].forEach((d, i) => {
    const f = hiss(at + d, 0.55, 0.09, "bandpass", 900, out, 5), up = i % 2 === 0
    f.frequency.setValueAtTime(up ? 500 : 3200, at + d); f.frequency.exponentialRampToValueAtTime(up ? 3200 : 500, at + d + 0.085)
  })
  // Drop: a rush upwards, the beat ducks out, then a boom
  const long = six * 8, f = hiss(at, 0.24, long, "bandpass", 300, out, 1.5)
  f.frequency.setValueAtTime(300, at); f.frequency.exponentialRampToValueAtTime(7000, at + long)
  for (const l of ["drums", "bass"] as Layer[]) if (state.layers[l]) { const g = buses[l].gain; g.cancelScheduledValues(at); g.setTargetAtTime(0.12, at, 0.05); g.setValueAtTime(1, at + long) }
  kick(at + long, out, 1); hiss(at + long, 0.35, 0.9, "highpass", 3000, out)
}

/* ── Controls ──────────────────────────────────────────────── */
export async function startBeat(beat?: BeatId) {
  const c = build()
  if (beat) set({ beat })
  void c.resume()
  if (state.on) return
  step = 0; nextTime = c.currentTime + 0.08
  set({ on: true })
  timer = setInterval(() => {
    // After the phone slept or a call came in, carry on from now instead of rushing to catch up
    if (nextTime < c.currentTime - 0.3) nextTime = c.currentTime + 0.05
    while (nextTime < c.currentTime + 0.13) { playStep(step, nextTime); nextTime += sixteenth(); step = (step + 1) % LOOP; ticks++ }
  }, 25)
}
export function stopBeat() {
  clearInterval(timer)
  live.forEach((n) => { try { n.stop() } catch {} }); live.clear()
  if (state.on) set({ on: false })
}
export function pickBeat(beat: BeatId) { set({ beat }) }
export function toggleLayer(l: Layer) {
  const layers = { ...state.layers, [l]: !state.layers[l] }
  set({ layers })
  if (ctx) { const g = buses[l].gain; g.cancelScheduledValues(ctx.currentTime); g.setTargetAtTime(layers[l] ? 1 : 0, ctx.currentTime, 0.015) }
}
export const setHits = (hits: Hit[]) => set({ hits })

/** The sixteenth a tap belongs to, and when to play it: now if it was only just late, or the next one. */
function onTime(): Landed & { time: number } {
  const c = ctx!, six = sixteenth()
  // Everything up to `nextTime` is already lined up; count back from there
  const left = (nextTime - c.currentTime) / six
  const back = Math.floor(left + 0.35), at = (((step - back) % LOOP) + LOOP) % LOOP
  return { at, born: ticks - back, time: Math.max(c.currentTime, nextTime - back * six) }
}
/** Says a word on the beat. Returns where in the loop it landed. */
export function tapWord(es: string, chop: Chop = 0): Landed | null {
  if (!state.on || !ctx) return null
  const { at, born, time } = onTime()
  if (wordFile(es)) sayAt(es, chop, time)
  else if (canSpeak()) speak(es)
  return { at, born }
}
export function tapFx(fx: Fx): Landed | null {
  if (!state.on || !ctx) return null
  const { at, born, time } = onTime()
  fxAt(fx, time)
  return { at, born }
}
/** How far through the loop we are, in beats, for lights and dancing. */
export function beatNow(): number {
  if (!ctx || !state.on) return 0
  const lag = (nextTime - ctx.currentTime) / sixteenth()
  return ((((step - lag) % LOOP) + LOOP) % LOOP) / 4
}
/** Lets a whole word be placed without a tap, for a song that builds itself. */
export const place = (at: number, word: string, chop: Chop = 0): Hit => ({ at: at % LOOP, born: -1, word, chop })
