"use client"

import { useEffect, useRef, useState } from "react"
import { recordAnswer, recordAttempt, useComprehension } from "@/lib/songs/comprehension"
import Bunny from "./bunny"
import { canSpeak, speak } from "@/lib/speak"
import { dayKey, daysBetween } from "@/lib/daily"
import { buildQuiz, wordQuestion, type Question } from "@/lib/songs/quiz"

const COINS_PER_ANSWER = 10
const ASK: Record<Question["kind"], string> = {
  "to-english": "What does this mean?",
  "to-spanish": "How do you say this in Spanish?",
  "finish-line": "Which word finishes the line?",
  "line-meaning": "What does this line mean?",
}

interface Props {
  title: string
  /** A song's test, or a set of words to practice (which never counts as a song test). */
  song?: number
  practice?: { song: number; word: { es: string; en: string } }[]
  /** Today's review: says when each word comes back, and waits for a tap. */
  daily?: boolean
  onClose: (result: { finished: boolean; correct: number; asked: number }) => void
  onCoins?: (coins: number) => void
}

export default function RecallTest({ title, song, practice, daily, onClose, onCoins }: Props) {
  const store = useComprehension()
  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [answers, setAnswers] = useState<{ q: Question; correct: boolean }[]>([])
  const [coins, setCoins] = useState(0)
  const [round, setRound] = useState(0)
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    let live = true
    setQuestions(null)
    setIndex(0)
    setPicked(null)
    setAnswers([])
    setCoins(0)
    if (practice) {
      setQuestions(practice.slice(0, 10).map((p, i) => wordQuestion(p.song, p.word, i % 2 ? "to-spanish" : "to-english")))
      return
    }
    if (song == null) return
    fetch(`/timing/song-${song}.json`)
      .then((r) => r.json())
      .then((d) => d.lyrics, () => [])
      .then((lines) => { if (live) setQuestions(buildQuiz(song, lines, store.songs[song]?.words)) })
    return () => { live = false }
    // The question set is fixed for the round; answers must not reshuffle it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song, round])

  const q = questions?.[index]
  const done = questions !== null && index >= questions.length
  const right = picked !== null && q && picked === q.answer

  useEffect(() => { headingRef.current?.focus() }, [index, done])

  const answer = (choice: string) => {
    if (!q || picked !== null) return
    const correct = choice === q.answer
    setPicked(choice)
    setAnswers((a) => [...a, { q, correct }])
    recordAnswer(q.song, q.word, correct)
    if (correct && !daily) setTimeout(next, 1100)
  }

  const next = () => {
    setPicked(null)
    setIndex((i) => i + 1)
  }

  // Score the test once, when the last question is done.
  const scored = useRef(-1)
  useEffect(() => {
    if (!done || scored.current === round || !questions?.length) return
    scored.current = round
    if (song == null) return
    const correct = answers.filter((a) => a.correct).length
    const earns = recordAttempt({
      song, outcome: "completed", asked: answers.length, correct,
      missed: answers.filter((a) => !a.correct).map((a) => a.q.word.es),
    })
    if (earns && correct > 0) {
      setCoins(correct * COINS_PER_ANSWER)
      onCoins?.(correct * COINS_PER_ANSWER)
    }
  }, [done, round, questions, song, answers, onCoins])

  const correctCount = answers.filter((a) => a.correct).length
  const close = () => {
    if (!done && song != null && answers.length > 0) {
      recordAttempt({
        song, outcome: "abandoned", asked: answers.length, correct: correctCount,
        missed: answers.filter((a) => !a.correct).map((a) => a.q.word.es),
      })
    }
    onClose({ finished: done, correct: correctCount, asked: answers.length })
  }

  const stat = q && store.songs[q.song]?.words[q.word.es]
  const daysSince = stat && picked === null && stat.streak === 0 ? daysBetween(dayKey(new Date(stat.lastSeenAt)), dayKey()) : 0
  const back = stat?.due ? daysBetween(dayKey(), stat.due) : 0
  const missed = answers.filter((a) => !a.correct)

  return (
    <div role="dialog" aria-modal="true" aria-label={`Recall Test: ${title}`} data-testid="recall-test"
      className="fixed inset-0 z-[320] safe-screen overflow-y-auto" style={{ background: "#eef4fd", color: "#0f172a" }}>
      <div className="max-w-md mx-auto min-h-full flex flex-col px-5 pb-5">
        <div className="flex items-center gap-3 py-3">
          <button onClick={close} aria-label="Close test" className="w-11 h-11 -ml-2 flex items-center justify-center text-2xl text-gray-700 active:scale-90 transition-transform">✕</button>
          <div className="flex-1 min-w-0">
            <p className="font-black text-sm truncate">{title}</p>
            {questions && !done && (
              <div className="h-2 mt-1.5 rounded-full bg-white overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={index}>
                <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${(index / questions.length) * 100}%`, background: "#0A75D3" }} />
              </div>
            )}
          </div>
          {questions && !done && <span className="text-sm font-bold text-gray-600 tabular-nums">{index + 1} of {questions.length}</span>}
        </div>

        {q && !done && (
          <div className="flex-1 flex flex-col">
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
              <h2 ref={headingRef} tabIndex={-1} className="text-sm font-bold text-gray-600 outline-none">{ASK[q.kind]}</h2>
              <p lang={q.kind === "to-spanish" ? "en" : "es"} className={`font-black mt-2 leading-tight ${q.kind === "finish-line" || q.kind === "line-meaning" ? "text-2xl" : "text-4xl"}`}>{q.prompt}</p>
              {daily && q.kind !== "to-spanish" && canSpeak() && <button onClick={() => speak(q.word.es)} aria-label={`Hear ${q.word.es}`} className="mt-2 grid h-12 w-12 place-items-center rounded-full bg-white text-2xl">🔊</button>}
              {daily && daysSince > 0 && <p className="mt-2 font-semibold text-gray-700">You missed this one {daysSince === 1 ? "yesterday" : `${daysSince} days ago`}</p>}
              {q.hint && <p className="text-base text-gray-700 mt-2">{q.hint}</p>}
            </div>

            <div className="space-y-2.5">
              {q.choices.map((c, ci) => {
                const isAnswer = picked !== null && c === q.answer
                const isWrong = picked === c && c !== q.answer
                return (
                  <button key={c} data-pad-first={ci === 0 || undefined} onClick={() => answer(c)} disabled={picked !== null}
                    className="w-full min-h-[54px] px-4 py-3 rounded-2xl font-bold text-lg text-left flex items-center gap-3 active:scale-[0.98] transition-transform"
                    style={{
                      background: isAnswer ? "#dcfce7" : isWrong ? "#fee2e2" : "#ffffff",
                      border: `2px solid ${isAnswer ? "#15803d" : isWrong ? "#b91c1c" : "#cfdcf0"}`,
                      opacity: picked !== null && !isAnswer && !isWrong ? 0.55 : 1,
                    }}>
                    <span className="flex-1">{c}</span>
                    {isAnswer && <span aria-hidden className="text-green-700">✓</span>}
                    {isWrong && <span aria-hidden className="text-red-700">✕</span>}
                  </button>
                )
              })}
            </div>

            <div className="min-h-[108px] pt-3 flex flex-col justify-end" aria-live="polite">
              {picked === null ? (
                <button onClick={() => answer("")} className="w-full min-h-[48px] rounded-full font-bold text-gray-700">I&apos;m not sure</button>
              ) : daily ? (
                <>
                  <div className={`mb-2 rounded-2xl px-4 py-3 text-left font-bold ${right ? "bg-green-100 text-green-900" : "bg-orange-100 text-orange-900"}`}>
                    <p className="font-black">{right ? "¡Correcto!" : "Not yet."} {q.word.es} = {q.word.en}</p>
                    {back > 0 && <p>You&apos;ll see it again {back === 1 ? "tomorrow" : `in ${back} days`}.</p>}
                  </div>
                  <button data-pad-first onClick={next} className="w-full min-h-[52px] rounded-full font-black text-white active:scale-95 transition-transform" style={{ background: "#0A75D3" }}>{index + 1 === questions!.length ? "Finish" : "Next word"}</button>
                </>
              ) : right ? (
                <p className="text-center font-black text-lg text-green-800 py-3">✓ Yes! {q.word.es} = {q.word.en}</p>
              ) : (
                <>
                  <p className="text-center font-bold mb-2">{q.word.es} = {q.word.en}</p>
                  <button data-pad-first onClick={next} className="w-full min-h-[52px] rounded-full font-black text-white active:scale-95 transition-transform" style={{ background: "#0A75D3" }}>Got it</button>
                </>
              )}
            </div>
          </div>
        )}

        {done && (
          <div className="flex-1 flex flex-col">
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
              <Bunny className="h-24 w-24" />
              <h2 ref={headingRef} tabIndex={-1} className="text-3xl font-black mt-3 outline-none">{correctCount} of {answers.length}</h2>
              <p className="text-lg font-bold text-gray-700 mt-1">
                {correctCount === answers.length ? "Perfect. You know these!" : correctCount / answers.length >= 0.6 ? "Nice! Almost there." : daily ? "These will come back tomorrow." : "These take time. Hear the song again?"}
              </p>
              {coins > 0 && <p className="font-black mt-2" style={{ color: "#8a4b00" }}>+{coins} coins</p>}
              {missed.length > 0 && (
                <div className="w-full mt-5 rounded-2xl bg-white p-4 text-left">
                  <p className="text-sm font-black mb-1">Words to practice</p>
                  {missed.map(({ q: m }, i) => (
                    <p key={i} className="py-1.5 border-t border-gray-100 first:border-0"><b lang="es">{m.word.es}</b> <span className="text-gray-700">{m.word.en}</span></p>
                  ))}
                </div>
              )}
            </div>
            <button data-pad-first onClick={close} className="w-full min-h-[52px] rounded-full font-black text-white active:scale-95 transition-transform" style={{ background: "#0A75D3" }}>Done</button>
            {song != null && <button onClick={() => setRound((r) => r + 1)} className="w-full min-h-[48px] mt-1 rounded-full font-bold text-gray-700">Test me again</button>}
          </div>
        )}
      </div>
    </div>
  )
}

