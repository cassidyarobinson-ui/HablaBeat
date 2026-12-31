// The rhythms in DJ mode. All patterns and tunes are our own, built on each genre's traditional rhythm.
// Written for students: what it is, where it comes from, what to listen for and how people dance.

export type Place = { flag: string; country: string }
/** Recorded instruments: see public/audio/band and lib/band.ts */
export type Drum = "kick" | "snare" | "rim" | "clap" | "hat" | "openhat" | "cowbell" | "bongoHi" | "bongoLo" | "congaMute" | "congaOpen" | "congaLow" | "timbale" | "cabasa" | "maraca" | "guiroShort" | "guiroLong" | "clave" | "woodHi" | "woodLo" | "tomLow" | "tomMid" | "crash" | "tambourine" | "triangle"
export type Voice = "accordion" | "bandoneon" | "nylon" | "steel" | "piano" | "flute" | "trumpet" | "violin" | "strings" | "marimba" | "harp" | "sax" | "choir" | "upright" | "electric" | "synth"
export type Part = { voice: Voice; vol?: number; /** Up or down, in semitones. */ shift?: number }
export type Beat = {
  id: string; name: string; places: Place[]; bpm: number
  /** Steps in a beat: 4 for most, 3 for dances in 6/8. A bar is four beats. */
  per?: 3
  /** Patterns cover a bar, 16 or 12 steps: x is a hit, o a soft one, r the chord's fifth (bass only). */
  drums: Partial<Record<Drum, string>>
  /** Shared out evenly over four bars: the bass note, and the notes above it. */
  chords: { root: number; notes: number[] }[]
  bass: string
  /** A drum plays the low part in styles without a bass. */
  bassVoice: "electric" | "upright" | "congaLow" | "tomLow"
  /** Chords played together, long chords underneath, and chords picked one note at a time. */
  stab?: Part & { on: string }
  pad?: Part
  pick?: Part & { on: string; order?: number[] }
  /** Two-bar tunes, played in turn: a second one, and a break for the player's words, keep it from repeating. Drum styles have solos instead. */
  tunes: number[][]
  lead?: Part
  solo?: [low: Drum, high: Drum]
  /** Voices that answer the drums. */
  answer?: number[]
  learn: { origins: string; instruments: { name: string; what: string }[]; sound: string; dance: string }
}

const AR = { flag: "🇦🇷", country: "Argentina" }
const BO = { flag: "🇧🇴", country: "Bolivia" }
const CL = { flag: "🇨🇱", country: "Chile" }
const CO = { flag: "🇨🇴", country: "Colombia" }
const CR = { flag: "🇨🇷", country: "Costa Rica" }
const CU = { flag: "🇨🇺", country: "Cuba" }
const DR = { flag: "🇩🇴", country: "Dominican Republic" }
const EC = { flag: "🇪🇨", country: "Ecuador" }
const SV = { flag: "🇸🇻", country: "El Salvador" }
const GT = { flag: "🇬🇹", country: "Guatemala" }
const HN = { flag: "🇭🇳", country: "Honduras" }
const MX = { flag: "🇲🇽", country: "Mexico" }
const NI = { flag: "🇳🇮", country: "Nicaragua" }
const PA = { flag: "🇵🇦", country: "Panama" }
const PY = { flag: "🇵🇾", country: "Paraguay" }
const PE = { flag: "🇵🇪", country: "Peru" }
const PR = { flag: "🇵🇷", country: "Puerto Rico" }
const UY = { flag: "🇺🇾", country: "Uruguay" }
const VE = { flag: "🇻🇪", country: "Venezuela" }

const Am = { root: 33, notes: [57, 60, 64] }, Dm = { root: 38, notes: [57, 62, 65] }, E = { root: 28, notes: [56, 59, 64] }, E7 = { root: 28, notes: [56, 62, 64] }
const C = { root: 36, notes: [55, 60, 64] }, F = { root: 29, notes: [57, 60, 65] }, G = { root: 31, notes: [55, 59, 62] }, G7 = { root: 31, notes: [55, 59, 65] }
const _ = 0

export const BEATS: Beat[] = [
  { id: "cumbia", name: "Cumbia", places: [CO], bpm: 96,
    drums: { kick: "x.......x.......", tomMid: "......x.......x.", congaOpen: "....x..x....x..x", guiroLong: "x...x...x...x...", guiroShort: "..xx..xx..xx..xx", maraca: "..o...o...o...o.", cowbell: "o...o...o...o..." },
    chords: [Am, Am, E, Am], bass: "x.....r.x...r...", bassVoice: "electric", stab: { voice: "accordion", on: "..x...x...x...x.", vol: 0.7 }, pad: { voice: "nylon", vol: 0.5 },
    tunes: [[69, _, 72, _, 76, _, _, _, 72, _, 72, _, 69, _, _, _, 72, _, 71, _, 69, _, _, _, 64, _, 68, _, 69, _, _, _], [76, _, 76, _, 81, _, 76, _, 72, _, _, _, 72, _, 74, _, 72, _, 71, _, 72, _, 71, _, 69, _, _, _, _, _, _, _]], lead: { voice: "flute", vol: 1.1 },
    learn: {
      origins: "Cumbia was born on Colombia's Caribbean coast. It mixes three cultures: African drums, Indigenous flutes, and Spanish words and clothing. Later it traveled all over Latin America, and many countries now have their own style.",
      instruments: [{ name: "la gaita", what: "a long Indigenous flute" }, { name: "el tambor alegre", what: "the \"happy drum\", which plays the lively parts" }, { name: "la tambora", what: "a big drum with a deep sound" }, { name: "las maracas", what: "shakers" }, { name: "la guacharaca", what: "a ridged stick you scrape" }, { name: "el acordeón", what: "the accordion, added later" }],
      sound: "Listen for the scraping sound: one long, two short, over and over, a bit like a trotting horse. The beat is steady and medium speed, so it's easy to clap along.",
      dance: "Couples dance in a circle without touching. Traditionally the woman holds up her wide skirt and a bundle of candles, and the man dances around her with his hat. The feet take small steps, close to the ground.",
    } },
  { id: "bachata", name: "Bachata", places: [DR], bpm: 124,
    drums: { kick: "o.......o.......", bongoHi: "x.o.x.o.x.o.x.o.", bongoLo: "............x..x", cabasa: "x.oox.oox.oox.oo", rim: "............o..." },
    chords: [Am, F, G, E], bass: "x.....r.x...r...", bassVoice: "electric", pick: { voice: "steel", on: "x.x.x.x.x.x.x.x.", order: [0, 1, 2, 3, 2, 1, 2, 1], vol: 0.85 },
    tunes: [[76, _, _, _, 72, _, 72, _, _, _, 74, _, 76, _, _, _, 72, _, _, _, 69, _, 69, _, _, _, _, _, _, _, _, _], [81, _, 79, _, 76, _, 76, _, _, _, 74, _, 72, _, 74, _, 72, _, _, _, 77, _, 72, _, 69, _, 69, _, _, _, _, _]], lead: { voice: "steel", vol: 1.2 },
    learn: {
      origins: "Bachata began in the Dominican Republic in the early 1960s, in the countryside and in working families' neighborhoods. Its fans kept playing it for years before it became famous. Today it is loved all over the world.",
      instruments: [{ name: "el requinto", what: "the lead guitar, which plays the melody" }, { name: "la segunda", what: "the rhythm guitar" }, { name: "el bajo", what: "the bass" }, { name: "el bongó", what: "a pair of small drums" }, { name: "la güira", what: "a metal tube you scrape" }],
      sound: "Listen for bright, quick guitar notes that seem to answer the singer. Count 1, 2, 3, 4: the fourth beat has a special accent. The songs are often about love and missing someone.",
      dance: "Partners take three steps to one side and tap on the fourth beat, often with a little hip movement. Then they go back the other way: 1, 2, 3, tap!",
    } },
  { id: "bomba", name: "Bomba", places: [PR], bpm: 96,
    drums: { woodLo: "x.xx.xx.x.xx.xx.", maraca: "x...x...x...x...", congaMute: "...x.......x....", congaOpen: "......o.......o." },
    chords: [Am, Am, Am, Am], bass: "x.....x.x.....r.", bassVoice: "congaLow",
    tunes: [[60, _, _, 64, _, _, 60, _, 64, _, 64, _, _, _, 60, _, _, _, 64, 64, _, 64, _, _, 60, _, 64, _, 64, 64, 60, _], [64, _, 64, 64, _, 60, _, _, 64, 64, _, 60, _, _, _, _, 64, 64, 64, _, 60, _, 64, _, _, 60, _, 60, 64, _, _, _]], solo: ["congaOpen", "bongoHi"], answer: [76, _, 76, _, 72, _, 74, _, 76, _, _, _, 72, _, _, _, 74, _, 74, _, 71, _, 72, _, 69, _, _, _, _, _, _, _],
    learn: {
      origins: "Bomba is one of Puerto Rico's oldest kinds of music, and it was created by Afro-Puerto Rican communities. For hundreds of years, people have gathered around the drums to share news, stand up for freedom and celebrate together. Families in towns like Loíza still teach it to their children today.",
      instruments: [{ name: "el buleador", what: "the low barrel drum, which keeps the beat" }, { name: "el subidor", what: "the high barrel drum, also called the primo, which follows the dancer" }, { name: "el cuá", what: "two sticks tapped on wood" }, { name: "la maraca", what: "one big shaker" }],
      sound: "It's almost all drums and voices. One singer calls out a line and the group answers. Listen for the steady low drum, with the high drum playing surprises on top.",
      dance: "In bomba the dancer leads the drummer! The dancer steps up, greets the drum and makes quick moves called piquetes. The drummer has to match every move with a sound, like a conversation.",
    } },
  { id: "son", name: "Son Cubano", places: [CU], bpm: 84,
    drums: { clave: "x..x..x...x.x...", bongoHi: "x.o.x.o.x.o.x...", bongoLo: "............x.x.", maraca: "xoxoxoxoxoxoxoxo", guiroShort: "o...o...o...o..." },
    chords: [C, F, G7, C], bass: "x.....r.....x...", bassVoice: "upright", pick: { voice: "steel", on: "..x.xx.x..x.xx.x", order: [2, 1, 0, 1, 2, 3], vol: 0.9 }, stab: { voice: "nylon", on: "....x..x....x..x", vol: 0.6 },
    tunes: [[_, _, 79, _, _, 76, _, _, 79, _, 76, _, 72, _, _, _, _, _, 74, _, _, 77, _, _, 77, _, 74, _, 72, _, _, _], [72, _, 74, 76, _, _, 79, _, _, _, 76, _, _, _, _, _, 77, _, 76, 74, _, _, 71, _, _, _, 72, _, _, _, _, _]], lead: { voice: "trumpet", vol: 0.8 },
    learn: {
      origins: "Son began in the mountains of eastern Cuba in the late 1800s. It joined Spanish guitars and poetry with African drums and rhythms. Son is like a grandparent of salsa.",
      instruments: [{ name: "el tres", what: "a Cuban guitar with three pairs of strings" }, { name: "las claves", what: "two wooden sticks that keep everyone together" }, { name: "el bongó", what: "a pair of small drums" }, { name: "las maracas", what: "shakers" }, { name: "el contrabajo", what: "the big upright bass" }],
      sound: "Listen for the wooden sticks. They play five taps, three and then two. This pattern is called la clave, and everything else fits around it. Near the end, the singer and the chorus take turns.",
      dance: "Couples dance close together, smoothly and with elegance. They often take their steps between the strong beats instead of right on them.",
    } },
  { id: "tango", name: "Tango", places: [AR, UY], bpm: 118,
    drums: { woodLo: "o...o...o...o..." },
    chords: [Am, Dm, E7, Am], bass: "x...x...x...x...", bassVoice: "upright", stab: { voice: "piano", on: "x...x...x...x.x.", vol: 0.9 }, pad: { voice: "strings", vol: 0.5 },
    tunes: [[76, _, _, 75, 76, _, 77, _, 76, _, _, _, 72, _, _, _, 74, _, _, 73, 74, _, 76, _, 74, _, _, _, 69, _, _, _], [81, _, 81, _, _, _, 83, _, 81, _, _, _, 76, _, _, _, 77, _, 76, _, 74, _, 72, _, 69, _, 72, _, 69, _, _, _]], lead: { voice: "bandoneon", vol: 1.15 },
    learn: {
      origins: "Tango grew up in the late 1800s in Buenos Aires, Argentina, and Montevideo, Uruguay, two port cities across the river from each other. African, European immigrant and local traditions met in their neighborhoods and made something new.",
      instruments: [{ name: "el bandoneón", what: "a squeezebox with buttons, the voice of tango" }, { name: "el violín", what: "the violin" }, { name: "el piano", what: "the piano" }, { name: "el contrabajo", what: "the big upright bass" }, { name: "la guitarra", what: "the guitar, in the early days" }],
      sound: "Tango sounds dramatic, with strong, short beats and sudden changes from loud to soft. Most tango bands have no drums: the piano and bass keep time. The light taps here are just to help you follow.",
      dance: "Partners hold each other in a close embrace and walk together. One leads and the other follows, with pauses, turns and fancy leg moves. Good dancers listen closely and make it up as they go.",
    } },
  { id: "salsa", name: "Salsa", places: [CU, PR], bpm: 94,
    drums: { clave: "..x.x...x..x..x.", congaMute: "..x.......x.....", congaOpen: "......xx......xx", cowbell: "x...x...x...x...", timbale: "o.o.oo.oo.o.oo.o", maraca: "x.x.x.x.x.x.x.x.", kick: "...o..o....o..o." },
    chords: [Am, Dm, E7, Dm], bass: "...x..r....x..x.", bassVoice: "upright", pick: { voice: "piano", on: "x.xx.x.x.x.x.x.x", order: [3, 0, 2, 1, 3, 1, 2, 0], vol: 1.1 },
    tunes: [[_, _, _, _, 76, _, 76, _, _, 77, _, 76, _, _, 74, _, _, _, _, _, 74, _, 74, _, _, 76, _, 74, _, _, 72, _], [81, _, _, 81, _, _, 79, _, 76, _, _, _, _, _, _, _, 81, _, _, 80, _, _, 77, _, 74, _, _, _, _, _, _, _]], lead: { voice: "trumpet", vol: 1 },
    learn: {
      origins: "Salsa grew from Cuban music like son and mambo, mixed with Puerto Rican music and jazz. It took off in New York City in the 1960s and 70s, where many Puerto Rican and Cuban musicians lived. The word salsa means \"sauce\"!",
      instruments: [{ name: "las congas", what: "tall drums played with the hands" }, { name: "los timbales", what: "metal drums played with sticks" }, { name: "la campana", what: "the cowbell" }, { name: "el piano", what: "the piano, which plays a repeating pattern" }, { name: "las trompetas", what: "trumpets, along with trombones" }, { name: "las claves", what: "two wooden sticks" }],
      sound: "Salsa is fast and has many layers. Every instrument plays its own rhythm, and they fit together like a puzzle. The clave, five taps, holds it all in place.",
      dance: "Partners step forward and back, with three quick steps and a pause: 1, 2, 3, pause, 5, 6, 7, pause. There are lots of spins, and dancers can add their own style.",
    } },
  { id: "merengue", name: "Merengue", places: [DR], bpm: 140,
    drums: { kick: "x...x...x...x...", tomLow: "x...........x.x.", congaMute: "....x.......xxxx", congaOpen: "..o...o...o.....", cabasa: "x.oox.oox.oox.oo" },
    chords: [C, G7, G7, C], bass: "x...r...x...r...", bassVoice: "electric", stab: { voice: "piano", on: "..x..x..x..x..x.", vol: 0.8 },
    tunes: [[79, _, 76, _, 79, _, 81, _, 79, _, 76, _, 72, _, _, _, 77, _, 74, _, 77, _, 79, _, 77, _, 74, _, 71, _, _, _], [76, 77, 79, _, 76, 77, 79, _, 84, _, 79, _, 76, _, _, _, 74, 76, 77, _, 74, 76, 77, _, 83, _, 79, _, 74, _, _, _]], lead: { voice: "accordion", vol: 1 },
    learn: {
      origins: "Merengue comes from the Dominican Republic, where it began in the 1800s. It is the country's national music and dance. The oldest style, merengue típico, is still played at parties in the countryside.",
      instruments: [{ name: "la tambora", what: "a two-sided drum, played with a stick and a hand" }, { name: "la güira", what: "a metal tube you scrape" }, { name: "el acordeón", what: "the accordion" }, { name: "el saxofón", what: "the saxophone, in big bands" }],
      sound: "It's fast and cheerful, with a strong beat like marching: 1, 2, 1, 2. Those three instruments, the tambora, güira and accordion, stand for African, Indigenous and European roots.",
      dance: "This is one of the easiest dances to learn. Partners march in place, moving their hips from side to side, one step for every beat. Then they turn slowly together.",
    } },
  { id: "reggaeton", name: "Reggaetón", places: [PR, PA], bpm: 94,
    drums: { kick: "x...x...x...x...", snare: "...x..x....x..x.", rim: "...x..x....x..x.", hat: "o.o.o.o.o.o.o.o.", openhat: "..............o." },
    chords: [Am, F, C, G], bass: "x..x..x.x..x..x.", bassVoice: "electric", stab: { voice: "synth", on: "..x...x...x...x.", vol: 0.6 }, pad: { voice: "strings", vol: 0.45 },
    tunes: [[76, _, _, 74, _, _, 72, _, _, _, 69, _, 72, _, _, _, 77, _, _, 76, _, _, 72, _, _, _, 69, _, _, _, _, _], [72, _, _, 76, _, _, 79, _, _, _, 76, _, _, _, _, _, 72, _, _, 79, _, _, 74, _, _, _, 71, _, _, _, _, _]], lead: { voice: "nylon", vol: 1.2 },
    learn: {
      origins: "In the 1980s, Afro-Panamanian singers, many with family from Jamaica and other islands, began making reggae in Spanish. In the 1990s, young artists in Puerto Rico mixed it with hip-hop and created reggaetón.",
      instruments: [{ name: "la caja de ritmos", what: "the drum machine" }, { name: "el sintetizador", what: "the synthesizer" }, { name: "el bajo", what: "the bass" }, { name: "la voz", what: "the voice, both singing and rapping" }],
      sound: "Listen for \"boom-ch-boom-chick\". That beat is called dembow, and it repeats through almost every reggaetón song. The words are half sung and half rapped.",
      dance: "It's freestyle! People dance alone or in groups, bending their knees and moving to the dembow beat. Dance crews make up routines with sharp moves.",
    } },
  { id: "punta", name: "Punta", places: [HN, GT], bpm: 116,
    drums: { maraca: "x.x.x.x.x.x.x.x.", woodHi: "o..o..o.o..o..o.", congaMute: "....x.......x...", clap: "........o......." },
    chords: [Am, Am, Am, Am], bass: "x..xx.r.x..xx.r.", bassVoice: "congaLow",
    tunes: [[64, _, 64, 60, _, 64, _, _, 60, _, 64, _, 64, _, _, _, 64, 64, _, 64, _, _, 60, 60, _, 64, _, 64, _, 60, _, _], [60, _, 64, 64, 60, _, 64, _, 64, _, 60, _, 64, 64, 64, _, 60, _, _, 64, _, 64, 60, _, 64, _, _, _, 64, _, 60, _]], solo: ["congaOpen", "bongoHi"], answer: [76, _, 76, _, 72, _, 74, _, 76, _, _, _, 72, _, _, _, 74, _, 74, _, 71, _, 72, _, 69, _, _, _, _, _, _, _],
    learn: {
      origins: "Punta is the music of the Garifuna people, who have African and Indigenous Caribbean ancestors. They came from the island of Saint Vincent, and since 1797 they have lived along the coasts of Honduras, Guatemala, Belize and Nicaragua. They sing in their own language, Garifuna.",
      instruments: [{ name: "la segunda", what: "the low drum, which keeps the beat" }, { name: "la primera", what: "the high drum, which follows the dancers" }, { name: "las maracas", what: "shakers made from gourds" }, { name: "el caracol", what: "a seashell blown like a horn" }, { name: "los caparazones de tortuga", what: "turtle shells tapped with sticks" }],
      sound: "It's fast, with drums rolling all the time. One person sings a line and everyone answers. The words often tell stories about families and history.",
      dance: "The feet shuffle quickly while the hips move fast and the top of the body stays almost still. Two people dance in the middle of a circle, and then new dancers take a turn.",
    } },
  { id: "candombe", name: "Candombe", places: [UY], bpm: 108,
    drums: { woodHi: "x..x..x...x.x...", bongoHi: ".xox.xox.xox.xox" },
    chords: [Am, Am, Am, Am], bass: "x..x....r.x.x...", bassVoice: "tomLow",
    tunes: [[_, _, 60, _, 62, 62, _, 62, _, _, 60, _, 62, _, 62, _, _, 62, _, 62, _, _, 60, _, 62, 62, _, _, 60, _, 62, _], [62, _, _, 62, _, 62, 62, _, 60, _, 62, _, _, 62, _, _, 62, 62, _, 60, _, 62, _, 62, _, _, 60, _, 62, 62, 62, _]], solo: ["congaLow", "congaOpen"],
    learn: {
      origins: "Candombe comes from Uruguay's Afro-Uruguayan community. Families with roots in many parts of Africa gathered in Montevideo to drum, sing and dance together. They kept their traditions strong, even through the years of slavery, and passed them down to their children. Today the whole country celebrates candombe, and UNESCO honors it as a treasure of world culture.",
      instruments: [{ name: "el chico", what: "the small, high drum, which never stops" }, { name: "el repique", what: "the middle drum, which plays surprises" }, { name: "el piano", what: "the big, low drum (not a keyboard!)" }, { name: "la madera", what: "tapping the wooden side of the drum with a stick" }],
      sound: "Three drums talk to each other: high, middle and low. Each one plays its own part, and together they sound like one big heartbeat. Before playing, drummers warm the drums by a fire to tune them.",
      dance: "On Sundays and holidays, groups of drummers walk through the streets in parades called llamadas, and neighbors dance behind them. At Carnival, dancers dress as old characters, like the wise grandmother and the healer.",
    } },
  { id: "huayno", name: "Huayno", places: [PE, BO], bpm: 104,
    drums: { tomLow: "x.......x.......", tomMid: "......x.......x.", maraca: "x.oox.oox.oox.oo" },
    chords: [Am, Am, C, Am], bass: "x.......r.......", bassVoice: "upright", pick: { voice: "steel", on: "x.xxx.xxx.xxx.xx", order: [0, 2, 1, 3, 2, 1], shift: 12, vol: 0.7 }, pad: { voice: "nylon", vol: 0.6 },
    tunes: [[69, _, 72, 74, 76, _, _, _, 81, _, 76, 74, 72, _, _, _, 76, _, 76, 74, 72, _, 69, _, 64, _, 69, _, 69, _, _, _], [81, _, 79, 76, 81, _, _, _, 76, _, 74, 72, 76, _, _, _, 76, _, 74, 72, 69, _, 72, _, 69, _, 67, _, 69, _, _, _]], lead: { voice: "flute", vol: 1.25 },
    learn: {
      origins: "Huayno comes from the Andes mountains, and it's very old. It has Quechua and Aymara roots from before the Spanish arrived, with guitars and harps added later. You'll hear it at village festivals in Peru and Bolivia.",
      instruments: [{ name: "la quena", what: "a flute made from cane" }, { name: "la zampoña", what: "panpipes" }, { name: "el charango", what: "a small guitar with ten strings" }, { name: "el arpa", what: "the harp" }, { name: "el bombo", what: "a big drum" }],
      sound: "Listen for one long and two short: \"loong, short-short\". The tunes often use only five notes, so they can sound happy and sad at the same time.",
      dance: "Couples stamp lightly and turn, sometimes holding hands or waving a handkerchief. At festivals, whole groups join hands and dance through the streets.",
    } },
  { id: "norteno", name: "Norteño", places: [MX], bpm: 112,
    drums: { kick: "x.......x.......", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x.", rim: "..............o." },
    chords: [C, G7, G7, C], bass: "x.......r.......", bassVoice: "electric", stab: { voice: "steel", on: "....x..o....x..o", vol: 1 },
    tunes: [[76, _, 77, _, 79, _, 79, _, 84, _, 79, _, 76, _, _, _, 74, _, 76, _, 77, _, 77, _, 79, _, 77, _, 74, _, _, _], [84, _, 83, 81, 79, _, 76, _, 79, _, _, _, 72, _, _, _, 83, _, 81, 79, 77, _, 74, _, 77, _, _, _, 71, _, _, _]], lead: { voice: "accordion", vol: 1.1 },
    learn: {
      origins: "Norteño means \"northern\". In the 1800s, immigrants from Germany, Poland and the Czech lands brought the accordion and the polka to northern Mexico and Texas. Mexican musicians mixed them with their own songs, called corridos, which tell stories.",
      instruments: [{ name: "el acordeón", what: "the accordion, the star of the show" }, { name: "el bajo sexto", what: "a deep guitar with twelve strings" }, { name: "el bajo", what: "the bass" }, { name: "la tarola", what: "the snare drum" }],
      sound: "Listen for \"oom-pah, oom-pah\": a low note and then a high chord. The accordion plays quick, bright melodies between the singer's lines.",
      dance: "Couples polka around the floor with quick, bouncy steps. Many dancers wear boots and cowboy hats, and stamp their feet in a style called zapateado.",
    } },
  { id: "songt", name: "Son guatemalteco", places: [GT], bpm: 104, per: 3,
    drums: { woodLo: "o.....o.....", maraca: "x.ox.ox.ox.o", tomLow: "x.....x....." },
    chords: [C, C, F, C, G7, G7, C, C], bass: "x..r..x..r..", bassVoice: "upright", stab: { voice: "marimba", on: "..x.x...x.x.", vol: 1 }, pad: { voice: "nylon", vol: 0.4 },
    tunes: [[72, _, 76, 79, _, 76, 72, _, 76, 79, _, _, 77, _, 76, 77, _, 81, 79, _, 77, 76, _, _], [84, _, 83, 84, _, 79, 76, _, 79, 84, _, _, 81, _, 77, 81, _, 84, 83, 81, _, 79, _, _]], lead: { voice: "marimba", vol: 1.5 },
    learn: {
      origins: "Son guatemalteco, also called son chapín, is Guatemala's national dance. It grew from Maya and Spanish traditions, and it's played on the marimba, the country's national instrument. Guatemala even has a Marimba Day, on February 20!",
      instruments: [{ name: "la marimba", what: "wooden keys played with soft mallets, often by several people at once" }, { name: "el contrabajo", what: "the big upright bass" }, { name: "la batería", what: "drums, in bigger bands" }, { name: "la guitarra", what: "the guitar, in some groups" }],
      sound: "It sways in groups of three: ONE-two-three, FOUR-five-six. Listen for the warm wooden notes rolling up and down like water.",
      dance: "Couples dance near each other without touching. They stamp their feet to the beat, which is called zapateado, and the women swing their wide, colorful skirts.",
    } },
  { id: "xuc", name: "Xuc", places: [SV], bpm: 116,
    drums: { kick: "x...x...x...x...", snare: "....x..o....x.oo", guiroShort: "x.x.x.x.x.x.x.x.", tomMid: "..x...x...x...x.", cowbell: "x.......x......." },
    chords: [C, F, G7, C], bass: "x...r...x...r...", bassVoice: "upright", stab: { voice: "marimba", on: "..x...x...x...x.", vol: 0.9 }, pick: { voice: "trumpet", on: "......x.......x.", order: [2, 1], vol: 0.6 },
    tunes: [[79, _, 76, _, 72, _, 76, _, 79, _, 79, _, 76, _, _, _, 81, _, 77, _, 72, _, 77, _, 81, _, 81, _, 77, _, _, _], [84, _, _, 79, 76, _, 79, _, 84, _, 83, _, 79, _, _, _, 81, _, _, 77, 72, _, 77, _, 81, _, 79, _, 77, _, _, _]], lead: { voice: "sax", vol: 1 },
    learn: {
      origins: "Xuc (say \"sook\") was invented by one man! In 1942, the composer Francisco \"Paquito\" Palaviccini wrote the first xuc for a sugarcane festival in the town of Cojutepeque. Today it is a proud symbol of El Salvador.",
      instruments: [{ name: "el sacabuche", what: "a folk instrument that goes \"xuc, xuc\" and gave the music its name" }, { name: "la marimba", what: "wooden keys played with mallets" }, { name: "el saxofón", what: "the saxophone" }, { name: "la trompeta", what: "the trumpet" }, { name: "los tambores", what: "the drums" }],
      sound: "It's bright and bouncy, with two quick beats: 1, 2, 1, 2. Listen for the scratchy \"xuc, xuc\" that keeps going underneath the band.",
      dance: "Dancers bend a little and swing from side to side, taking small steps with their hands behind their backs or on their skirts. Folk dance groups often perform it at school and town festivals.",
    } },
  { id: "palo", name: "Palo de Mayo", places: [NI], bpm: 124,
    drums: { kick: "x.......x.......", snare: "....x.......x..x", congaOpen: "x..x..x.x..x..x.", congaMute: "..x..x....x..x..", cowbell: "x.xx.x.xx.xx.x.x", cabasa: "x.x.x.x.x.x.x.x." },
    chords: [C, F, G, C], bass: "x..x..r.x..x..r.", bassVoice: "electric", stab: { voice: "steel", on: "..x...x...x...x.", vol: 0.9 }, pick: { voice: "nylon", on: "x..x..x...x.x...", order: [2, 1, 0, 1, 3], vol: 0.8 },
    tunes: [[76, _, _, 76, _, _, 79, _, 76, _, 72, _, _, _, 72, _, 77, _, _, 77, _, _, 81, _, 77, _, 72, _, _, _, _, _], [84, _, 84, _, 79, _, 79, _, 76, _, 79, _, _, _, _, _, 81, _, 81, _, 77, _, 77, _, 72, _, 77, _, _, _, _, _]], lead: { voice: "trumpet", vol: 0.9 },
    learn: {
      origins: "Palo de Mayo comes from the Creole community of Bluefields, on Nicaragua's Caribbean coast. Every May, Afro-Nicaraguan families celebrate the rain, new plants and new life around a tall pole or tree covered in ribbons and fruit. The party lasts all month!",
      instruments: [{ name: "la batería", what: "the drums" }, { name: "la quijada", what: "a donkey's jawbone that rattles, used in the oldest style" }, { name: "la guitarra", what: "the guitar" }, { name: "el bajo", what: "the bass" }, { name: "la trompeta", what: "the trumpet, in modern bands" }],
      sound: "It's fast and sunny, with island rhythms like Jamaica's mento and calypso. Listen for the guitar on the offbeats, in between the strong beats.",
      dance: "In the traditional dance, people circle the pole and weave long ribbons around it. At the parades, dancers move quickly from side to side with lots of energy.",
    } },
  { id: "punto", name: "Punto guanacasteco", places: [CR], bpm: 96, per: 3,
    drums: { tomLow: "x.....x.....", rim: "..o.o...o.o.", maraca: "x.xx.xx.xx.x" },
    chords: [C, G7, G7, C, C, G7, G7, C], bass: "x.x.x.x..r..", bassVoice: "upright", stab: { voice: "nylon", on: "x..x..x.x.x.", vol: 1.1 },
    tunes: [[79, _, 76, 72, _, 76, 79, _, 77, 74, _, _, 77, _, 74, 71, _, 74, 76, _, 74, 72, _, _], [84, _, 84, 79, _, 76, 83, _, 81, 79, _, _, 77, _, 79, 83, _, 79, 84, _, _, 84, _, _]], lead: { voice: "marimba", vol: 1.6 },
    learn: {
      origins: "This dance comes from Guanacaste, in the sunny northwest of Costa Rica. It has been the country's national dance since 1944. The famous tune was written around 1900 by Leandro Cabalceta Brau. People say he composed it during a short stay in jail!",
      instruments: [{ name: "la marimba", what: "wooden keys played with mallets, a national symbol" }, { name: "la guitarra", what: "the guitar" }, { name: "el quijongo", what: "a bow with one string and a gourd, a very old local instrument" }, { name: "los tambores", what: "the drums" }],
      sound: "It sways in groups of three, and then the beat seems to shift. Now and then the music stops, someone shouts \"¡Bomba!\" and tells a funny rhyme, and everyone cheers.",
      dance: "Couples act out a story of falling in love, with heel-and-toe steps. The women swirl their huge skirts and the men wave scarves or hats.",
    } },
  { id: "tamborito", name: "Tamborito", places: [PA], bpm: 104,
    drums: { congaLow: "x.....x...x.....", tomMid: "..x.....x.....x.", rim: "x.xx.xx.x.xx.xx.", clap: "....x.......x..." },
    chords: [Am, Am, Am, Am], bass: "x.....x.x...r...", bassVoice: "tomLow",
    tunes: [[64, _, _, 64, 64, _, 60, _, 64, _, 64, _, 60, _, _, _, 64, 64, _, 64, _, 60, _, 64, _, 64, 64, _, 60, _, _, _], [60, _, 64, _, 64, 64, _, 64, _, 60, _, 64, _, _, _, _, 64, _, 64, 64, _, 64, _, 60, 64, 64, _, 64, _, _, 60, _]], solo: ["congaOpen", "bongoHi"], answer: [69, _, 72, _, 76, _, _, _, 76, _, 74, _, 72, _, _, _, 74, _, 72, _, 71, _, 72, _, 69, _, _, _, _, _, _, _],
    learn: {
      origins: "Tamborito means \"little drum\", and it is Panama's national song and dance. It brings together African, Spanish and Indigenous traditions. It's a big part of Carnival, especially in the town of Las Tablas.",
      instruments: [{ name: "la caja", what: "a short, wide drum that marks the beat" }, { name: "el pujador", what: "the drum with the low, soft voice" }, { name: "el repicador", what: "the high drum that \"talks\" to the dancers" }, { name: "las palmas", what: "hand clapping" }, { name: "la cantalante", what: "the lead singer, usually a woman" }],
      sound: "It's all drums, clapping and voices. The cantalante sings a line and the whole circle answers her. Listen for the high drum calling out over the others.",
      dance: "Everyone makes a circle, and couples take turns in the middle. They walk up and greet the drums, then turn around each other without touching. Many women wear the pollera, Panama's beautiful embroidered dress.",
    } },
  { id: "joropo", name: "Joropo", places: [VE], bpm: 112, per: 3,
    drums: { maraca: "xoxxoxxoxxox", cabasa: "o.xo.xo.xo.x", rim: "..x..x..x..x" },
    chords: [Am, Am, Dm, Dm, E7, E7, Am, Am], bass: "x...x.x...x.", bassVoice: "upright", stab: { voice: "nylon", on: "x.xx.xx.xx.x", vol: 0.75 }, pick: { voice: "harp", on: "xxxxxxxxxxxx", order: [0, 1, 2, 3, 2, 1], vol: 0.95 },
    tunes: [[81, _, 76, _, 72, _, 76, _, 81, _, 84, _, 81, _, 77, _, 74, _, 77, _, 81, _, _, _], [84, 83, 81, _, 76, _, 81, _, 84, _, _, _, 86, 84, 81, _, 77, _, 81, _, 86, _, _, _]], lead: { voice: "harp", vol: 1.5 },
    learn: {
      origins: "Joropo is the national music and dance of Venezuela. It was born from the meeting of Indigenous, African and European traditions, and people on the plains, called los Llanos, are famous for it. In 2025, UNESCO named it a treasure of world culture.",
      instruments: [{ name: "el arpa", what: "the harp, which plays the melody" }, { name: "el cuatro", what: "a small guitar with four strings" }, { name: "las maracas", what: "shakers, played very fast" }, { name: "el violín", what: "the violin, in some regions" }, { name: "el bajo", what: "the bass" }],
      sound: "It's fast, and everything seems to gallop like a horse across the plains. Try counting to 3, and then try counting to 2: both fit!",
      dance: "Couples hold hands and spin like a waltz. Then the men stamp quick rhythms with their feet, called zapateo, while the women brush the floor with light steps.",
    } },
  { id: "sanjuanito", name: "Sanjuanito", places: [EC], bpm: 106,
    drums: { tomLow: "x...x.x.x...x.x.", tomMid: "..o.......o.....", maraca: "x.x.x.x.x.x.x.x.", rim: "....x.......x..." },
    chords: [Am, C, Am, Am], bass: "x...r...x...r...", bassVoice: "upright", stab: { voice: "nylon", on: "x.xxx.x.x.xxx.x.", vol: 0.9 }, pad: { voice: "strings", vol: 0.35 }, pick: { voice: "violin", on: "x...x.x.x...x...", order: [2, 3, 2, 1, 2], vol: 0.5 },
    tunes: [[69, _, 69, 72, 76, _, 76, _, 72, _, 72, _, 69, _, _, _, 67, _, 67, 72, 76, _, 74, _, 72, _, 67, _, 67, _, _, _], [81, _, 81, 79, 76, _, 76, _, 81, _, 76, _, 72, _, _, _, 79, _, 79, 76, 72, _, 74, _, 76, _, 72, _, 72, _, _, _]], lead: { voice: "flute", vol: 1.3 },
    learn: {
      origins: "Sanjuanito comes from the Andes mountains in the north of Ecuador. The Kichwa people of Otavalo, in Imbabura province, are famous for it. Its name comes from San Juan, because people dance it at the big festivals in June.",
      instruments: [{ name: "el rondador", what: "Ecuador's own panpipes" }, { name: "la quena", what: "a flute made from cane" }, { name: "el violín", what: "the violin" }, { name: "la guitarra", what: "the guitar" }, { name: "el bombo", what: "a big drum" }],
      sound: "The tune sounds a little sad, but the beat is happy and quick: 1, 2, 1, 2. The same melody comes back again and again, so it's easy to hum.",
      dance: "People make a big circle and step to the beat, going around one way and then the other. At the festivals, groups dance from house to house.",
    } },
  { id: "caporales", name: "Caporales", places: [BO], bpm: 100,
    drums: { kick: "x.....x.x.......", tomLow: "x...x...x...x...", snare: "....x..o....x.oo", tambourine: "x...x.x.x...x.x." },
    chords: [Am, F, G, C], bass: "x.....x.r...x...", bassVoice: "electric", stab: { voice: "steel", on: "x..xx.x.x..xx.x.", vol: 0.9 }, pad: { voice: "strings", vol: 0.5 },
    tunes: [[76, _, _, 76, 72, _, 72, _, 76, _, _, _, 69, _, _, _, 77, _, _, 77, 77, _, 74, _, 72, _, _, _, _, _, _, _], [81, _, _, 81, 76, _, 76, _, 72, _, 76, _, _, _, _, _, 81, _, _, 79, 77, _, 76, _, 77, _, _, _, _, _, _, _]], lead: { voice: "flute", vol: 1.3 },
    learn: {
      origins: "Caporales was first danced in La Paz, Bolivia, in 1969. The Estrada Pacheco brothers created it, inspired by saya, the music and dance of the Afro-Bolivian community. It's now one of the stars of the Carnival of Oruro.",
      instruments: [{ name: "los cascabeles", what: "bells on the dancers' boots" }, { name: "el bombo", what: "a big drum" }, { name: "los platillos", what: "the cymbals" }, { name: "las trompetas", what: "trumpets, in the marching bands" }, { name: "el charango", what: "a small guitar with ten strings" }],
      sound: "It's powerful, like a parade. Listen for the bells: the dancers' boots are part of the music, and they ring on every jump.",
      dance: "Groups dance in rows with big kicks, jumps and stamps. The men wear tall boots covered in bells, and the women spin in short, sparkly skirts.",
    } },
  { id: "polca", name: "Polca paraguaya", places: [PY], bpm: 108, per: 3,
    drums: { cabasa: "x.xx.xx.xx.x", rim: "..o..o..o..o" },
    chords: [C, C, G7, G7, G7, G7, C, C], bass: "x.x.x.x.x.x.", bassVoice: "upright", stab: { voice: "steel", on: "x..x.xx..x.x", vol: 1 }, pick: { voice: "harp", on: "x.xx.xx.xx.x", order: [0, 2, 1, 3], vol: 0.8 },
    tunes: [[84, _, 79, 76, _, 79, 84, _, 79, 76, _, _, 83, _, 79, 77, _, 74, 77, _, 79, 83, _, _], [76, 77, 79, 84, _, 84, 83, 84, _, 79, _, _, 74, 77, 79, 83, _, 83, 81, 83, _, 79, _, _]], lead: { voice: "harp", vol: 1.6 },
    learn: {
      origins: "Paraguay borrowed the name polka from Europe in the 1800s, but made its own music. Many songs are sung in Guaraní, an Indigenous language that most Paraguayans speak. Paraguay celebrates its polca every September 15.",
      instruments: [{ name: "el arpa paraguaya", what: "a light harp, the country's most loved instrument" }, { name: "la guitarra", what: "the guitar" }, { name: "el acordeón", what: "the accordion" }, { name: "el contrabajo", what: "the big upright bass" }],
      sound: "The harp sparkles on top while the bass plays a different count underneath: the tune goes in 2 and the bass goes in 3. That mix makes it bounce.",
      dance: "Couples step and turn quickly. In the famous danza de la botella, a dancer balances a bottle on her head, or even a whole tower of them!",
    } },
  { id: "cueca", name: "Cueca", places: [CL], bpm: 92, per: 3,
    drums: { tambourine: "x.ox.ox.ox.o", clap: "x.x.x.x..x..", tomLow: "x.....x....." },
    chords: [C, C, G7, G7, G7, G7, C, C], bass: "x..r..x.x.x.", bassVoice: "upright", stab: { voice: "nylon", on: "x.xxxxx.xxxx", vol: 0.9 }, pick: { voice: "harp", on: "x..x..x.x.x.", order: [0, 2, 1, 2, 3], vol: 0.6 },
    tunes: [[79, _, 79, 79, _, 76, 84, _, 83, 79, _, _, 77, _, 77, 77, _, 74, 83, _, 81, 79, _, _], [76, _, 79, 84, _, 84, 84, _, 83, 79, _, _, 83, _, 81, 79, _, 77, 74, _, 77, 79, _, _]], lead: { voice: "accordion", vol: 1 },
    learn: {
      origins: "Cueca is Chile's national dance. It has Spanish, African and Indigenous roots, and people have danced it there for about 200 years. You'll see it everywhere on September 18, when Chile celebrates its independence.",
      instruments: [{ name: "la guitarra", what: "the guitar" }, { name: "el arpa", what: "the harp" }, { name: "el pandero", what: "the tambourine" }, { name: "el acordeón", what: "the accordion" }, { name: "las palmas", what: "hand clapping" }],
      sound: "It switches between counting in 2 and counting in 3, so it feels playful. Everyone around the dancers claps and shouts to cheer them on.",
      dance: "Each partner twirls a white handkerchief. They circle around each other, trace half-moons on the floor, and finish with stamping steps, just like a rooster and a hen!",
    } },
]
export const beatOf = (id: string): Beat => BEATS.find((b) => b.id === id) ?? BEATS[0]
export const placesText = (b: Beat) => b.places.map((p) => `${p.flag} ${p.country}`).join(" / ")
