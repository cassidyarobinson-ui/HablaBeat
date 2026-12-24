"use client"

/** Shown once today's song is finished and the words are still waiting. */
export default function ReviewRow({ count, onReview }: { count: number; onReview: () => void }) {
  return (
    <button onClick={onReview} data-testid="review-row" className="mb-3 flex min-h-[52px] w-full items-center gap-3 rounded-2xl px-3 py-1.5 text-left lg:absolute lg:left-1/2 lg:top-1.5 lg:mb-0 lg:min-h-[46px] lg:w-80 lg:-translate-x-1/2 lg:py-1 text-slate-900 active:scale-[.98] transition-transform" style={{ background: "#fff4e6", border: "2px solid #f59e42" }}>
      <span aria-hidden className="text-2xl">🧠</span>
      <span className="min-w-0 flex-1"><span className="block font-semibold leading-tight">Review {count} {count === 1 ? "word" : "words"}</span><span className="block text-sm text-slate-700">About 1 minute</span></span>
      <span className="rounded-full px-4 py-1.5 text-sm font-semibold text-white" style={{ background: "#0A75D3" }}>Start</span>
    </button>
  )
}
