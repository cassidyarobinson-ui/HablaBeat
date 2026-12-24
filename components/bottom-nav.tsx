"use client"

export type NavTab = "map" | "passport" | "cards"

const TABS: { id: NavTab; icon: string; label: string }[] = [
  { id: "map", icon: "🗺️", label: "Explore" },
  { id: "passport", icon: "📘", label: "Passport" },
  { id: "cards", icon: "🃏", label: "Flashcards" },
]

/** The three main places in the app. Explore is the map; a country's page sits inside it. */
export default function BottomNav({ tab, onChange }: { tab: NavTab; onChange: (tab: NavTab) => void }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 bg-white pb-safe-bottom" style={{ borderTop: "1px solid #dfe5ee" }}>
      <div className="mx-auto grid max-w-md grid-cols-3">
        {TABS.map((t) => (
          <button key={t.id} aria-current={t.id === tab ? "page" : undefined}
            onClick={() => { onChange(t.id); window.scrollTo(0, 0) }}
            className="flex min-h-[68px] flex-col items-center justify-center gap-1 lg:min-h-[56px] lg:gap-0.5 active:scale-95 transition-transform">
            <span className={`text-2xl leading-none ${t.id === tab ? "" : "opacity-80"}`} aria-hidden>{t.icon}</span>
            <span className="text-[13px] font-medium" style={{ color: t.id === tab ? "#0A66B8" : "#475569" }}>{t.label}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}
