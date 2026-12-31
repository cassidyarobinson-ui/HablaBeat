import { Capacitor, registerPlugin } from "@capacitor/core"

// The app's own voice (ios/App/App/AppDelegate.swift). Unlike the browser's, it plays when the phone is on silent, as the songs do.
const Native = registerPlugin<{ speak(o: { text: string; rate: number }): Promise<void>; stop(): Promise<void> }>("Speak")
const native = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("Speak")
const web = () => typeof window !== "undefined" && "speechSynthesis" in window

export const canSpeak = () => typeof window !== "undefined" && (native() || web())

export function stopSpeaking() {
  if (typeof window === "undefined") return
  if (native()) void Native.stop().catch(() => {})
  else if (web()) speechSynthesis.cancel()
}

const RATE = 0.85
let current: SpeechSynthesisUtterance | null = null

/** Reads a Spanish word aloud. */
export function speak(text: string) {
  if (typeof window === "undefined") return
  if (native()) Native.speak({ text, rate: RATE }).catch(() => speakOnWeb(text))
  else speakOnWeb(text)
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

// The list of voices arrives a moment after the page opens. Ask early, so the first card has the right one.
if (web()) speechSynthesis.getVoices()

function speakOnWeb(text: string, waited = false) {
  if (!web()) return
  if (!waited && speechSynthesis.getVoices().length === 0) {
    let done = false
    const go = () => { if (!done) { done = true; speechSynthesis.removeEventListener("voiceschanged", go); speakOnWeb(text, true) } }
    speechSynthesis.addEventListener("voiceschanged", go)
    setTimeout(go, 400)
    return
  }
  const u = new SpeechSynthesisUtterance(text)
  const voice = pickVoice()
  if (voice) u.voice = voice
  u.lang = voice?.lang ?? "es-MX"
  u.rate = RATE
  current = u // Safari can drop a word that nothing holds on to
  // Safari can also drop a word that starts in the same moment another is cancelled
  if (speechSynthesis.speaking || speechSynthesis.pending) {
    speechSynthesis.cancel()
    setTimeout(() => { if (current === u) speechSynthesis.speak(u) }, 60)
  } else speechSynthesis.speak(u)
}
