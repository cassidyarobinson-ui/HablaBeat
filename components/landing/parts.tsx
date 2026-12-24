import { APP_STORE_URL, type Screen } from "@/lib/landing/content"
import s from "./landing.module.css"

/** iPhone frame. Pass several screens plus `active` to crossfade between them. */
export function Phone({ screens, active = 0, eager = false }: { screens: Screen[]; active?: number; eager?: boolean }) {
  return (
    <div className={s.phone}>
      <div className={s.screen}>
        <span className={s.island} />
        {screens.map((sc, i) => (
          <div key={sc.src} className={`${s.shot} ${i === active ? "" : s.off}`} style={{ background: sc.bar }} aria-hidden={i !== active}>
            <img src={sc.src} alt={sc.alt} width={780} height={1688} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} decoding="async" />
          </div>
        ))}
      </div>
    </div>
  )
}

/** App Store button. Set the link in lib/landing/content.ts. */
export function AppStoreButton({ colors }: { colors?: React.CSSProperties }) {
  const label = (
    <>
      <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <rect x="6" y="2" width="12" height="20" rx="3" />
        <path d="M12 7v7m-3-3 3 3 3-3" />
      </svg>
      <span className="text-left">
        <span className="block text-[13px] font-semibold">{APP_STORE_URL ? "Download on the" : "Coming soon to the"}</span>
        <span className="block text-xl">App Store</span>
      </span>
    </>
  )
  return APP_STORE_URL ? (
    <a href={APP_STORE_URL} className={s.btn} style={colors}>{label}</a>
  ) : (
    <span className={`${s.btn} ${s.soon}`} style={colors}>{label}</span>
  )
}

const TURN = { left: 0, up: 90, right: 180, down: 270 }

/** The rounded arrow from the game's hit line. */
export function Arrow({ dir, color, size = 44 }: { dir: keyof typeof TURN; color: string; size?: number }) {
  return (
    <svg viewBox="0 0 44 44" width={size} height={size} aria-hidden="true" style={{ transform: `rotate(${TURN[dir]}deg)` }}>
      <path d="M10 22 32 9v26Z" fill={color} stroke={color} strokeWidth="7" strokeLinejoin="round" />
    </svg>
  )
}

/** Logo and page links at the bottom of every marketing page. */
export function SiteLinks() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-6 font-bold">
      <a href="/">
        <img src="/landing/logo.webp" alt="HablaBeat home" width={520} height={130} loading="lazy" className="h-9 w-auto" />
      </a>
      <span className="flex gap-6">
        <a href="/support" className="py-2 underline-offset-4 hover:underline">Support</a>
        <a href="/privacy" className="py-2 underline-offset-4 hover:underline">Privacy</a>
      </span>
    </div>
  )
}
