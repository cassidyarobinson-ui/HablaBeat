"use client"

import { useEffect, useState } from "react"
import { useWide } from "@/lib/use-wide"
import { useNewClothes } from "@/lib/visited"

export type NavTab = "dashboard" | "map" | "passport" | "cards" | "closet"

// Outline when idle, filled in when selected. `cut` lines are drawn in white over the filled shape.
const TABS: { id: NavTab; label: string; shape: React.ReactNode; cut?: React.ReactNode }[] = [
  { id: "dashboard", label: "Home", shape: <path d="M9.4 20.8v-5.2a2.6 2.6 0 0 1 5.2 0v5.2h4.2a1.9 1.9 0 0 0 1.9-1.9v-8.1a3 3 0 0 0-1.1-2.3l-5.7-4.7a3 3 0 0 0-3.8 0L4.4 8.5a3 3 0 0 0-1.1 2.3v8.1a1.9 1.9 0 0 0 1.9 1.9Z" /> },
  { id: "map", label: "Map", shape: <path d="M3.5 6.6 9 4l6 2.6L20.5 4v13.4L15 20l-6-2.6L3.5 20z" />, cut: <path d="M9 4v13.4M15 6.6V20" /> },
  { id: "passport", label: "Progress", shape: <><rect x="3.2" y="13" width="2.8" height="7.5" rx=".9" /><rect x="10.6" y="8.2" width="2.8" height="12.3" rx=".9" /><rect x="18" y="3.5" width="2.8" height="17" rx=".9" /></> },
  { id: "cards", label: "Flashcards", shape: <><path d="M7.5 6.5v-2a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-2" fill="none" /><rect x="3.5" y="6.5" width="14" height="14" rx="1.6" /></>, cut: <path d="M7.5 11.5h6M7.5 15.5h3.5" /> },
  { id: "closet", label: "Bunny's closet", shape: <path d="M8.6 3.6 3.2 6.5a.9.9 0 0 0-.4 1.2l1.6 3.1a.9.9 0 0 0 1.2.4l1.6-.8v8.9a1.2 1.2 0 0 0 1.2 1.2h7.2a1.2 1.2 0 0 0 1.2-1.2v-8.9l1.6.8a.9.9 0 0 0 1.2-.4l1.6-3.1a.9.9 0 0 0-.4-1.2l-5.4-2.9a3.4 3.4 0 0 1-6.8 0Z" /> },
]

/** New clothes are waiting. */
const NewDot = () => <span data-testid="new-dot" className="absolute -right-1.5 -top-1 h-3.5 w-3.5 rounded-full" style={{ background: "#E11D48", border: "2px solid #fff" }} />

type Props = { tab: NavTab; onChange: (tab: NavTab) => void }

export default function BottomNav(p: Props) {
  return useWide() ? <WideNav {...p} /> : <PhoneNav {...p} />
}

/** The Passport page is called Progress on phones, to match its tab. */
export const ProgressTitle = () => <>{useWide() ? "Passport" : "Progress"}</>

const WIDE_TABS: { id: NavTab; icon: string; label: string }[] = [
  { id: "map", icon: "🗺️", label: "Explore" },
  { id: "passport", icon: "📘", label: "Passport" },
  { id: "cards", icon: "🃏", label: "Flashcards" },
  { id: "closet", icon: "👕", label: "Closet" },
]

/** Computers: four tabs. Explore is the map; a country's page sits inside it. */
function WideNav({ tab, onChange }: Props) {
  const fresh = useNewClothes().length > 0
  const current = tab === "dashboard" ? "map" : tab
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 bg-white pb-safe-bottom" style={{ borderTop: "1px solid #dfe5ee" }}>
      <div className="mx-auto grid max-w-lg grid-cols-4">
        {WIDE_TABS.map((t) => (
          <button key={t.id} aria-current={t.id === current ? "page" : undefined}
            onClick={() => { onChange(t.id); window.scrollTo(0, 0) }}
            className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform">
            <span className={`relative text-2xl leading-none ${t.id === current ? "" : "opacity-80"}`} aria-hidden>{t.icon}{t.id === "closet" && fresh && <NewDot />}</span>
            <span className="text-[13px] font-medium" style={{ color: t.id === current ? "#0A66B8" : "#475569" }}>{t.label}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}

/** How much room a phone page leaves for the floating bar, above the space the page already keeps for the home bar. */
export const BAR_ROOM = "calc(82px - min(24px, env(safe-area-inset-bottom)))"

// Where the highlight was last, so it can glide to the next tab
let lastTab = -1

/** Phones: a floating glass bar with the five main places in the app. */
function PhoneNav({ tab, onChange }: Props) {
  const fresh = useNewClothes().length > 0
  const at = TABS.findIndex((t) => t.id === tab)
  const [spot, setSpot] = useState(lastTab < 0 ? at : lastTab)
  useEffect(() => {
    lastTab = at
    const f = requestAnimationFrame(() => setSpot(at))
    return () => cancelAnimationFrame(f)
  }, [at])
  return (
    <nav aria-label="Main" data-pad-up='nav[aria-label="Your route"] [aria-current]' className="glass-bar fixed inset-x-4 z-40 mx-auto max-w-[420px] rounded-full p-1" style={{ bottom: "max(12px, calc(env(safe-area-inset-bottom) - 12px))" }}>
      <div className="relative grid grid-cols-5">
        <span aria-hidden className="glass-spot absolute inset-y-0 left-0 w-1/5 rounded-full" style={{ transform: `translateX(${spot * 100}%)` }} />
        {TABS.map((t) => {
          const on = t.id === tab
          return (
            <button key={t.id} aria-current={on ? "page" : undefined}
              onClick={() => { onChange(t.id); window.scrollTo(0, 0) }}
              aria-label={t.id === "closet" && fresh ? `${t.label}, new clothes` : t.label} className="relative flex min-h-[50px] items-center justify-center text-slate-950 active:scale-90 transition-transform">
              <svg width="28" height="28" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {t.shape}
                {t.cut && <g fill="none" stroke={on ? "#fff" : "currentColor"}>{t.cut}</g>}
              </svg>
              {t.id === "closet" && fresh && <span aria-hidden className="absolute left-1/2 top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2"><NewDot /></span>}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
