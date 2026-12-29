"use client"

/** Shown once today's song is finished and the words are still waiting: a pill on the painting, or in the header on computers. */
export default function ReviewRow({ count, onReview }: { count: number; onReview: () => void }) {
  return (
    <button onClick={onReview} data-testid="review-row" aria-label={`Review ${count} ${count === 1 ? "word" : "words"}, about 1 minute`} className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-full px-3.5 text-sm font-semibold text-slate-900 active:scale-[.98] transition-transform lg:absolute lg:left-1/2 lg:top-1.5 lg:-translate-x-1/2 lg:px-5" style={{ background: "#fff4e6", border: "1.5px solid #f59e42" }}>
      <span aria-hidden className="text-lg leading-none">🧠</span> Review {count}<span className="hidden lg:inline">{count === 1 ? "word" : "words"}</span>
    </button>
  )
}
