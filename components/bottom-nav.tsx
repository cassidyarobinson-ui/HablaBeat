"use client"

export type NavTab = "dashboard" | "map" | "passport" | "cards"

// Outline when idle, filled in when selected. `cut` lines are drawn in white over the filled shape.
const TABS: { id: NavTab; label: string; shape: React.ReactNode; cut?: React.ReactNode }[] = [
  { id: "dashboard", label: "Home", shape: <path d="M3.5 10.6 12 3.5l8.5 7.1v8.9a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z" />, cut: <path d="M9.5 20.5v-6h5v6" /> },
  { id: "map", label: "Map", shape: <path d="M3.5 6.6 9 4l6 2.6L20.5 4v13.4L15 20l-6-2.6L3.5 20z" />, cut: <path d="M9 4v13.4M15 6.6V20" /> },
  { id: "passport", label: "Progress", shape: <><rect x="3.5" y="12.5" width="4.2" height="8" rx="1" /><rect x="9.9" y="8" width="4.2" height="12.5" rx="1" /><rect x="16.3" y="3.5" width="4.2" height="17" rx="1" /></> },
  { id: "cards", label: "Flashcards", shape: <><path d="M7.5 6.5v-2a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-2" fill="none" /><rect x="3.5" y="6.5" width="14" height="14" rx="1.6" /></>, cut: <path d="M7.5 11.5h6M7.5 15.5h3.5" /> },
]

/** The four main places in the app. */
export default function BottomNav({ tab, onChange }: { tab: NavTab; onChange: (tab: NavTab) => void }) {
  return (
    // Sits a little into the space beside the iPhone's home bar, so the icons are low and easy to reach.
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 bg-white" style={{ borderTop: "1px solid #e2e8f0", paddingBottom: "max(0px, calc(env(safe-area-inset-bottom) - 14px))" }}>
      <div className="mx-auto grid max-w-md grid-cols-4">
        {TABS.map((t) => {
          const on = t.id === tab
          return (
            <button key={t.id} aria-current={on ? "page" : undefined}
              onClick={() => { onChange(t.id); window.scrollTo(0, 0) }}
              className={`flex min-h-[56px] flex-col items-center justify-end gap-1 pb-1.5 active:scale-90 transition-transform ${on ? "text-slate-950" : "text-slate-600"}`}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {t.shape}
                {t.cut && <g fill="none" stroke={on ? "#fff" : "currentColor"}>{t.cut}</g>}
              </svg>
              <span className={`text-[11px] leading-none ${on ? "font-semibold" : "font-medium"}`}>{t.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
