"use client"

/** Shown once today's song is finished and the words are still waiting. */
export default function ReviewRow({ count, onReview }: { count: number; onReview: () => void }) {
  return (
    <button onClick={onReview} data-testid="review-row" className="mb-3 flex min-h-[60px] w-full items-center gap-3 rounded-2xl px-4 py-2 text-left text-slate-900 active:scale-[.98] transition-transform" style={{ background: "#fff4e6", border: "2px solid #f59e42" }}>
      <span aria-hidden className="text-2xl">🧠</span>
      <span className="min-w-0 flex-1"><span className="block font-extrabold leading-tight">Review {count} {count === 1 ? "word" : "words"}</span><span className="block text-sm font-medium text-slate-700">About 1 minute</span></span>
      <span className="rounded-full px-4 py-2 font-extrabold text-white" style={{ background: "#0A75D3" }}>Start</span>
    </button>
  )
}
