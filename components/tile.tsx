"use client"

/** A small square button for the Practice row on phones. */
export default function Tile({ icon, title, note, onClick, testId }: { icon: string; title: string; note: string; onClick: () => void; testId?: string }) {
  return (
    <button onClick={onClick} data-testid={testId} className="flex min-h-[92px] flex-col items-center justify-center rounded-2xl px-1 py-2.5 text-center text-slate-900 active:scale-95 transition-transform" style={{ background: "#f3f5f8" }}>
      <span aria-hidden className="text-2xl leading-none">{icon}</span>
      <span className="mt-1.5 text-sm font-semibold leading-tight">{title}</span>
      <span className="text-xs text-slate-600">{note}</span>
    </button>
  )
}
