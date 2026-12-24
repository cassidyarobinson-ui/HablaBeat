"use client"

import Bunny from "./bunny"

const Step = ({ icon, title, note, done, onClick }: { icon: string; title: string; note: string; done: boolean; onClick?: () => void }) => (
  <button onClick={onClick} disabled={!onClick} className="mt-2.5 flex min-h-[64px] w-full items-center gap-3 rounded-2xl bg-white p-3 text-left enabled:active:scale-[.98] transition-transform">
    <span aria-hidden className="text-2xl">{icon}</span>
    <span className="min-w-0 flex-1"><span className="block font-extrabold leading-tight">{title}</span><span className="block text-sm font-medium text-slate-700">{note}</span></span>
    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full font-black text-white ${done ? "bg-green-700" : "border-[3px] border-slate-300"}`}>{done && <><span aria-hidden>✓</span><span className="sr-only">Done</span></>}</span>
  </button>
)

export default function TodayCard({ song, songDone, reviewDone, reviewCount, minutes, onSong, onReview }: {
  song: { title: string; topic: string }
  songDone: boolean; reviewDone: boolean
  /** Words ready to review. 0 until a song has been finished. */
  reviewCount: number
  minutes: number
  onSong: () => void; onReview: () => void
}) {
  const reviewNext = songDone && !reviewDone && reviewCount > 0
  const allDone = songDone && (reviewDone || reviewCount === 0)
  if (allDone) return (
    <section aria-label="Today" data-testid="today" className="mb-4 flex items-center gap-3 rounded-3xl px-4 py-2.5 text-slate-900" style={{ background: "#fff4e6", border: "2px solid #f59e42" }}>
      <Bunny className="h-14 w-14 shrink-0" />
      <div><h2 className="text-xl font-black leading-tight">¡Muy bien! All done.</h2><p className="font-medium text-slate-700">See you tomorrow, or keep playing.</p></div>
    </section>
  )
  return (
    <section aria-label="Today" data-testid="today" className="mb-4 rounded-3xl p-4 text-slate-900 lg:grid lg:grid-cols-2 lg:items-center lg:gap-8 lg:px-8" style={{ background: "#fff4e6", border: "2px solid #f59e42" }}>
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <p className="text-sm font-extrabold uppercase tracking-wide text-slate-700">{`Today · about ${minutes} ${minutes === 1 ? "minute" : "minutes"}`}</p>
          <h2 className="mt-0.5 text-2xl font-black leading-tight">{songDone ? "Now lock in the words" : "¡Hola! Ready to sing?"}</h2>
        </div>
        <Bunny className="h-20 w-20 shrink-0 lg:h-32 lg:w-32" />
      </div>
      <div>
        <Step icon="🎵" title={`1. ${song.title}`} note={song.topic} done={songDone} onClick={songDone ? undefined : onSong} />
        <Step icon="🧠" title={`2. Review ${reviewDone ? "your" : reviewCount || 5} words`} note={reviewCount > 0 || reviewDone ? "From songs you've played" : "Opens after your first song"} done={reviewDone} onClick={!reviewDone && reviewCount > 0 ? onReview : undefined} />
          <button onClick={reviewNext ? onReview : onSong} data-testid="today-go" className="mt-3 min-h-[54px] w-full rounded-2xl text-lg font-extrabold text-white active:scale-[.98] transition-transform" style={{ background: "#0A75D3" }}>
            {reviewNext ? "Review words" : <><span aria-hidden>▶</span> ¡Vamos!</>}
          </button>
      </div>
    </section>
  )
}
