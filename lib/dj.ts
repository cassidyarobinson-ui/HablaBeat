// The DJ: beats made from scratch in code, with Spanish words and sounds dropped in on time.
import { useSyncExternalStore } from "react"
import { canSpeak, speak } from "@/lib/speak"
import { WORD_AUDIO } from "@/lib/songs/word-audio"
import { BAND, DRUM_SLOT, DRUMS } from "@/lib/band"
import { beatOf, type Beat, type Drum, type Voice } from "@/lib/beats"

export type Layer = "drums" | "bass" | "melody"
export type Fx = "sax" | "scratch" | "clap" | "drop"
/** How a word is said. Tapping the same word again moves to the next one. */
export type Chop = 0 | 1 | 2 | 3
/** Where a tap landed: the beat in the loop, and the moment itself, so the loop doesn't say it twice at once. */
export type Landed = { at: number; born: number }
/** Something the player put in the loop. `at` counts beats from the start of the loop. */
export type Hit = Landed & { word?: string; chop?: Chop; fx?: Fx }

/** Four bars, in beats. */
export const LOOP = 16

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
let out!: GainNode, words!: GainNode, echo!: GainNode, room!: GainNode, noise!: AudioBuffer
const buses = {} as Record<Layer, GainNode>
let timer: ReturnType<typeof setInterval> | undefined
/** The next sixteenth to schedule, and when it sounds. */
let step = 0, nextTime = 0, ticks = 0
const live = new Set<AudioScheduledSourceNode>()

/** Steps in a beat, steps in the loop, and how long a step lasts. */
const per = () => beatOf(state.beat).per ?? 4
const steps = () => LOOP * per()
const sixteenth = () => 60 / (beatOf(state.beat).bpm * state.tempo) / per()
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

function build() {
  if (ctx) return ctx
  const c = (ctx = new AudioContext({ latencyHint: "interactive" }))
  // On iPhones, plays even when the ringer is off, as songs do
  try { (navigator as unknown as { audioSession?: { type: string } }).audioSession!.type = "playback" } catch {}
  // iPhones only allow sound once a finger lifts, not when it lands, and stop it after a call. Any tap brings it back.
  for (const e of ["touchend", "pointerup", "click", "keydown"]) document.addEventListener(e, () => { if (c.state !== "running") void c.resume().catch(() => {}) }, { capture: true, passive: true })
  const squash = c.createDynamicsCompressor()
  squash.threshold.value = -14; squash.ratio.value = 5; squash.attack.value = 0.004; squash.release.value = 0.16
  // Evens out the loud moments, then keeps anything left from crackling
  const guard = c.createDynamicsCompressor()
  guard.threshold.value = -5; guard.knee.value = 0; guard.ratio.value = 20; guard.attack.value = 0.001; guard.release.value = 0.08
  const level = c.createGain(); level.gain.value = 0.72
  out = c.createGain(); out.gain.value = 0.75; out.connect(squash).connect(guard).connect(level).connect(c.destination)
  for (const l of ["drums", "bass", "melody"] as Layer[]) { buses[l] = c.createGain(); buses[l].gain.value = state.layers[l] ? 1 : 0; buses[l].connect(out) }
  words = c.createGain(); words.gain.value = 1.7; words.connect(out)
  // The sound of a small hall, so the players seem to be in one room
  const hall = c.createConvolver(), tail = c.createBuffer(2, c.sampleRate * 1.3, c.sampleRate)
  for (const side of [0, 1]) { const d = tail.getChannelData(side); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2 * (i < 400 ? i / 400 : 1) }
  hall.buffer = tail
  room = c.createGain(); room.connect(hall).connect(out)
  for (const [l, much] of [["drums", 0.1], ["bass", 0.02], ["melody", 0.2]] as [Layer, number][]) { const g = c.createGain(); g.gain.value = much; buses[l].connect(g).connect(room) }
  const w = c.createGain(); w.gain.value = 0.07; words.connect(w).connect(room)
  echo = c.createGain()
  const delay = c.createDelay(1), back = c.createGain()
  delay.delayTime.value = 0.3; back.gain.value = 0.42
  echo.connect(delay); delay.connect(back).connect(delay); delay.connect(out)
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
  const d = noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return c
}

/** A sound file's contents. Inside the iPhone app, sound files arrive with the status 0 instead of 200. */
async function bytes(r: Response) {
  if (!r.ok && r.status !== 0) throw new Error(String(r.status))
  const data = await r.arrayBuffer()
  if (!data.byteLength) throw new Error("Empty sound file")
  return data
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

/* The recorded band */
type Loaded = { buffer: AudioBuffer; starts: number[] }
const files = new Map<string, Promise<void>>()
const loaded = new Map<string, Loaded>()
function loadFile(file: string, slot: number, count: number) {
  if (!files.has(file)) files.set(file, fetch(`/audio/band/${file}.mp3`).then(bytes).then((d) => ctx!.decodeAudioData(d)).then((buffer) => {
    // Find where each note really begins, so everything lands together
    const d = buffer.getChannelData(0), sr = buffer.sampleRate
    const starts = Array.from({ length: count }, (_, i) => { let k = Math.floor(i * slot * sr); const end = k + Math.floor(slot * 0.5 * sr); while (k < end && Math.abs(d[k]) < 0.04) k++; return Math.max(0, k / sr - 0.003) })
    loaded.set(file, { buffer, starts })
  }).catch(() => { files.delete(file) }))
  return files.get(file)!
}
const voicesOf = (b: Beat) => [...[b.stab, b.pad, b.pick, b.lead].flatMap((p) => (p && p.voice !== "synth" ? [p.voice] : [])), ...(b.answer ? ["choir" as const] : []), "sax" as const]
/** Gets a beat's players ready. */
function loadBand(id: string) {
  const b = beatOf(id), tuned = [...new Set<Exclude<Voice, "synth">>([...voicesOf(b), ...(b.bassVoice === "electric" || b.bassVoice === "upright" ? [b.bassVoice] : [])] as Exclude<Voice, "synth">[])]
  return Promise.all([loadFile("perc", DRUM_SLOT, DRUMS.length), ...tuned.map((v) => loadFile(BAND[v].file, BAND[v].slot, BAND[v].notes.length))])
}

/** How loud each drum sits in the band, and where it stands: -1 is left, 1 is right. */
const SEAT: Record<Drum, [vol: number, side: number]> = {
  kick: [0.95, 0], snare: [0.5, 0.05], rim: [0.3, 0.1], clap: [0.45, 0], hat: [0.24, 0.35], openhat: [0.24, 0.35], cowbell: [0.24, -0.3], bongoHi: [0.42, 0.4], bongoLo: [0.5, 0.45],
  congaMute: [0.4, -0.35], congaOpen: [0.5, -0.4], congaLow: [0.62, -0.25], timbale: [0.16, 0.5], cabasa: [0.36, -0.5], maraca: [0.26, 0.55], guiroShort: [0.26, -0.55], guiroLong: [0.32, -0.55],
  clave: [0.34, 0.25], woodHi: [0.28, 0.3], woodLo: [0.32, 0.3], tomLow: [0.75, -0.1], tomMid: [0.55, -0.15], crash: [0.3, 0.3], tambourine: [0.25, 0.4], triangle: [0.2, 0.4],
}
const SIDE: Partial<Record<Voice, number>> = { accordion: -0.15, bandoneon: -0.1, nylon: 0.3, steel: 0.25, piano: -0.25, flute: 0.1, trumpet: 0.15, violin: 0.2, strings: 0 }
/** People never play two notes quite the same. */
const human = (much: number) => 1 + (Math.random() - 0.5) * 2 * much

function sampleAt(file: string, i: number, at: number, vol: number, rate: number, length: number, side: number, to: AudioNode) {
  const l = loaded.get(file)
  if (!l) return false
  const c = ctx!, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner()
  s.buffer = l.buffer; s.playbackRate.value = rate; p.pan.value = side
  g.gain.setValueAtTime(vol, at); g.gain.setValueAtTime(vol, at + length); g.gain.setTargetAtTime(0, at + length, 0.045)
  s.connect(g).connect(p).connect(to)
  s.start(at, l.starts[i]); s.stop(at + length + 0.25); live.add(s); s.onended = () => live.delete(s)
  return true
}
function drum(d: Drum, at: number, vol: number, to: AudioNode) {
  const [level, side] = SEAT[d]
  if (sampleAt("perc", DRUMS.indexOf(d), Math.max(ctx!.currentTime, at + Math.random() * 0.006), level * vol * human(0.12), human(0.008), 0.55, side, to)) return
  // Still arriving: a simple stand-in keeps the beat going
  if (d === "kick" || d === "tomLow" || d === "congaLow") kick(at, to, 0.7 * vol)
  else hiss(at, 0.2 * vol, 0.05, "bandpass", 3000, to)
}
function play(v: Voice, midi: number, at: number, vol: number, length: number, to: AudioNode) {
  if (v !== "synth") {
    const { file, notes, slot } = BAND[v]
    let i = 0
    notes.forEach((n, k) => { if (Math.abs(n - midi) < Math.abs(notes[i] - midi)) i = k })
    const rate = 2 ** ((midi - notes[i]) / 12)
    if (sampleAt(file, i, Math.max(ctx!.currentTime, at + Math.random() * 0.008), vol * human(0.08), rate, Math.min(length, slot / rate - 0.3), SIDE[v] ?? 0, to)) return
  }
  tone(at, midi, vol * 0.3, length * 0.8, "square", 2400, to); tone(at, midi, vol * 0.22, length * 0.8, "sawtooth", 2000, to, 8)
}

const hit = (p: string | undefined, n: number) => { const c = p?.[n % p.length]; return c === "x" || c === "r" ? 1 : c === "o" ? 0.45 : 0 }
function playStep(n: number, at: number) {
  const b = beatOf(state.beat), beat = per(), bars = beat * 4, s = n % bars, six = sixteenth(), t = at
  const span = (bars * 4) / b.chords.length, chord = b.chords[Math.floor(n / span)]
  // The song has parts, two bars each: first tune, room for words, second tune, room for words
  const round = Math.floor(ticks / (bars * 2)) % 4, two = n % (bars * 2), tune = round === 0 ? b.tunes[0] : round === 2 ? b.tunes[1] : null
  const push = s % beat === 0 ? 1.08 : 0.94
  for (const k in b.drums) { const v = hit(b.drums[k as Drum], n); if (v) drum(k as Drum, t, v * push, buses.drums) }
  // Every four bars, a fill leads into the next part, and a cymbal starts it
  if (n >= bars * 4 - beat && b.id !== "tango") drum(s % 2 ? "bongoHi" : b.solo ? "congaOpen" : "timbale", t, 0.7 + (n - bars * 4 + beat) * 0.3, buses.drums)
  if (n === 0 && ticks > 8 && b.drums.kick && !b.solo) drum("crash", t, 0.6, buses.drums)
  if (hit(b.bass, n)) {
    const fifth = b.bass[s] === "r"
    if (b.bassVoice === "congaLow" || b.bassVoice === "tomLow") drum(fifth ? "congaOpen" : b.bassVoice, t, fifth ? 0.8 : 1.35, buses.bass)
    else {
      let long = 1
      while (long < 8 && !hit(b.bass, n + long)) long++
      play(b.bassVoice, chord.root + 12 + (fifth ? (chord.root > 36 ? -5 : 7) : 0) - (chord.root > 36 ? 12 : 0), t, 0.62, six * long * 0.85, buses.bass)
    }
  }
  const { stab, pad, pick, lead } = b
  if (stab) { const v = hit(stab.on, n); if (v) chord.notes.forEach((m, i) => play(stab.voice, m + (stab.shift ?? 0), t + (stab.voice === "nylon" || stab.voice === "steel" ? i * 0.014 : 0), 0.19 * v * (stab.vol ?? 1), six * 1.6, buses.melody)) }
  if (pad && n % span === 0) chord.notes.forEach((m, i) => play(pad.voice, m, t + i * 0.018, 0.17 * (pad.vol ?? 1), six * span * 0.94, buses.melody))
  if (pick && hit(pick.on, n)) {
    let nth = 0; for (let i = 0; i < s; i++) if (hit(pick.on, i)) nth++
    const all = [...chord.notes, chord.notes[0] + 12], order = pick.order ?? [0, 2, 1, 3]
    play(pick.voice, all[order[nth % order.length]] + (pick.shift ?? 0), t, 0.26 * (pick.vol ?? 1), six * 3, buses.melody)
  }
  const sing = (line: number[], how: (m: number, long: number) => void) => { const m = line[two]; if (!m) return; let long = 1; while (long < 8 && two + long < line.length && !line[two + long]) long++; how(m, six * long * 0.94) }
  if (tune) {
    if (b.solo) sing(tune, (m) => drum(b.solo![m > 61 ? 1 : 0], t, 1.15, buses.melody))
    else if (lead) sing(tune, (m, long) => play(lead.voice, m, t, 0.34 * (lead.vol ?? 1), long, buses.melody))
  } else if (b.answer) sing(b.answer, (m, long) => { play("choir", m, t, 0.3, long, buses.melody); play("choir", m - 12, t, 0.22, long, buses.melody) })
  for (const h of state.hits) if (Math.round(h.at * beat) % steps() === n && h.born !== ticks) (h.word ? sayAt(h.word, h.chop ?? 0, t, 0.85) : fxAt(h.fx!, t, n))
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
      clips.set(es, !file ? Promise.resolve(null) : fetch(file).then(bytes).then((d) => c.decodeAudioData(d)).then((buffer) => {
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
/** The word the scratch plays with. */
let lastWord = ""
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
  lastWord = es
  const six = sixteenth()
  // The music steps back a little while a word is said
  for (const l of ["bass", "melody"] as Layer[]) if (state.layers[l]) { const g = buses[l].gain; g.cancelScheduledValues(at); g.setTargetAtTime(0.5, at, 0.02); g.setTargetAtTime(1, at + 0.45, 0.12) }
  if (chop === 1) { for (const i of [0, 1, 2]) piece(clip, at + i * six, 1, six * 0.92, vol * 0.9, 0); piece(clip, at + 4 * six, 1, 9, vol, 0.25) } // ga-ga-ga… gato
  else if (chop === 2) piece(clip, at, 2 ** (4 / 12), 9, vol, 0.45) // high, with an echo
  else if (chop === 3) piece(clip, at, 2 ** (-5 / 12), 9, vol, 0.3) // low
  else piece(clip, at, 1, 9, vol, 0.12)
}

/* ── Sounds ────────────────────────────────────────────────── */
/** Short sax phrases that fit every beat: when in beats, note, and how long. Each tap plays the next one. */
const LICKS: [at: number, midi: number, long: number][][] = [
  [[0, 69, 0.5], [0.5, 72, 0.5], [1, 74, 0.5], [1.5, 76, 1.6]],
  [[0, 81, 0.5], [0.5, 79, 0.5], [1, 76, 1], [2, 79, 0.5], [2.5, 76, 1.4]],
  [[0, 76, 0.25], [0.5, 76, 0.5], [1, 79, 0.5], [1.5, 81, 2]],
  [[0, 84, 1], [1, 81, 0.5], [1.5, 79, 0.5], [2, 76, 0.5], [2.5, 72, 0.5], [3, 69, 1.4]],
]
let licks = 0
function saxNote(midi: number, at: number, length: number, vol: number) {
  const l = loaded.get("sax"), { notes, slot } = BAND.sax
  if (!l) return play("synth", midi, at, vol, length, out)
  const c = ctx!, i = notes.reduce((b, n, k) => (Math.abs(n - midi) < Math.abs(notes[b] - midi) ? k : b), 0), rate = 2 ** ((midi - notes[i]) / 12), long = Math.min(length, slot / rate - 0.25)
  const s = c.createBufferSource(), g = c.createGain(), wet = c.createGain(), shake = c.createOscillator(), deep = c.createGain()
  s.buffer = l.buffer
  // Players slide up into a note, and let a long one tremble
  s.playbackRate.setValueAtTime(rate * 0.945, at); s.playbackRate.exponentialRampToValueAtTime(rate, at + 0.07)
  shake.frequency.value = 5.4; deep.gain.setValueAtTime(0, at); deep.gain.setValueAtTime(0, at + 0.22); deep.gain.linearRampToValueAtTime(rate * 0.011, at + 0.5)
  shake.connect(deep).connect(s.playbackRate); ring(shake, at, long + 0.2)
  g.gain.setValueAtTime(vol, at); g.gain.setValueAtTime(vol, at + long); g.gain.setTargetAtTime(0, at + long, 0.05)
  wet.gain.value = 0.3
  s.connect(g).connect(out); g.connect(wet).connect(room); g.connect(wet).connect(echo)
  s.start(at, l.starts[i]); s.stop(at + long + 0.3); live.add(s); s.onended = () => live.delete(s)
}

/** A real scratch: the record goes back and forth under the hand, so the last word speeds up, slows down and runs backwards. */
const scratches = new Map<string, AudioBuffer>()
function scratch(at: number) {
  const c = ctx!, clip = ready.get(lastWord) ?? ready.values().next().value
  if (!clip) return
  // Pushes and pulls: how long in beats, how far along the word in seconds, and how much of it is let through
  const MOVES: [beats: number, far: number, open: number][] = [[0.5, 0.24, 1], [0.25, -0.17, 0.62], [0.25, 0.17, 0.62], [0.25, -0.2, 0.7], [0.25, 0.2, 0.7], [0.5, -0.24, 1]]
  const beat = 60 / (beatOf(state.beat).bpm * state.tempo), key = `${lastWord} ${beat.toFixed(3)}`
  let made = scratches.get(key)
  if (!made) {
    const sr = clip.buffer.sampleRate, from = clip.buffer.getChannelData(0), start = clip.from * sr
    made = c.createBuffer(1, Math.ceil(MOVES.reduce((n, m) => n + m[0], 0) * beat * sr), sr)
    const to = made.getChannelData(0)
    let o = 0, here = 0, top = 0, low = 0
    for (const [beats, far, open] of MOVES) {
      const n = Math.floor(beats * beat * sr)
      for (let i = 0; i < n && o < to.length; i++, o++) {
        // The hand starts slowly, is quickest in the middle, and slows down to turn
        const u = i / n, place = start + Math.max(0, here + far * (0.5 - 0.5 * Math.cos(Math.PI * u))) * sr, k = Math.floor(place), speed = Math.sin(Math.PI * u)
        const word = (from[k] ?? 0) + ((from[k + 1] ?? 0) - (from[k] ?? 0)) * (place - k)
        const needle = (Math.random() * 2 - 1) * speed; low += (needle - low) * 0.35
        // The crossfader cuts the sound at the turns
        const gate = Math.min(1, u * 28, u > open ? Math.max(0, 1 - (u - open) * 40) : 1, (1 - u) * 28)
        to[o] = (word + low * 0.13) * gate; top = Math.max(top, Math.abs(to[o]))
      }
      here = Math.max(0, here + far)
    }
    if (top > 0) for (let i = 0; i < to.length; i++) to[i] *= 0.9 / top
    if (scratches.size > 12) scratches.clear()
    scratches.set(key, made)
  }
  const s = c.createBufferSource(), bite = c.createBiquadFilter(), thin = c.createBiquadFilter(), g = c.createGain(), wet = c.createGain()
  s.buffer = made
  bite.type = "peaking"; bite.frequency.value = 2200; bite.gain.value = 6; bite.Q.value = 0.8
  thin.type = "highpass"; thin.frequency.value = 180; g.gain.value = 1.15; wet.gain.value = 0.12
  s.connect(thin).connect(bite).connect(g).connect(words); g.connect(wet).connect(room)
  s.start(at); live.add(s); s.onended = () => live.delete(s)
}
/** A small crowd: seven people clapping almost together, each with their own hands and place. */
function crowd(at: number, vol: number) {
  for (let i = 0; i < 7; i++) {
    const t = at + Math.random() * 0.024, side = (i / 6) * 1.5 - 0.75, rate = 0.86 + Math.random() * 0.34, loud = vol * (0.3 + Math.random() * 0.14)
    sampleAt("perc", DRUMS.indexOf("clap"), t, loud, rate, 0.4, side, out); sampleAt("perc", DRUMS.indexOf("clap"), t, loud * 0.35, rate, 0.4, side, room)
  }
}
const duck = (l: Layer, to: number, at: number, quick = 0.03) => { if (state.layers[l]) buses[l].gain.setTargetAtTime(to, at, quick) }
/** The build-up: the band thins out, a drum roll and a rising sound climb, everything stops for a breath, and the first beat of the next bar lands hard. */
function drop(at: number, n: number) {
  const c = ctx!, six = sixteenth(), beat = per(), bar = beat * 4, left = bar - (n % bar), long = (left < beat * 3 ? left + bar : left) * six, land = at + long, breath = land - beat * six * 0.5
  for (const l of ["drums", "bass", "melody"] as Layer[]) { buses[l].gain.cancelScheduledValues(at); duck(l, l === "melody" ? 0.55 : 0.12, at, 0.12); duck(l, 0, breath); if (state.layers[l]) buses[l].gain.setValueAtTime(1, land - 0.004) }
  // Rising: wind, and a chord that slides up as its filter opens
  const wind = hiss(at, 0.3, breath - at, "bandpass", 300, out, 1.1), swell = c.createGain(), bright = c.createBiquadFilter()
  wind.frequency.setValueAtTime(300, at); wind.frequency.exponentialRampToValueAtTime(8000, breath)
  swell.gain.setValueAtTime(0.001, at); swell.gain.exponentialRampToValueAtTime(0.16, breath - 0.02); swell.gain.linearRampToValueAtTime(0, breath)
  bright.type = "lowpass"; bright.Q.value = 4; bright.frequency.setValueAtTime(300, at); bright.frequency.exponentialRampToValueAtTime(7000, breath)
  bright.connect(swell).connect(out); swell.connect(room)
  for (const [m, off] of [[45, -9], [45, 8], [57, -6], [57, 7], [64, 0]]) { const o = c.createOscillator(); o.type = "sawtooth"; o.detune.value = off; o.frequency.setValueAtTime(hz(m), at); o.frequency.exponentialRampToValueAtTime(hz(m + 12), breath); o.connect(bright); ring(o, at, breath - at + 0.02) }
  // The roll goes twice as fast in the second half
  const half = (breath - at) / 2
  for (let t = 0; t < breath - at - 0.01; t += t < half ? six * (beat / 2) : (six * beat) / 4) drum("snare", at + t, 0.35 + 0.9 * (t / (breath - at)), out)
  // Landing: a deep boom that sinks, a cymbal and the kick
  const boom = c.createOscillator()
  boom.frequency.setValueAtTime(110, land); boom.frequency.exponentialRampToValueAtTime(36, land + 0.5)
  boom.connect(env(land, 0.95, 1.5, out, 0.004)); ring(boom, land, 1.6)
  drum("kick", land, 1.3, out); drum("crash", land, 2, out); drum("crash", land, 1, room); hiss(land, 0.22, 1.1, "highpass", 2500, out)
}
/** `n` is the step it starts on. */
function fxAt(fx: Fx, at: number, n: number) {
  const beat = per() * sixteenth()
  // In three-step beats, halfway falls on the last step
  const when = (b: number) => (per() === 3 && b % 1 ? Math.floor(b) + (b % 1 > 0.4 ? 2 / 3 : 1 / 3) : b) * beat
  if (fx === "sax") return LICKS[licks++ % LICKS.length].forEach(([b, m, long]) => saxNote(m, at + when(b), long * beat * 0.92, 0.5))
  if (fx === "clap") return [0, 1, 1.5, 2].forEach((b) => crowd(at + when(b), b === 1.5 ? 0.8 : 1))
  if (fx === "scratch") return scratch(at)
  drop(at, n)
}

/* ── Controls ──────────────────────────────────────────────── */
export async function startBeat(beat?: string) {
  const c = build()
  if (beat) set({ beat })
  void c.resume().catch(() => {})
  if (state.on) return
  // The first tap may have to lift before sound is allowed
  if (c.state !== "running") await new Promise<void>((ok) => { const look = () => { if (c.state === "running") done() }, done = () => { c.removeEventListener("statechange", look); ok() }; c.addEventListener("statechange", look); setTimeout(done, 2000) })
  if (state.on) return
  // Wait a moment for the players on the first go, so it doesn't start on stand-ins
  await Promise.race([loadBand(state.beat), new Promise((ok) => setTimeout(ok, 1500))])
  if (state.on) return
  step = 0; ticks = 0; nextTime = c.currentTime + 0.08
  set({ on: true, hits: state.hits.map((h) => ({ ...h, born: -1 })) })
  timer = setInterval(() => {
    // After the phone slept or a call came in, carry on from now instead of rushing to catch up
    if (nextTime < c.currentTime - 0.3) nextTime = c.currentTime + 0.05
    while (nextTime < c.currentTime + 0.13) { playStep(step, nextTime); nextTime += sixteenth(); step = (step + 1) % steps(); ticks++ }
  }, 25)
}
export function stopBeat() {
  clearInterval(timer)
  live.forEach((n) => { try { n.stop() } catch {} }); live.clear()
  if (state.on) set({ on: false })
}
export function pickBeat(beat: string) {
  if (beat === (state.on ? wanted || state.beat : state.beat)) return
  if (!ctx || !state.on) { wanted = beat; set({ beat, tempo: 1 }); if (ctx) void loadBand(beat); return }
  // The new song starts at its beginning. Words already in the loop keep their beats
  const go = () => { if (wanted !== beat) return; step = 0; ticks = 0; set({ beat, tempo: 1, hits: state.hits.map((h) => ({ ...h, born: -1 })) }) }
  wanted = beat
  void Promise.race([loadBand(beat), new Promise((ok) => setTimeout(ok, 1500))]).then(go)
}
let wanted = ""
/** Opens a whole song at once: a friend's, for example. */
export function openSong(s: Pick<State, "beat" | "tempo" | "pace" | "layers" | "hits">) {
  stopBeat()
  wanted = s.beat
  set({ beat: s.beat, tempo: s.tempo, pace: s.pace, layers: s.layers, hits: s.hits })
  if (ctx) { for (const l in s.layers) buses[l as Layer].gain.setValueAtTime(s.layers[l as Layer] ? 1 : 0, ctx.currentTime); void loadBand(s.beat) }
}
/** Fetches the band when DJ mode opens. */
export const warmUp = () => { build(); void loadBand(state.beat) }
export const setTempo = (tempo: number) => set({ tempo: Math.min(TEMPO.max, Math.max(TEMPO.min, tempo)) })
export const setPace = (pace: Pace) => set({ pace })
export const bpmNow = (s: { beat: string; tempo: number }) => Math.round(beatOf(s.beat).bpm * s.tempo)
export function toggleLayer(l: Layer) {
  const layers = { ...state.layers, [l]: !state.layers[l] }
  set({ layers })
  if (ctx) { const g = buses[l].gain; g.cancelScheduledValues(ctx.currentTime); g.setTargetAtTime(layers[l] ? 1 : 0, ctx.currentTime, 0.015) }
}
export const setHits = (hits: Hit[]) => set({ hits })

/** The step a tap belongs to, and when to play it: now if it was only just late, or the next one. */
function onTime(): Landed & { time: number; n: number } {
  const c = ctx!, six = sixteenth()
  // Everything up to `nextTime` is already lined up; count back from there
  const left = (nextTime - c.currentTime) / six
  const back = Math.floor(left + 0.35), all = steps(), n = (((step - back) % all) + all) % all
  return { at: n / per(), n, born: ticks - back, time: Math.max(c.currentTime, nextTime - back * six) }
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
  const { at, born, time, n } = onTime()
  fxAt(fx, time, n)
  return { at, born }
}
/** How far through the loop we are, in beats, for lights and dancing. */
export function beatNow(): number {
  if (!ctx || !state.on) return 0
  const lag = (nextTime - ctx.currentTime) / sixteenth()
  return ((((step - lag) % steps()) + steps()) % steps()) / per()
}
/** Lets a whole word be placed without a tap, for a song that builds itself. */
export const place = (at: number, word: string, chop: Chop = 0): Hit => ({ at: at % LOOP, born: -1, word, chop })
