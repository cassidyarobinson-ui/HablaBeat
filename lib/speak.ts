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

function speakOnWeb(text: string) {
  if (!web()) return
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.replace("_", "-").startsWith("es"))
  const u = new SpeechSynthesisUtterance(text)
  u.lang = "es-MX"
  const voice = voices.find((v) => /es.MX/.test(v.lang)) ?? voices.find((v) => /es.(US|419)/.test(v.lang)) ?? voices[0]
  if (voice) u.voice = voice
  u.rate = RATE
  current = u // Safari can drop a word that nothing holds on to
  // Safari can also drop a word that starts in the same moment another is cancelled
  if (speechSynthesis.speaking || speechSynthesis.pending) {
    speechSynthesis.cancel()
    setTimeout(() => { if (current === u) speechSynthesis.speak(u) }, 60)
  } else speechSynthesis.speak(u)
}
