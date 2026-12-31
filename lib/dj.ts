// The DJ: beats made from scratch in code, with Spanish words and sounds dropped in on time.
import { useSyncExternalStore } from "react"
import { canSpeak, speak } from "@/lib/speak"
import { WORD_AUDIO } from "@/lib/songs/word-audio"
import { beatOf, type Sound, type Voice } from "@/lib/beats"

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

/** How fast words are said. The pitch stays the same. */
export type Pace = "slow" | "normal" | "fast"
const PACE: Record<Pace, number> = { slow: 0.72, normal: 1, fast: 1.3 }
/** Tempo, as a share of the beat's usual speed. */
export const TEMPO = { min: 0.7, max: 1.3 }

type State = { on: boolean; beat: string; tempo: number; pace: Pace; layers: Record<Layer, boolean>; hits: Hit[] }
let state: State = { on: false, beat: "cumbia", tempo: 1, pace: "normal", layers: { drums: true, bass: true, melody: true }, hits: [] }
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

const sixteenth = () => 60 / (beatOf(state.beat).bpm * state.tempo) / 4
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

function build() {
  if (ctx) return ctx
  const c = (ctx = new AudioContext({ latencyHint: "interactive" }))
  // On iPhones, plays even when the ringer is off, as songs do
  try { (navigator as unknown as { audioSession?: { type: string } }).audioSession!.type = "playback" } catch {}
  const squash = c.createDynamicsCompressor()
  squash.threshold.value = -14; squash.ratio.value = 5; squash.attack.value = 0.004; squash.release.value = 0.16
  // Evens out the loud moments, then keeps anything left from crackling
  const guard = c.createDynamicsCompressor()
  guard.threshold.value = -5; guard.knee.value = 0; guard.ratio.value = 20; guard.attack.value = 0.001; guard.release.value = 0.08
  const level = c.createGain(); level.gain.value = 0.72
  out = c.createGain(); out.gain.value = 0.75; out.connect(squash).connect(guard).connect(level).connect(c.destination)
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
/** A drum skin: the pitch drops a little as it rings. */
function skin(at: number, freq: number, peak: number, length: number, to: AudioNode) {
  const o = ctx!.createOscillator()
  o.frequency.setValueAtTime(freq * 1.35, at); o.frequency.exponentialRampToValueAtTime(freq, at + 0.04)
  o.connect(env(at, peak, length, to)); ring(o, at, length + 0.02)
  hiss(at, peak * 0.3, 0.02, "bandpass", freq * 6, to)
}
function wood(at: number, freq: number, peak: number, to: AudioNode) {
  const o = ctx!.createOscillator(); o.type = "triangle"; o.frequency.value = freq
  o.connect(env(at, peak, 0.055, to, 0.001)); ring(o, at, 0.07)
}
const DRUM: Record<Sound, (at: number, vol: number, to: AudioNode) => void> = {
  kick: (t, v, to) => kick(t, to, 0.9 * v),
  low: (t, v, to) => skin(t, 104, 0.6 * v, 0.26, to),
  high: (t, v, to) => skin(t, 250, 0.36 * v, 0.14, to),
  slap: (t, v, to) => { hiss(t, 0.34 * v, 0.06, "bandpass", 2100, to, 1.4); skin(t, 320, 0.2 * v, 0.05, to) },
  snare: (t, v, to) => snare(t, to, 0.42 * v),
  clap: (t, v, to) => clap(t, to, 0.4 * v),
  clave: (t, v, to) => wood(t, 2350, 0.4 * v, to),
  bell: (t, v, to) => { wood(t, 560, 0.2 * v, to); tone(t, 79, 0.05 * v, 0.12, "square", 5000, to) },
  hat: (t, v, to) => { hiss(t, 0.16 * v, 0.045, "highpass", 7600, to) },
  shaker: (t, v, to) => { hiss(t, 0.15 * v, 0.06, "bandpass", 5200, to, 1.6) },
  // A scrape is lots of tiny clicks
  guiro: (t, v, to) => { const long = v > 0.6 ? 0.1 : 0.045; for (let d = 0; d < long; d += 0.011) hiss(t + d, 0.17 * v, 0.01, "bandpass", 3600 + d * 9000, to, 2.2) },
}

/** A plucked string, worked out once for each note. */
const strings = new Map<number, AudioBuffer>()
function pluck(at: number, midi: number, peak: number, length: number, to: AudioNode) {
  let b = strings.get(midi)
  if (!b) {
    const c = ctx!, rate = c.sampleRate, n = Math.round(rate / hz(midi)), long = Math.round(rate * 1.4)
    b = c.createBuffer(1, long, rate)
    const d = b.getChannelData(0), loop = Float32Array.from({ length: n }, () => Math.random() * 2 - 1)
    for (let i = 0; i < long; i++) { const k = i % n; d[i] = loop[k]; loop[k] = 0.4975 * (loop[k] + loop[(k + 1) % n]) }
    strings.set(midi, b)
  }
  const s = ctx!.createBufferSource(), g = ctx!.createGain()
  s.buffer = b; g.gain.setValueAtTime(peak * 4, at); g.gain.setTargetAtTime(0, at + length, 0.05)
  s.connect(g).connect(to); ring(s, at, length + 0.3)
}
/** Reeds and flutes hold their note instead of dying away. */
function hold(at: number, midi: number, peak: number, length: number, type: OscillatorType, cut: number, to: AudioNode, detune = 0) {
  const c = ctx!, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain()
  o.type = type; o.frequency.value = hz(midi); o.detune.value = detune; f.type = "lowpass"; f.frequency.value = cut
  g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(peak, at + 0.03); g.gain.setValueAtTime(peak * 0.85, at + Math.max(0.04, length - 0.05)); g.gain.linearRampToValueAtTime(0.0001, at + length)
  o.connect(f).connect(g).connect(to); ring(o, at, length + 0.02)
}
const VOICES: Record<Voice, (at: number, m: number, peak: number, long: number, to: AudioNode) => void> = {
  guitar: (t, m, p, l, to) => pluck(t, m, p, l, to),
  accordion: (t, m, p, l, to) => { hold(t, m, p * 0.75, l, "sawtooth", 2600, to, -7); hold(t, m, p * 0.6, l, "square", 2200, to, 7) },
  bandoneon: (t, m, p, l, to) => { hold(t, m, p * 0.9, l, "sawtooth", 1700, to, -4); hold(t, m - 12, p * 0.4, l, "square", 1200, to, 4) },
  flute: (t, m, p, l, to) => { hold(t, m, p * 1.7, l, "triangle", 2600, to); hiss(t, p * 0.25, l * 0.6, "bandpass", hz(m) * 2, to, 3) },
  piano: (t, m, p, l, to) => { tone(t, m, p * 1.1, l, "triangle", 5200, to); tone(t, m, p * 0.5, l * 0.7, "sawtooth", 3000, to, 4) },
  marimba: (t, m, p, l, to) => { tone(t, m, p * 1.6, 0.3, "sine", 6000, to); tone(t, m + 24, p * 0.4, 0.06, "sine", 8000, to) },
  synth: (t, m, p, l, to) => { tone(t, m, p, l * 0.8, "square", 2400, to); tone(t, m, p * 0.7, l * 0.8, "sawtooth", 2000, to, 8) },
  drum: (t, m, p, l, to) => (m > 61 ? DRUM.high : (a: number, v: number, o: AudioNode) => skin(a, 180, 0.5 * v, 0.18, o))(t, p * 14, to),
}

const hit = (p: string | undefined, n: number) => { const c = p?.[n % p.length]; return c === "x" || c === "r" ? 1 : c === "o" ? 0.45 : 0 }
function playStep(n: number, at: number) {
  const b = beatOf(state.beat), s = n % 16, bar = Math.floor(n / 16) % 4, chord = b.chords[bar], six = sixteenth()
  const t = at + (s % 2 ? six * (b.swing ?? 0) : 0)
  for (const k in b.drums) { const v = hit(b.drums[k as Sound], n); if (v) DRUM[k as Sound](t, v, buses.drums) }
  if (hit(b.bass, n)) {
    const fifth = b.bass[n % b.bass.length] === "r"
    if (b.bassVoice === "drum") skin(t, fifth ? 128 : 78, fifth ? 0.55 : 0.9, 0.34, buses.bass)
    else {
      const m = chord.root + 12 + (fifth ? 7 : 0)
      if (b.bassVoice === "upright") { pluck(t, m, 0.17, six * 3, buses.bass); tone(t, m, 0.34, six * 2.6, "triangle", 700, buses.bass) }
      else tone(t, m, 0.42, six * 2.6, "sawtooth", 520, buses.bass)
    }
  }
  const soft = hit(b.stab, n)
  if (soft) chord.notes.forEach((m, i) => VOICES[b.voice](t + (b.voice === "guitar" ? i * 0.012 : 0), m, 0.065 * soft, six * 1.7, buses.melody))
  if (hit(b.pick, n)) VOICES[b.voice](t, [...chord.notes, chord.notes[0] + 12][[0, 2, 1, 3][Math.floor(s / 2) % 4]], 0.075, six * 2.5, buses.melody)
  // The tune takes a turn, then leaves room for the player's words
  const m = bar < 2 ? b.tune[n % 32] : 0
  if (m) { let long = 1; while (long < 6 && !b.tune[(n % 32) + long] && (n % 32) + long < 32) long++; VOICES[b.lead](t, m, 0.07, six * long * 0.92, buses.melody) }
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
const paced = new Map<string, Clip>()
/** The same word, slower or faster, without changing how high the voice is: short overlapping slices, lined up where they match. */
function atPace(es: string, clip: Clip): Clip {
  const rate = PACE[state.pace]
  if (rate === 1) return clip
  const key = `${es} ${state.pace}`, had = paced.get(key)
  if (had) return had
  const sr = clip.buffer.sampleRate, from = clip.buffer.getChannelData(0).subarray(Math.floor(clip.from * sr))
  const size = Math.round(sr * 0.04) & ~1, half = size / 2, seek = Math.round(sr * 0.009), total = Math.floor(from.length / rate)
  const buffer = ctx!.createBuffer(1, total + size, sr), to = buffer.getChannelData(0)
  let last = 0
  for (let o = 0; o < total; o += half) {
    let best = Math.round(o * rate)
    if (o) {
      // Slide a little to where this slice carries on smoothly from the last one
      const want = last + half, middle = best; let top = -Infinity
      for (let d = -seek; d <= seek; d += 4) {
        const at = middle + d; if (at < 0 || at + half >= from.length || want + half >= from.length) continue
        let sum = 0; for (let i = 0; i < half; i += 8) sum += from[at + i] * from[want + i]
        if (sum > top) { top = sum; best = at }
      }
    }
    for (let i = 0; i < size && best + i < from.length; i++) to[o + i] += from[best + i] * (o === 0 && i < half ? 1 : 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size))
    last = best
  }
  const made = { buffer, from: 0 }
  paced.set(key, made)
  return made
}
function sayAt(es: string, chop: Chop, at: number, vol = 1) {
  const first = ready.get(es)
  if (!first) return void loadWords([es])
  const clip = atPace(es, first)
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
export async function startBeat(beat?: string) {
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
export function pickBeat(beat: string) { set({ beat, tempo: 1 }) }
export const setTempo = (tempo: number) => set({ tempo: Math.min(TEMPO.max, Math.max(TEMPO.min, tempo)) })
export const setPace = (pace: Pace) => set({ pace })
export const bpmNow = (s: { beat: string; tempo: number }) => Math.round(beatOf(s.beat).bpm * s.tempo)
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
