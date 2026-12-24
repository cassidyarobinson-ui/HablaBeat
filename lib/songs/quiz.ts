// Builds the questions for a Recall Test.
import { LYRIC_TRANSLATIONS } from "@/lib/lyric-translations"
import { isWeak, type WordStat } from "./comprehension"
import { SONG_WORDS, type RecallWord } from "./words"

export interface Question {
  song: number
  word: RecallWord
  kind: "to-english" | "to-spanish" | "finish-line" | "line-meaning"
  prompt: string
  /** English help shown under a line with a missing word. */
  hint?: string
  answer: string
  choices: string[]
}

type Line = { id: number; words: { text: string }[] }

export const QUIZ_LENGTH = 5
// The English lines for these two songs don't sit line-for-line with the lyrics.
const NO_LINES = new Set([1, 2, 3, 17, 26])

const shuffle = <T,>(list: T[]): T[] => {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
const bare = (s: string) => s.replace(/[^\p{L}]/gu, "").toLowerCase()

export const hasRecall = (song: number) => (SONG_WORDS[song]?.length ?? 0) >= 4

/** Wrong answers from the same song that can't also be right. */
function wrongAnswers(song: number, word: RecallWord, lang: "es" | "en"): string[] {
  const out: string[] = []
  for (const w of shuffle(SONG_WORDS[song] ?? [])) {
    if (same(w.es, word.es) || same(w.en, word.en) || out.some((o) => same(o, w[lang]))) continue
    out.push(w[lang])
    if (out.length === 3) break
  }
  return out
}

const tidy = (line: string) => line.trim().replace(/[,;:]+$/, "")

export function wordQuestion(song: number, word: RecallWord, kind: "to-english" | "to-spanish"): Question {
  if (!SONG_WORDS[song]?.some((w) => w.es === word.es)) {
    // A whole line from the song: its wrong answers must be lines too.
    const lines = [...new Set(Object.values(LYRIC_TRANSLATIONS[song] ?? {}).map(tidy))]
      .filter((l) => l.split(" ").length >= 3 && !same(l, word.en))
    return { song, word, kind: "line-meaning", prompt: word.es, answer: word.en, choices: shuffle([word.en, ...shuffle(lines).slice(0, 3)]) }
  }
  const lang = kind === "to-english" ? "en" : "es"
  return {
    song, word, kind,
    prompt: kind === "to-english" ? word.es : word.en,
    answer: word[lang],
    choices: shuffle([word[lang], ...wrongAnswers(song, word, lang)]),
  }
}

function finishLine(song: number, word: RecallWord, lines: Line[]): Question | null {
  const target = bare(word.es)
  if (word.es.includes(" ")) return null
  const line = shuffle(lines).find((l) => l.words.length >= 3 && l.words.length <= 10 && l.words.filter((w) => bare(w.text) === target).length === 1)
  const hint = line && LYRIC_TRANSLATIONS[song]?.[line.id]
  if (!line || !hint) return null
  return {
    song, word, kind: "finish-line",
    prompt: line.words.map((w) => (bare(w.text) === target ? w.text.replace(/[\p{L}]+/u, "____") : w.text)).join(" "),
    hint,
    answer: word.es,
    choices: shuffle([word.es, ...wrongAnswers(song, word, "es")]),
  }
}

function lineMeaning(song: number, lines: Line[]): Question | null {
  const pairs: RecallWord[] = []
  for (const l of lines) {
    const en = tidy(LYRIC_TRANSLATIONS[song]?.[l.id] ?? "")
    const es = tidy(l.words.map((w) => w.text).join(" "))
    if (en && l.words.length >= 3 && l.words.length <= 9 && !pairs.some((p) => same(p.en, en) || same(p.es, es))) pairs.push({ es, en })
  }
  if (pairs.length < 4) return null
  const [word, ...rest] = shuffle(pairs)
  return { song, word, kind: "line-meaning", prompt: word.es, answer: word.en, choices: shuffle([word.en, ...rest.slice(0, 3).map((p) => p.en)]) }
}

/** Five questions: up to three words missed before, then new ones, with a line or two from the song. */
export function buildQuiz(song: number, lines: Line[], stats: Record<string, WordStat> = {}): Question[] {
  const all = SONG_WORDS[song] ?? []
  const weak = shuffle(all.filter((w) => stats[w.es] && isWeak(stats[w.es]))).slice(0, 3)
  const rest = shuffle(all.filter((w) => !weak.includes(w))).sort((a, b) => (stats[a.es]?.seen ?? 0) - (stats[b.es]?.seen ?? 0))
  const words = [...weak, ...rest]
  const useLines = !NO_LINES.has(song)

  const phrase = useLines ? lineMeaning(song, lines) : null
  const picked = words.slice(0, QUIZ_LENGTH - (phrase ? 1 : 0))
  let lineUsed = false
  const questions = picked.map((w, i) => {
    if (useLines && !lineUsed && i >= 1) {
      const q = finishLine(song, w, lines)
      if (q) { lineUsed = true; return q }
    }
    return wordQuestion(song, w, i % 2 ? "to-spanish" : "to-english")
  })
  return phrase ? [...questions, phrase] : questions
}
