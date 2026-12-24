/**
 * The "Feel the beat" preview: a 15-second clip of song 19, "Estoy Feliz".
 *
 * TO SWAP THE CLIP
 * 1. Put a 10-15 second audio file in public/landing and update `audio`.
 * 2. Update `art`, `title` and `duration` (seconds).
 * 3. Replace `lines`. Each word is [text, start], in seconds from the start of
 *    the clip. Full-song timings are in public/timing/song-N.json; subtract the
 *    point where your clip begins (this one starts at 20.6s).
 */
export const PREVIEW: {
  title: string
  audio: string
  art: string
  duration: number
  lines: { en: string; words: [string, number][] }[]
} = {
  title: "Estoy Feliz",
  audio: "/landing/estoy-feliz-preview.m4a",
  art: "/landing/songs/song-19.webp",
  duration: 15.2,
  lines: [
    {
      en: "I’m happy, I jump and smile,",
      words: [["Estoy", 0.22], ["feliz,", 0.66], ["salto", 1.30], ["y", 1.66], ["sonrío,", 1.78]],
    },
    {
      en: "I’m sad, I cry a little.",
      words: [["Estoy", 2.68], ["triste,", 3.16], ["lloro", 3.76], ["un", 4.16], ["poquito.", 4.32]],
    },
    {
      en: "I’m angry, I furrow my brow,",
      words: [["Estoy", 5.18], ["enojado,", 5.76], ["frunzo", 6.46], ["el", 6.92], ["ceño,", 7.08]],
    },
    {
      en: "I’m tired, I want to sleep.",
      words: [["Estoy", 7.70], ["cansado,", 8.18], ["quiero", 8.95], ["un", 9.40], ["sueño.", 9.58]],
    },
    {
      en: "I’m surprised, eyes wide open,",
      words: [["Estoy", 10.22], ["sorprendido,", 10.66], ["ojos", 11.36], ["muy", 11.66], ["abiertos,", 12.02]],
    },
    {
      en: "I’m bored, I want to do something.",
      words: [["Estoy", 12.77], ["aburrido,", 13.27], ["quiero", 13.80], ["hacer", 14.05], ["algo", 14.43], ["cierto.", 14.75]],
    },
  ],
}
