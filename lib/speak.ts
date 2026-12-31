import { Capacitor, registerPlugin } from "@capacitor/core"
import { WORD_AUDIO } from "@/lib/songs/word-audio"

// The app's own voice (ios/App/App/AppDelegate.swift). Unlike the browser's, it plays when the phone is on silent, as the songs do.
const Native = registerPlugin<{ speak(o: { text: string; rate: number }): Promise<void>; stop(): Promise<void> }>("Speak")
const native = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("Speak")
const web = () => typeof window !== "undefined" && "speechSynthesis" in window

export const canSpeak = () => typeof window !== "undefined" && (native() || web() || Object.keys(WORD_AUDIO).length > 0)

export function stopSpeaking() {
  if (typeof window === "undefined") return
  asked++
  clip?.pause()
  if (native()) void Native.stop().catch(() => {})
  else if (web()) speechSynthesis.cancel()
}

const RATE = 0.85
let current: SpeechSynthesisUtterance | null = null
// Goes up with every word, so an older one that is still waiting gives way
let asked = 0

/** Reads a Spanish word aloud. */
export function speak(text: string) {
  if (typeof window === "undefined") return
  if (native()) Native.speak({ text, rate: RATE }).catch(() => speakOnWeb(text))
  else if (recorded(text)) return
  else speakOnWeb(text)
}

let clip: HTMLAudioElement | null = null
/** Plays the recorded word where there is one, so a computer without a good Spanish voice still says it right. */
function recorded(text: string): boolean {
  const n = WORD_AUDIO[text]
  if (n === undefined) return false
  asked++
  clip?.pause()
  clip = new Audio(`/audio/words/${n}.mp3`)
  clip.play().catch((e) => { if ((e as Error).name !== "AbortError") speakOnWeb(text) })
  return true
}

// Women's Spanish voices by name, nicest first: Apple, Microsoft, Google
const WOMEN = ["paulina", "dalia", "sabina", "mónica", "monica", "marisol", "soledad", "angelica", "angélica", "francisca", "isabela", "ximena", "elvira", "helena", "laura", "paloma", "google español de estados unidos", "google español"]
// Men, and Apple's cartoonish voices, are only used when a device has nothing else
const NOT_THESE = /\b(eddy|reed|rocko|grandpa|grandma|flo|sandy|shelley|juan|jorge|diego|carlos|raul|raúl|pablo|jorgeplus|alvaro|álvaro|enrique|andres|andrés|gonzalo|tomas|tomás|male|hombre)\b/i

/** The same woman's voice every time, Mexican Spanish first. */
function pickVoice(): SpeechSynthesisVoice | undefined {
  const spanish = speechSynthesis.getVoices().filter((v) => /^es\b/i.test(v.lang.replace("_", "-")))
  const place = (v: SpeechSynthesisVoice) => (/MX/i.test(v.lang) ? 0 : /US|419/i.test(v.lang) ? 1 : 2)
  const rank = (v: SpeechSynthesisVoice) => {
    if (NOT_THESE.test(v.name)) return 1000 + place(v)
    const known = WOMEN.findIndex((w) => v.name.toLowerCase().includes(w))
    return known >= 0 ? known * 3 + place(v) : 500 + place(v)
  }
  return spanish.sort((a, b) => rank(a) - rank(b))[0]
}

// The list of voices arrives a moment after a page first asks for it. Ask as soon as the app opens.
if (web()) speechSynthesis.getVoices()

/** Waits for a Spanish voice. Without one, a computer reads the word as if it were English, so it stays quiet instead. */
function speakOnWeb(text: string) {
  if (!web()) return
  const mine = ++asked
  const started = Date.now()
  const go = () => {
    if (mine !== asked) return // another card was tapped, or the sound was stopped
    const voice = pickVoice()
    if (voice) say(text, voice)
    else if (Date.now() - started < 4000) setTimeout(go, 80)
    // Some Android browsers never list their voices but do follow the language
    else if (/Android/i.test(navigator.userAgent) && speechSynthesis.getVoices().length === 0) say(text)
  }
  go()
}

function say(text: string, voice?: SpeechSynthesisVoice) {
  const u = new SpeechSynthesisUtterance(text)
  if (voice) u.voice = voice
  u.lang = voice?.lang.replace("_", "-") ?? "es-MX"
  u.rate = RATE
  current = u // Safari can drop a word that nothing holds on to
  // Safari can also drop a word that starts in the same moment another is cancelled
  if (speechSynthesis.speaking || speechSynthesis.pending) {
    speechSynthesis.cancel()
    setTimeout(() => { if (current === u) speechSynthesis.speak(u) }, 60)
  } else speechSynthesis.speak(u)
}
