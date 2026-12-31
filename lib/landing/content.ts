/**
 * Everything you're likely to swap on the landing page lives in this file.
 */

// ── APP STORE LINK ─────────────────────────────────────────────────────────
// If this is ever empty, the buttons read "Coming soon" and aren't clickable.
export const APP_STORE_URL = "https://apps.apple.com/us/app/hablabeat/id6772297172"

// ── QR CODE ────────────────────────────────────────────────────────────────
// Points at the App Store link above. If that link changes, replace this image too.
export const QR_CODE_IMAGE = "/landing/qr.png"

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

// ── DANCE PAD ──────────────────────────────────────────────────────────────
export const DANCE = {
  title: "Dance it on your TV",
  body: "Got a dance pad? Put HablaBeat on the big screen and hit the arrows with your feet.",
  screen: { src: "/landing/screen-tv.webp", alt: "HablaBeat on a wide screen: the words frutilla and crujiente falling toward four arrows" },
  steps: [
    "Plug a USB dance pad into your computer.",
    "Connect your computer to the TV with an HDMI cable.",
    "Open hablabeat.com/play, pick a song and step to the beat.",
  ],
  note: "Works with pads your computer sees as a game controller or a keyboard.",
}

// ── SONG CARDS ─────────────────────────────────────────────────────────────
// `genre` is optional and only shows when set. Fill in the rest with each song's style.
export const SONGS: { n: number; title: string; genre?: string; level: string; theme: string }[] = [
  { n: 1, title: "El Abecedario", genre: "Cumbia", level: "Starter", theme: "The alphabet" },
  { n: 19, title: "Estoy Feliz", level: "Starter", theme: "Feelings" },
  { n: 21, title: "Las Frutas", level: "Starter", theme: "Fruit" },
  { n: 6, title: "Mi Familia", level: "Starter", theme: "Family" },
  { n: 18, title: "Los Colores", level: "Starter", theme: "Colors" },
  { n: 10, title: "El Hábitat de los Animales", level: "Starter", theme: "Animals" },
  { n: 25, title: "Verbos AR", level: "Intermediate", theme: "Everyday verbs" },
  { n: 49, title: "El Subjuntivo", level: "Advanced", theme: "Wishes and doubts" },
]
