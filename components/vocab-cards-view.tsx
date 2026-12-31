"use client"

import { SIDE } from "./stop-phone"
import { useEffect, useRef, useState } from "react"
import { recordAnswer, useComprehension, weakWords } from "@/lib/songs/comprehension"
import { isKnown, setCardKnown, useKnownCards } from "@/lib/songs/cards"
import { SONG_WORDS, type RecallWord } from "@/lib/songs/words"
import { canSpeak, speak, stopSpeaking } from "@/lib/speak"
import Bunny from "./bunny"

type Song = { number: number; title: string }
export type Group = { title: string; flag: string; songs: Song[] }
type Card = { song: number; word: RecallWord }
type Deck = { title: string; cards: Card[] }

const MIX_SIZE = 20
const MUTE_KEY = "hablabeat-cards-muted"

function shuffle<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const deckOf = (song: number): Card[] => (SONG_WORDS[song] ?? []).map((word) => ({ song, word }))

/** A group's words from all its songs, each word once. */
const groupDeck = (g: Group): Card[] => {
  const seen = new Set<string>()
  return g.songs.flatMap((s) => deckOf(s.number)).filter(({ word }) => {
    const key = word.es.toLowerCase()
    return !seen.has(key) && seen.add(key)
  })
}

const countKnown = (known: ReadonlySet<string>, cards: Card[]) => cards.filter((c) => isKnown(known, c.word.es)).length

function Bar({ value, of, light }: { value: number; of: number; light?: boolean }) {
  return (
    <span aria-hidden className="block h-2 rounded-full overflow-hidden" style={{ background: light ? "#fff" : "#dbe5f3" }}>
      <span className="block h-full rounded-full" style={{ width: `${of ? (value / of) * 100 : 0}%`, background: "#15803d" }} />
    </span>
  )
}

/** Flashcards on a country page: the whole stop on computers, the selected song on phones. */
export function SectionCards({ group, small }: { group: Group; small?: boolean }) {
  const known = useKnownCards()
  const [open, setOpen] = useState(false)
  const cards = groupDeck(group)
  const n = countKnown(known, cards)
  return (
    <>
      {small ? <button onClick={() => setOpen(true)} data-testid="section-tile" aria-label={`${group.title} flashcards. You know ${n} of ${cards.length}`} className={`${SIDE} relative`}><span aria-hidden className="text-xl leading-none">🃏</span><span aria-hidden>Cards</span>{n > 0 && <span aria-hidden data-testid="cards-known" className="absolute -right-1.5 -top-2 rounded-full px-1.5 py-1 text-[11px] font-bold leading-none tabular-nums text-white" style={{ background: "#0A5CA8", border: "2px solid #fff" }}>{n}/{cards.length}</span>}</button> : (
      <button onClick={() => setOpen(true)} data-testid="section-cards" className="mt-3 flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left lg:mt-2 lg:py-2.5 text-gray-900 active:scale-[.98] transition-transform" style={{ background: "#f3f5f8" }}>
        <span className="text-3xl leading-none" aria-hidden>🃏</span>
        <span className="flex-1 min-w-0">
          <span className="block font-semibold leading-tight">{group.title} flashcards</span>
          <span className="block text-sm text-gray-700 mb-1.5">You know {n} of {cards.length}</span>
          <Bar value={n} of={cards.length} light />
        </span>
        <span aria-hidden className="text-xl font-bold text-gray-700">›</span>
      </button>
      )}
      {open && <CardSession deck={{ title: group.title, cards }} onClose={() => setOpen(false)} />}
    </>
  )
}

export default function VocabCardsView({ groups, onMyWords }: { groups: Group[]; onMyWords: () => void }) {
  const store = useComprehension()
  const [deck, setDeck] = useState<Deck | null>(null)
  const weak = weakWords(store)
  const known = useKnownCards()
  const everything = groups.map(groupDeck)
  const total = everything.reduce((n, d) => n + d.length, 0)
  const totalKnown = everything.reduce((n, d) => n + countKnown(known, d), 0)
  const line = "w-full min-h-[56px] px-4 py-2 flex items-center gap-3 text-left active:bg-gray-100"
  const row = "w-full min-h-[64px] mb-2 px-4 py-3 rounded-2xl flex items-center gap-3 text-left active:scale-[0.98] transition-transform"

  return (
    <div className="px-4 pt-4 pb-28 max-w-md mx-auto text-gray-900" data-testid="vocab-cards">
      <div className="rounded-2xl bg-white px-4 py-3.5 mb-3" style={{ border: "1px solid #dfe7f3" }} data-testid="cards-total">
        <p className="mb-2"><span className="text-2xl font-bold">{totalKnown}</span> <span className="font-medium text-gray-700">of {total} cards you know</span></p>
        <Bar value={totalKnown} of={total} />
      </div>
      <button className={row} style={{ background: "#fff", border: "1px solid #dfe7f3" }} onClick={onMyWords}>
        <span className="flex-1"><span className="block font-bold">My words</span><span className="block text-sm text-gray-700">{store.later.length > 0 ? `${store.later.length} ${store.later.length === 1 ? "test" : "tests"} saved for later` : "Your test results for each song"}</span></span>
        <span aria-hidden className="text-xl font-bold text-gray-700">›</span>
      </button>
      {weak.length > 0 && (
        <button className={row} style={{ background: "#fff7e0" }} onClick={() => setDeck({ title: "Words to practice", cards: weak })}>
          <span className="flex-1"><span className="block font-bold">Words to practice</span><span className="block text-sm text-gray-700">The ones you&apos;ve missed</span></span>
          <span className="text-sm font-medium text-gray-700">{weak.length} {weak.length === 1 ? "card" : "cards"}</span>
        </button>
      )}
      <button className={`${row} text-white`} style={{ background: "#0A75D3" }}
        onClick={() => setDeck({ title: "Surprise mix", cards: shuffle(groups.flatMap(groupDeck)).slice(0, MIX_SIZE) })}>
        <span className="flex-1"><span className="block font-bold">Surprise mix</span><span className="block text-sm">Words from any song</span></span>
        <span className="text-sm font-bold">{MIX_SIZE} cards</span>
      </button>

      {groups.map((g) => {
        const all = groupDeck(g)
        const n = countKnown(known, all)
        return (
          <section key={g.title} className="mt-6" aria-label={g.title}>
            <div className="flex items-baseline gap-2">
              <h2 className="flex-1 font-bold text-lg">{g.flag} {g.title}</h2>
              <span className="text-sm font-medium text-gray-700">{n === all.length ? "All done ✓" : `${n} of ${all.length}`}</span>
            </div>
            <div className="mt-1.5 mb-3"><Bar value={n} of={all.length} /></div>
            <div className="rounded-2xl bg-white overflow-hidden" style={{ border: "1px solid #dfe7f3" }}>
              {g.songs.length > 1 && (
                <button className={line} style={{ background: "#e3eefc" }} onClick={() => setDeck({ title: g.title, cards: all })}>
                  <span className="flex-1 font-bold">All {g.title} words</span>
                  <span className="text-sm font-medium text-gray-700">{all.length} cards</span>
                </button>
              )}
              {g.songs.map((s) => (
                <button key={s.number} className={`${line} border-t border-gray-100 first:border-0`} onClick={() => setDeck({ title: s.title, cards: deckOf(s.number) })}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/images/backgrounds/song-${s.number}.webp`} alt="" loading="lazy" className="w-10 h-10 rounded-xl object-cover flex-shrink-0" />
                  <span className="flex-1 min-w-0 font-bold truncate">{s.title}</span>
                  <span className="text-sm font-semibold text-gray-700">{countKnown(known, deckOf(s.number))} of {deckOf(s.number).length}</span>
                </button>
              ))}
            </div>
          </section>
        )
      })}

      {deck && <CardSession deck={deck} onClose={() => setDeck(null)} />}
    </div>
  )
}

function CardSession({ deck, onClose }: { deck: Deck; onClose: () => void }) {
  const known = useKnownCards()
  // Cards not known yet come first.
  const deal = (list: Card[]) => {
    const mixed = shuffle(list)
    return [...mixed.filter((c) => !isKnown(known, c.word.es)), ...mixed.filter((c) => isKnown(known, c.word.es))]
  }
  const [cards, setCards] = useState(() => deal(deck.cards))
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [englishFirst, setEnglishFirst] = useState(false)
  const [again, setAgain] = useState<Card[]>([])
  const headingRef = useRef<HTMLHeadingElement>(null)

  const card = cards[index]
  const done = index >= cards.length
  const [muted, setMuted] = useState(() => { try { return localStorage.getItem(MUTE_KEY) === "true" } catch { return false } })
  const sound = canSpeak() && !muted
  const toggleSound = () => {
    if (!muted) stopSpeaking()
    try { localStorage.setItem(MUTE_KEY, String(!muted)) } catch {}
    setMuted(!muted)
  }

  useEffect(() => { if (done) headingRef.current?.focus() }, [done])
  useEffect(() => stopSpeaking, [])

  const start = (list: Card[]) => {
    setCards(deal(list))
    setAgain([])
    setIndex(0)
    setFlipped(false)
  }
  const rate = (knew: boolean) => {
    // Counts toward this deck's progress. "Still learning" also adds the word to
    // the practice list; only a Recall Test can show it is learned there.
    setCardKnown(card.word.es, knew)
    if (!knew) {
      recordAnswer(card.song, card.word, false)
      setAgain((a) => [...a, card])
    }
    setFlipped(false)
    setIndex((i) => i + 1)
  }

  const front = card && (englishFirst ? card.word.en : card.word.es)
  const back = card && (englishFirst ? card.word.es : card.word.en)
  const option = "min-h-[44px] rounded-full bg-white px-4 text-sm font-semibold text-gray-800 active:scale-95 transition-transform"
  const big = "min-h-[56px] rounded-full font-bold active:scale-95 transition-transform"

  return (
    <div role="dialog" aria-modal="true" aria-label={`Flashcards: ${deck.title}`} data-testid="card-session"
      className="fixed inset-0 z-[320] safe-screen overflow-y-auto" style={{ background: "#eef4fd" }}>
      <div className="max-w-md mx-auto min-h-full flex flex-col px-5 pb-5">
        <div className="flex items-center gap-3 py-3">
          <button onClick={onClose} aria-label="Close cards" className="w-11 h-11 -ml-2 flex items-center justify-center text-2xl text-gray-700">✕</button>
          <p className="flex-1 font-bold text-sm truncate">{deck.title}</p>
          {!done && <span className="text-sm font-medium text-gray-600 tabular-nums">{index + 1} of {cards.length}</span>}
        </div>

        {card ? (
          <>
            <div className="flex-1 flex flex-col justify-center py-2">
              <div className="relative">
                <button onClick={() => { setFlipped((f) => !f); if (sound) speak(card.word.es) }} data-testid="card" data-pad-focus="[data-pad-first]" data-pad-first={!flipped || undefined}
                  className="w-full min-h-[300px] rounded-3xl px-6 py-14 flex flex-col items-center justify-center text-center active:scale-[0.98] transition-transform"
                  style={{ background: flipped ? "#0A75D3" : "#fff", color: flipped ? "#fff" : "#0f172a", border: "2px solid", borderColor: flipped ? "#0A75D3" : "#cfdcf0" }}>
                  <span lang={englishFirst ? "en" : "es"} className={flipped ? "text-xl font-bold" : `font-bold leading-tight ${front.length > 14 ? "text-3xl" : "text-4xl"}`}>{front}</span>
                  <span aria-live="polite">
                    {flipped && <span lang={englishFirst ? "es" : "en"} className={`block mt-2 font-bold leading-tight ${back.length > 14 ? "text-3xl" : "text-4xl"}`}>{back}</span>}
                  </span>
                  {!flipped && <span className="mt-6 text-base font-semibold text-gray-600">{sound ? "Tap to hear and flip" : "Tap to flip"}</span>}
                </button>
                {sound && (!englishFirst || flipped) && (
                  <button onClick={() => speak(card.word.es)} aria-label={`Hear ${card.word.es}`}
                    className="absolute top-3 right-3 w-12 h-12 rounded-full flex items-center justify-center text-xl" style={{ background: "#eef4fd" }}>🔊</button>
                )}
              </div>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {canSpeak() && <button onClick={toggleSound} role="switch" aria-checked={!muted} aria-label="Card sound" className={option}><span aria-hidden>{muted ? "🔇 Sound off" : "🔊 Sound on"}</span></button>}
                <button onClick={() => { setEnglishFirst((e) => !e); setFlipped(false) }} className={option}>{englishFirst ? "Spanish" : "English"} first</button>
              </div>
            </div>
            <div className={`flex gap-2 ${flipped ? "" : "invisible"}`}>
              <button onClick={() => rate(false)} className={`${big} flex-1 text-gray-900`} style={{ background: "#fff", border: "2px solid #cfdcf0" }}>Still learning</button>
              <button data-pad-first={flipped || undefined} onClick={() => rate(true)} className={`${big} flex-1 text-white`} style={{ background: "#15803d" }}>I know it</button>
            </div>
          </>
        ) : (
          <>
            <div className="flex-1 flex flex-col items-center justify-center text-center">
              <Bunny className="h-24 w-24" />
              <h2 ref={headingRef} tabIndex={-1} className="text-3xl font-bold mt-3 outline-none text-gray-900">You knew {cards.length - again.length} of {cards.length}</h2>
              <p className="text-gray-700 mt-1">{again.length ? "The rest are saved in My words." : "¡Excelente!"}</p>
              <p className="font-bold text-gray-900 mt-4">{deck.title}: you know {countKnown(known, deck.cards)} of {deck.cards.length}</p>
              <div className="w-56 mt-2"><Bar value={countKnown(known, deck.cards)} of={deck.cards.length} light /></div>
            </div>
            {again.length > 0 && <button onClick={() => start(again)} className={`${big} w-full text-white mb-1`} style={{ background: "#0A75D3" }}>Go again with {again.length === 1 ? "that word" : `those ${again.length}`}</button>}
            <button onClick={onClose} className={`${big} w-full ${again.length ? "text-gray-700" : "text-white"}`} style={again.length ? undefined : { background: "#0A75D3" }}>Done</button>
          </>
        )}
      </div>
    </div>
  )
}
