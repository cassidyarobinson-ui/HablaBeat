/**
 * Everything you're likely to swap on the landing page lives in this file.
 */

// ── APP STORE LINK ─────────────────────────────────────────────────────────
// Paste your listing URL, e.g. "https://apps.apple.com/us/app/hablabeat/id0000000000".
// While this is empty, the buttons read "Coming soon" and aren't clickable.
export const APP_STORE_URL = ""

// ── QR CODE ────────────────────────────────────────────────────────────────
// Save a QR image that points at the App Store link to public/landing/qr.png,
// then set this to "/landing/qr.png". While empty, a placeholder box shows.
export const QR_CODE_IMAGE = ""

// ── APP SCREENSHOTS ────────────────────────────────────────────────────────
// Portrait iPhone captures, 780 x 1688 (or the same shape), in public/landing.
// `bar` colors the strip behind the phone's camera cutout.
export const SCREENS = {
  hero: { src: "/landing/screen-hero.webp", bar: "#0b3f66", alt: "HablaBeat's rhythm mode: Spanish words fall toward four colored arrows" },
  listen: { src: "/landing/screen-listen.webp", bar: "#0b2a44", alt: "The lyric “Estoy triste, lloro un poquito” lighting up word by word, with English below" },
  play: { src: "/landing/screen-play.webp", bar: "#0b3f66", alt: "Spanish words with English cues falling toward the matching arrow lanes" },
  master: { src: "/landing/screen-master.webp", bar: "#f7f9fc", alt: "The Feelings stop on the Americas Tour, with its songs and next destinations" },
}

export type Screen = (typeof SCREENS)[keyof typeof SCREENS]

// ── THE THREE BEATS ────────────────────────────────────────────────────────
export const BEATS = [
  {
    id: "listen",
    title: "Listen",
    body: "Press play and every Spanish word lights up as it’s sung. The English sits right underneath, so you always know what you’re singing.",
    color: "#ffcb2e",
    screen: SCREENS.listen,
  },
  {
    id: "play",
    title: "Play",
    body: "Words fall to the beat. Hit the matching arrow in time, keep your streak alive, and the vocabulary comes along for the ride.",
    color: "#ff6f61",
    screen: SCREENS.play,
  },
  {
    id: "master",
    title: "Master",
    body: "Travel the Americas one song at a time. All 50 cover things you’ll actually say, from food and family to the past tense.",
    color: "#3ccf7a",
    screen: SCREENS.master,
  },
] as const

// ── SONG CARDS ─────────────────────────────────────────────────────────────
// `genre` is optional and only shows when set. Fill in the rest with each song's style.
export const SONGS: { n: number; title: string; genre?: string; level: string; theme: string }[] = [
  { n: 1, title: "El Abecedario", genre: "Cumbia", level: "Starter", theme: "The alphabet" },
  { n: 19, title: "Estoy Feliz", level: "Starter", theme: "Feelings" },
  { n: 21, title: "Las Frutas", level: "Starter", theme: "Fruit" },
  { n: 6, title: "Mi Familia", level: "Starter", theme: "Family" },
  { n: 18, title: "Colores", level: "Starter", theme: "Colors" },
  { n: 10, title: "El Hábitat de los Animales", level: "Starter", theme: "Animals" },
  { n: 25, title: "Verbos AR", level: "Intermediate", theme: "Everyday verbs" },
  { n: 49, title: "El Subjuntivo", level: "Advanced", theme: "Wishes and doubts" },
]
