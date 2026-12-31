import { SONG_WORDS, type RecallWord } from "@/lib/songs/words"

/** The songs in each topic, in the order of the path. */
export const TOPICS: { name: string; flag: string; songs: [first: number, last: number] }[] = [
  { name: "Alphabet", flag: "🇲🇽", songs: [1, 3] }, { name: "Body and clothes", flag: "🇬🇹", songs: [4, 5] }, { name: "Family and jobs", flag: "🇸🇻", songs: [6, 7] },
  { name: "Animals", flag: "🇭🇳", songs: [8, 10] }, { name: "Home and places", flag: "🇳🇮", songs: [11, 13] }, { name: "Numbers", flag: "🇨🇷", songs: [14, 15] },
  { name: "Days and time", flag: "🇵🇦", songs: [16, 17] }, { name: "Colors", flag: "🇩🇴", songs: [18, 18] }, { name: "Feelings", flag: "🇵🇷", songs: [19, 20] },
  { name: "Food", flag: "🇨🇺", songs: [21, 24] }, { name: "AR verbs", flag: "🇨🇴", songs: [25, 27] }, { name: "ER verbs", flag: "🇻🇪", songs: [28, 30] },
  { name: "IR verbs", flag: "🇪🇨", songs: [31, 33] }, { name: "Quick past", flag: "🇵🇪", songs: [34, 37] }, { name: "Long past", flag: "🇧🇴", songs: [38, 40] },
  { name: "Future", flag: "🇵🇾", songs: [41, 42] }, { name: "Conditional", flag: "🇺🇾", songs: [43, 44] }, { name: "Pronouns", flag: "🇨🇱", songs: [45, 46] }, { name: "Advanced", flag: "🇦🇷", songs: [47, 50] },
]
export const wordsIn = ([first, last]: [number, number]): RecallWord[] =>
  Array.from({ length: last - first + 1 }, (_, i) => SONG_WORDS[first + i] ?? []).flat()
export const allWords = (): RecallWord[] => wordsIn([1, 50])
