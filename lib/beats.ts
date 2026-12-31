// The rhythms in DJ mode. All patterns and tunes are our own, built on each genre's traditional rhythm.
// Written for students: what it is, where it comes from, what to listen for and how people dance.

export type Place = { flag: string; country: string }
export type Sound = "kick" | "low" | "high" | "slap" | "snare" | "clap" | "clave" | "bell" | "hat" | "shaker" | "guiro"
export type Voice = "guitar" | "accordion" | "bandoneon" | "flute" | "piano" | "marimba" | "synth" | "drum"
/** Patterns are 16 sixteenths a bar: x is a hit, o a soft one, r the root's fifth (bass only). A pattern may cover two bars. */
export type Beat = {
  id: string; name: string; places: Place[]; bpm: number; swing?: number
  drums: Partial<Record<Sound, string>>
  /** One chord a bar: the bass note, and the notes above it. */
  chords: { root: number; notes: number[] }[]
  bass: string; bassVoice: "electric" | "upright" | "drum"
  /** Chords played together, and chords picked one note at a time. */
  stab?: string; pick?: string; voice: Voice
  /** The tune, two bars of notes, played on bars one and two. */
  tune: number[]; lead: Voice
  learn: { origins: string; instruments: { name: string; what: string }[]; sound: string; dance: string }
}

const AR = { flag: "🇦🇷", country: "Argentina" }, BO = { flag: "🇧🇴", country: "Bolivia" }, CO = { flag: "🇨🇴", country: "Colombia" }, CU = { flag: "🇨🇺", country: "Cuba" }
const DR = { flag: "🇩🇴", country: "Dominican Republic" }, HN = { flag: "🇭🇳", country: "Honduras" }, GT = { flag: "🇬🇹", country: "Guatemala" }, MX = { flag: "🇲🇽", country: "Mexico" }
const PA = { flag: "🇵🇦", country: "Panama" }, PE = { flag: "🇵🇪", country: "Peru" }, PR = { flag: "🇵🇷", country: "Puerto Rico" }, UY = { flag: "🇺🇾", country: "Uruguay" }

const Am = { root: 33, notes: [57, 60, 64] }, Dm = { root: 38, notes: [57, 62, 65] }, E = { root: 28, notes: [56, 59, 64] }, E7 = { root: 28, notes: [56, 62, 64] }
const C = { root: 36, notes: [55, 60, 64] }, F = { root: 29, notes: [57, 60, 65] }, G = { root: 31, notes: [55, 59, 62] }, G7 = { root: 31, notes: [55, 59, 65] }
const _ = 0

export const BEATS: Beat[] = [
  { id: "cumbia", name: "Cumbia", places: [CO], bpm: 96,
    drums: { kick: "x.......x.......", low: "......x.......x.", high: "....x..x....x..x", guiro: "x.oox.oox.oox.oo" },
    chords: [Am, Am, E, Am], bass: "x.....r.x...r...", bassVoice: "electric", stab: "..x...x...x...x.", voice: "accordion",
    tune: [69, _, 72, _, 76, _, _, _, 74, _, 72, _, 71, _, _, _, 72, _, 71, _, 69, _, _, _, 64, _, 68, _, 69, _, _, _], lead: "flute",
    learn: {
      origins: "Cumbia was born on Colombia's Caribbean coast. It mixes three cultures: African drums, Indigenous flutes, and Spanish words and clothing. Later it traveled all over Latin America, and many countries now have their own style.",
      instruments: [{ name: "la gaita", what: "a long Indigenous flute" }, { name: "el tambor alegre", what: "the \"happy drum\", which plays the lively parts" }, { name: "la tambora", what: "a big drum with a deep sound" }, { name: "las maracas", what: "shakers" }, { name: "la guacharaca", what: "a ridged stick you scrape" }, { name: "el acordeón", what: "the accordion, added later" }],
      sound: "Listen for the scraping sound: one long, two short, over and over, a bit like a trotting horse. The beat is steady and medium speed, so it's easy to clap along.",
      dance: "Couples dance in a circle without touching. Traditionally the woman holds up her wide skirt and a bundle of candles, and the man dances around her with his hat. The feet take small steps, close to the ground.",
    } },
  { id: "bachata", name: "Bachata", places: [DR], bpm: 124,
    drums: { high: "x.o.x.o.x.o.....", low: "............x.x.", guiro: "x.oox.oox.oox.ox" },
    chords: [Am, F, G, E], bass: "x.....r.x...r...", bassVoice: "electric", pick: "x.x.x.x.x.x.x.x.", voice: "guitar",
    tune: [76, _, _, _, 74, _, 72, _, _, _, 74, _, 76, _, _, _, 72, _, _, _, 71, _, 69, _, _, _, _, _, _, _, _, _], lead: "guitar",
    learn: {
      origins: "Bachata began in the Dominican Republic in the early 1960s, in the countryside and in poor neighborhoods of the city. For years some people looked down on it, but its fans kept playing it. Today it is loved all over the world.",
      instruments: [{ name: "el requinto", what: "the lead guitar, which plays the melody" }, { name: "la segunda", what: "the rhythm guitar" }, { name: "el bajo", what: "the bass" }, { name: "el bongó", what: "a pair of small drums" }, { name: "la güira", what: "a metal tube you scrape" }],
      sound: "Listen for bright, quick guitar notes that seem to answer the singer. Count 1, 2, 3, 4: the fourth beat has a special accent. The songs are often about love and missing someone.",
      dance: "Partners take three steps to one side and tap on the fourth beat, often with a little hip movement. Then they go back the other way: 1, 2, 3, tap!",
    } },
  { id: "bomba", name: "Bomba", places: [PR], bpm: 96,
    drums: { clave: "x.xx.xx.x.xx.xx.", shaker: "x...x...x...x...", slap: "...x.......x...." },
    chords: [Am, Am, Am, Am], bass: "x.....x.x.....r.", bassVoice: "drum", voice: "drum",
    tune: [60, _, _, 64, _, _, 60, _, 64, _, 64, _, _, _, 60, _, _, _, 64, 64, _, 64, _, _, 60, _, 64, _, 64, 64, 60, _], lead: "drum",
    learn: {
      origins: "Bomba is one of Puerto Rico's oldest kinds of music. Enslaved African people and their descendants created it in the 1600s, on the sugar plantations and in coastal towns. It helped them share news, feel strong and celebrate together.",
      instruments: [{ name: "el buleador", what: "the low barrel drum, which keeps the beat" }, { name: "el subidor", what: "the high barrel drum, also called the primo, which follows the dancer" }, { name: "el cuá", what: "two sticks tapped on wood" }, { name: "la maraca", what: "one big shaker" }],
      sound: "It's almost all drums and voices. One singer calls out a line and the group answers. Listen for the steady low drum, with the high drum playing surprises on top.",
      dance: "In bomba the dancer leads the drummer! The dancer steps up, greets the drum and makes quick moves called piquetes. The drummer has to match every move with a sound, like a conversation.",
    } },
  { id: "son", name: "Son Cubano", places: [CU], bpm: 84,
    drums: { clave: "x..x..x...x.x...", high: "x.o.x.o.x.o.x...", low: "............x.x.", shaker: "xoxoxoxoxoxoxoxo" },
    chords: [C, F, G7, C], bass: "x.....r.....x...", bassVoice: "upright", pick: "..x.xx.x..x.xx.x", voice: "guitar",
    tune: [_, _, 79, _, _, 76, _, _, 77, _, 76, _, 72, _, _, _, _, _, 74, _, _, 77, _, _, 76, _, 74, _, 72, _, _, _], lead: "guitar",
    learn: {
      origins: "Son began in the mountains of eastern Cuba in the late 1800s. It joined Spanish guitars and poetry with African drums and rhythms. Son is like a grandparent of salsa.",
      instruments: [{ name: "el tres", what: "a Cuban guitar with three pairs of strings" }, { name: "las claves", what: "two wooden sticks that keep everyone together" }, { name: "el bongó", what: "a pair of small drums" }, { name: "las maracas", what: "shakers" }, { name: "el contrabajo", what: "the big upright bass" }],
      sound: "Listen for the wooden sticks. They play five taps, three and then two. This pattern is called la clave, and everything else fits around it. Near the end, the singer and the chorus take turns.",
      dance: "Couples dance close together, smoothly and with elegance. They often take their steps between the strong beats instead of right on them.",
    } },
  { id: "tango", name: "Tango", places: [AR, UY], bpm: 118,
    drums: { clave: "o...o...o...o..." },
    chords: [Am, Dm, E7, Am], bass: "x...x...x...x...", bassVoice: "upright", stab: "x...o...x...o...", voice: "bandoneon",
    tune: [76, _, _, 75, 76, _, 77, _, 76, _, _, _, 72, _, _, _, 74, _, _, 73, 74, _, 76, _, 74, _, _, _, 69, _, _, _], lead: "bandoneon",
    learn: {
      origins: "Tango grew up in the late 1800s in Buenos Aires, Argentina, and Montevideo, Uruguay, two port cities across the river from each other. African, European immigrant and local traditions met in their neighborhoods and made something new.",
      instruments: [{ name: "el bandoneón", what: "a squeezebox with buttons, the voice of tango" }, { name: "el violín", what: "the violin" }, { name: "el piano", what: "the piano" }, { name: "el contrabajo", what: "the big upright bass" }, { name: "la guitarra", what: "the guitar, in the early days" }],
      sound: "Tango sounds dramatic, with strong, short beats and sudden changes from loud to soft. Most tango bands have no drums: the piano and bass keep time. The light taps here are just to help you follow.",
      dance: "Partners hold each other in a close embrace and walk together. One leads and the other follows, with pauses, turns and fancy leg moves. Good dancers listen closely and make it up as they go.",
    } },
  { id: "salsa", name: "Salsa", places: [CU, PR], bpm: 94,
    drums: { clave: "..x.x...x..x..x.", bell: "x.o.x.oox.o.x.oo", slap: "..x.......x.....", high: "......xx......xx", hat: "..o...o...o...o." },
    chords: [Am, Dm, E7, Dm], bass: "...x..r....x..x.", bassVoice: "upright", stab: "x.xx.x.x.x.x.x..", voice: "piano",
    tune: [_, _, _, _, 76, _, 76, _, _, 77, _, 76, _, _, 74, _, _, _, _, _, 74, _, 74, _, _, 76, _, 74, _, _, 72, _], lead: "synth",
    learn: {
      origins: "Salsa grew from Cuban music like son and mambo, mixed with Puerto Rican music and jazz. It took off in New York City in the 1960s and 70s, where many Puerto Rican and Cuban musicians lived. The word salsa means \"sauce\"!",
      instruments: [{ name: "las congas", what: "tall drums played with the hands" }, { name: "los timbales", what: "metal drums played with sticks" }, { name: "la campana", what: "the cowbell" }, { name: "el piano", what: "the piano, which plays a repeating pattern" }, { name: "las trompetas", what: "trumpets, along with trombones" }, { name: "las claves", what: "two wooden sticks" }],
      sound: "Salsa is fast and has many layers. Every instrument plays its own rhythm, and they fit together like a puzzle. The clave, five taps, holds it all in place.",
      dance: "Partners step forward and back, with three quick steps and a pause: 1, 2, 3, pause, 5, 6, 7, pause. There are lots of spins, and dancers can add their own style.",
    } },
  { id: "merengue", name: "Merengue", places: [DR], bpm: 140,
    drums: { kick: "x...x...x...x...", low: "x...........x.x.", slap: "....x.......xxxx", guiro: "x.xxx.xxx.xxx.xx" },
    chords: [C, C, G7, G7], bass: "x...r...x...r...", bassVoice: "electric", stab: "..x..x..x..x..x.", voice: "accordion",
    tune: [79, _, 76, _, 79, _, 81, _, 79, _, 76, _, 72, _, _, _, 77, _, 74, _, 77, _, 79, _, 77, _, 74, _, 71, _, _, _], lead: "accordion",
    learn: {
      origins: "Merengue comes from the Dominican Republic, where it began in the 1800s. It is the country's national music and dance. The oldest style, merengue típico, is still played at parties in the countryside.",
      instruments: [{ name: "la tambora", what: "a two-sided drum, played with a stick and a hand" }, { name: "la güira", what: "a metal tube you scrape" }, { name: "el acordeón", what: "the accordion" }, { name: "el saxofón", what: "the saxophone, in big bands" }],
      sound: "It's fast and cheerful, with a strong beat like marching: 1, 2, 1, 2. Those three instruments, the tambora, güira and accordion, stand for African, Indigenous and European roots.",
      dance: "This is one of the easiest dances to learn. Partners march in place, moving their hips from side to side, one step for every beat. Then they turn slowly together.",
    } },
  { id: "reggaeton", name: "Reggaetón", places: [PR, PA], bpm: 94,
    drums: { kick: "x...x...x...x...", snare: "...x..x....x..x.", hat: "o.o.o.o.o.o.o.o." },
    chords: [Am, F, C, G], bass: "x..x..x.x..x..x.", bassVoice: "electric", stab: "..............x.", voice: "synth",
    tune: [76, _, _, 74, _, _, 72, _, _, _, 69, _, 72, _, _, _, 77, _, _, 76, _, _, 72, _, _, _, 69, _, _, _, _, _], lead: "synth",
    learn: {
      origins: "In Panama, whose Black communities have family roots in Jamaica and other islands, singers began making reggae in Spanish in the 1980s. In the 1990s, young artists in Puerto Rico mixed it with hip-hop and created reggaetón.",
      instruments: [{ name: "la caja de ritmos", what: "the drum machine" }, { name: "el sintetizador", what: "the synthesizer" }, { name: "el bajo", what: "the bass" }, { name: "la voz", what: "the voice, both singing and rapping" }],
      sound: "Listen for \"boom-ch-boom-chick\". That beat is called dembow, and it repeats through almost every reggaetón song. The words are half sung and half rapped.",
      dance: "It's freestyle! People dance alone or in groups, bending their knees and moving to the dembow beat. Dance crews make up routines with sharp moves.",
    } },
  { id: "punta", name: "Punta", places: [HN, GT], bpm: 116,
    drums: { shaker: "x.x.x.x.x.x.x.x.", bell: "o..o..o.o..o..o.", slap: "....x.......x..." },
    chords: [Am, Am, Am, Am], bass: "x..xx.r.x..xx.r.", bassVoice: "drum", voice: "drum",
    tune: [64, _, 64, 60, _, 64, _, _, 60, _, 64, _, 64, _, _, _, 64, 64, _, 64, _, _, 60, 60, _, 64, _, 64, _, 60, _, _], lead: "drum",
    learn: {
      origins: "Punta is the music of the Garifuna people, who have African and Indigenous Caribbean ancestors. They came from the island of Saint Vincent, and since 1797 they have lived along the coasts of Honduras, Guatemala, Belize and Nicaragua. They sing in their own language, Garifuna.",
      instruments: [{ name: "la segunda", what: "the low drum, which keeps the beat" }, { name: "la primera", what: "the high drum, which follows the dancers" }, { name: "las maracas", what: "shakers made from gourds" }, { name: "el caracol", what: "a seashell blown like a horn" }, { name: "los caparazones de tortuga", what: "turtle shells tapped with sticks" }],
      sound: "It's fast, with drums rolling all the time. One person sings a line and everyone answers. The words often tell stories about families and history.",
      dance: "The feet shuffle quickly while the hips move fast and the top of the body stays almost still. Two people dance in the middle of a circle, and then new dancers take a turn.",
    } },
  { id: "candombe", name: "Candombe", places: [UY], bpm: 108,
    drums: { clave: "x..x..x...x.x...", high: ".xxx.xxx.xxx.xxx" },
    chords: [Am, Am, Am, Am], bass: "x..x....r.x.x...", bassVoice: "drum", voice: "drum",
    tune: [_, _, 60, _, 62, 62, _, 62, _, _, 60, _, 62, _, 62, _, _, 62, _, 62, _, _, 60, _, 62, 62, _, _, 60, _, 62, _], lead: "drum",
    learn: {
      origins: "Enslaved African people and their descendants created candombe in Montevideo, Uruguay, more than 200 years ago. Drumming kept their communities close and proud. UNESCO now honors candombe as a treasure of world culture.",
      instruments: [{ name: "el chico", what: "the small, high drum, which never stops" }, { name: "el repique", what: "the middle drum, which plays surprises" }, { name: "el piano", what: "the big, low drum (not a keyboard!)" }, { name: "la madera", what: "tapping the wooden side of the drum with a stick" }],
      sound: "Three drums talk to each other: high, middle and low. Each one plays its own part, and together they sound like one big heartbeat. Before playing, drummers warm the drums by a fire to tune them.",
      dance: "On Sundays and holidays, groups of drummers walk through the streets in parades called llamadas, and neighbors dance behind them. At Carnival, dancers dress as old characters, like the wise grandmother and the healer.",
    } },
  { id: "huayno", name: "Huayno", places: [PE, BO], bpm: 104,
    drums: { kick: "x.......x.......", low: "....x..x....x..x", shaker: "x.oox.oox.oox.oo" },
    chords: [Am, C, G, Am], bass: "x.......r.......", bassVoice: "electric", pick: "x.xxx.xxx.xxx.xx", voice: "guitar",
    tune: [69, _, 72, 74, 76, _, _, _, 79, _, 76, 74, 72, _, _, _, 74, _, 76, 74, 72, _, 69, _, 67, _, 69, _, 69, _, _, _], lead: "flute",
    learn: {
      origins: "Huayno comes from the Andes mountains, and it's very old. It has Quechua and Aymara roots from before the Spanish arrived, with guitars and harps added later. You'll hear it at village festivals in Peru and Bolivia.",
      instruments: [{ name: "la quena", what: "a flute made from cane" }, { name: "la zampoña", what: "panpipes" }, { name: "el charango", what: "a small guitar with ten strings" }, { name: "el arpa", what: "the harp" }, { name: "el bombo", what: "a big drum" }],
      sound: "Listen for one long and two short: \"loong, short-short\". The tunes often use only five notes, so they can sound happy and sad at the same time.",
      dance: "Couples stamp lightly and turn, sometimes holding hands or waving a handkerchief. At festivals, whole groups join hands and dance through the streets.",
    } },
  { id: "norteno", name: "Norteño", places: [MX], bpm: 112,
    drums: { kick: "x.......x.......", snare: "....x.......x...", hat: "..o...o...o...o." },
    chords: [C, G7, G7, C], bass: "x.......r.......", bassVoice: "electric", stab: "....x.......x...", voice: "guitar",
    tune: [76, _, 77, _, 79, _, 79, _, 81, _, 79, _, 76, _, _, _, 74, _, 76, _, 77, _, 77, _, 79, _, 77, _, 74, _, _, _], lead: "accordion",
    learn: {
      origins: "Norteño means \"northern\". In the 1800s, immigrants from Germany, Poland and the Czech lands brought the accordion and the polka to northern Mexico and Texas. Mexican musicians mixed them with their own songs, called corridos, which tell stories.",
      instruments: [{ name: "el acordeón", what: "the accordion, the star of the show" }, { name: "el bajo sexto", what: "a deep guitar with twelve strings" }, { name: "el bajo", what: "the bass" }, { name: "la tarola", what: "the snare drum" }],
      sound: "Listen for \"oom-pah, oom-pah\": a low note and then a high chord. The accordion plays quick, bright melodies between the singer's lines.",
      dance: "Couples polka around the floor with quick, bouncy steps. Many dancers wear boots and cowboy hats, and stamp their feet in a style called zapateado.",
    } },
]
export const beatOf = (id: string): Beat => BEATS.find((b) => b.id === id) ?? BEATS[0]
export const placesText = (b: Beat) => b.places.map((p) => `${p.flag} ${p.country}`).join(" / ")
