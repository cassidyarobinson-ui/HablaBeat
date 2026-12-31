import { SONG_WORDS, type RecallWord } from "@/lib/songs/words"

export type Topic = { name: string; flag: string; country: string; /** The country's own dance rhythm, from lib/beats.ts. */ beat: string; songs: [first: number, last: number] }
/** The songs in each topic, in the order of the path. */
export const TOPICS: Topic[] = [
  { name: "Alphabet", flag: "🇲🇽", country: "Mexico", beat: "norteno", songs: [1, 3] }, { name: "Body and clothes", flag: "🇬🇹", country: "Guatemala", beat: "songt", songs: [4, 5] }, { name: "Family and jobs", flag: "🇸🇻", country: "El Salvador", beat: "xuc", songs: [6, 7] },
  { name: "Animals", flag: "🇭🇳", country: "Honduras", beat: "punta", songs: [8, 10] }, { name: "Home and places", flag: "🇳🇮", country: "Nicaragua", beat: "palo", songs: [11, 13] }, { name: "Numbers", flag: "🇨🇷", country: "Costa Rica", beat: "punto", songs: [14, 15] },
  { name: "Days and time", flag: "🇵🇦", country: "Panama", beat: "tamborito", songs: [16, 17] }, { name: "Colors", flag: "🇩🇴", country: "Dominican Republic", beat: "merengue", songs: [18, 18] }, { name: "Feelings", flag: "🇵🇷", country: "Puerto Rico", beat: "bomba", songs: [19, 20] },
  { name: "Food", flag: "🇨🇺", country: "Cuba", beat: "son", songs: [21, 24] }, { name: "AR verbs", flag: "🇨🇴", country: "Colombia", beat: "cumbia", songs: [25, 27] }, { name: "ER verbs", flag: "🇻🇪", country: "Venezuela", beat: "joropo", songs: [28, 30] },
  { name: "IR verbs", flag: "🇪🇨", country: "Ecuador", beat: "sanjuanito", songs: [31, 33] }, { name: "Quick past", flag: "🇵🇪", country: "Peru", beat: "huayno", songs: [34, 37] }, { name: "Long past", flag: "🇧🇴", country: "Bolivia", beat: "caporales", songs: [38, 40] },
  { name: "Future", flag: "🇵🇾", country: "Paraguay", beat: "polca", songs: [41, 42] }, { name: "Conditional", flag: "🇺🇾", country: "Uruguay", beat: "candombe", songs: [43, 44] }, { name: "Pronouns", flag: "🇨🇱", country: "Chile", beat: "cueca", songs: [45, 46] }, { name: "Advanced", flag: "🇦🇷", country: "Argentina", beat: "tango", songs: [47, 50] },
]
export const wordsIn = ([first, last]: [number, number]): RecallWord[] =>
  Array.from({ length: last - first + 1 }, (_, i) => SONG_WORDS[first + i] ?? []).flat()
export const allWords = (): RecallWord[] => wordsIn([1, 50])
export const topicOf = (song: number) => TOPICS.find((t) => song >= t.songs[0] && song <= t.songs[1])
