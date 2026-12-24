export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window
/** Reads a word aloud with the phone's own Spanish voice. */
export function speak(text: string) {
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.replace("_", "-").startsWith("es"))
  const u = new SpeechSynthesisUtterance(text)
  u.lang = "es-MX"
  const voice = voices.find((v) => /es.MX/.test(v.lang)) ?? voices.find((v) => /es.(US|419)/.test(v.lang)) ?? voices[0]
  if (voice) u.voice = voice
  u.rate = 0.85
  speechSynthesis.cancel()
  speechSynthesis.speak(u)
}
