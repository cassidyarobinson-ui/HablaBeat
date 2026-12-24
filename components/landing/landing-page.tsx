import { APP_STORE_URL, QR_CODE_IMAGE, SCREENS } from "@/lib/landing/content"
import BeatPreview from "./beat-preview"
import { AppStoreButton, Arrow, Phone } from "./parts"
import SongStrip from "./song-strip"
import ThreeBeats from "./three-beats"
import s from "./landing.module.css"

// To change copy, links, screenshots or songs, start in lib/landing/content.ts.
// The audio preview lives in lib/landing/preview.ts.

const vars = (v: Record<string, string>) => v as React.CSSProperties
const WRAP = "mx-auto w-full max-w-[1160px]"

// Someone who added the site to their Home Screen wants the game, not this page.
const HOME_SCREEN_TO_GAME = `if(navigator.standalone||matchMedia("(display-mode: standalone)").matches)location.replace("/play")`

const PROOF = [
  { dir: "left", color: "#3ccf7a", title: "50 original songs", body: "Every one made to teach Spanish." },
  { dir: "up", color: "#ffcb2e", title: "Learn in context", body: "Whole phrases you can use, set to a tune." },
  { dir: "right", color: "#9b5cff", title: "Built for iOS", body: "Tap, play and sing along on your iPhone." },
] as const

export default function LandingPage() {
  return (
    <div className={s.page}>
      <script dangerouslySetInnerHTML={{ __html: HOME_SCREEN_TO_GAME }} />

      {/* ── 1. HERO ── */}
      <header className="relative overflow-hidden bg-[#1464dc] px-5 text-white sm:px-8" style={vars({ "--focus": "#fff" })}>
        <nav aria-label="Main" className={`${WRAP} flex items-center justify-between gap-4 py-5`}>
          <img src="/landing/logo.webp" alt="HablaBeat" width={520} height={130} className="h-9 w-auto sm:h-12" />
          <a href="/play" className={`${s.btn} ${s.small} whitespace-nowrap`} style={vars({ "--base": "#0a3f94" })}>Play on the web</a>
        </nav>

        <div className={`${WRAP} grid items-center gap-10 pt-8 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] md:pt-4`}>
          <div className="md:pb-16">
            <h1 className="text-[clamp(3rem,7.4vw,5.75rem)]">Learn Spanish through song.</h1>
            <p className="mt-5 max-w-[30em] text-lg font-semibold leading-relaxed sm:text-xl">
              HablaBeat is a rhythm game with a Spanish soundtrack. Hit the arrows on the beat, sing along, and the words stick.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-5">
              <AppStoreButton colors={vars({ "--face": "#ffcb2e", "--base": "#b88700" })} />
              <a href="#feel-the-beat" className="py-3 text-lg font-extrabold underline decoration-[3px] underline-offset-[6px] hover:decoration-[#ffcb2e]">
                Try a quick preview
              </a>
            </div>
          </div>

          {/* Phone runs off the bottom edge on purpose. Swap the screenshot in content.ts. */}
          <div className="relative mx-auto h-[560px] w-full max-w-[440px] md:h-[min(640px,calc(100vh-110px))]" style={vars({ "--w": "clamp(230px, min(26vw, 35vh), 330px)" })}>
            <div className="absolute left-1/2 top-4 -translate-x-1/2"><Phone screens={[SCREENS.hero]} eager /></div>
            <div aria-hidden="true">
              <span className={`${s.bubble} left-0 top-[16%] -rotate-6 bg-[#ffcb2e] text-xl`}>¡canta!<small>sing!</small></span>
              <span className={`${s.bubble} right-0 top-[38%] rotate-6 bg-[#ff8a7e] text-xl`}>feliz<small>happy</small></span>
              <span className={`${s.bubble} left-0 top-[62%] rotate-3 bg-[#5fe096] text-xl`}>¡vamos!<small>let’s go!</small></span>
            </div>
            <img src="/images/me-bunny.svg" alt="" width={150} height={150} className={`${s.hop} absolute bottom-0 -right-2 z-[4] w-[104px] md:w-[130px]`} />
          </div>
        </div>
      </header>

      <main>
        {/* ── 2. LISTEN, PLAY, MASTER ── */}
        <ThreeBeats />

        {/* ── 3. FEEL THE BEAT ── */}
        <section id="feel-the-beat" className="bg-[#5a1fc4] px-5 py-20 text-white sm:px-8 md:py-28">
          <div className={WRAP}>
            <div className={`${s.reveal} mb-10 max-w-[640px]`}>
              <h2 className="text-[clamp(2.75rem,6.5vw,5rem)]">Feel the beat</h2>
              <p className="mt-4 text-lg font-semibold leading-relaxed sm:text-xl">
                Fifteen seconds, six feelings. Press play and follow the words, or tap a line to hear it again.
              </p>
            </div>
            <BeatPreview />
          </div>
        </section>

        {/* ── 4. SONGS + TRUST BAR ── */}
        <section className="overflow-hidden bg-white px-5 py-20 sm:px-8 md:py-28">
          <SongStrip />
          <ul className={`${WRAP} mt-16 grid gap-8 md:grid-cols-3`}>
            {PROOF.map((p) => (
              <li key={p.title} className="flex items-center gap-4">
                <Arrow dir={p.dir} color={p.color} size={56} />
                <div>
                  <h3 className="text-2xl">{p.title}</h3>
                  <p className="mt-1 font-semibold">{p.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>

      {/* ── 5. CLOSING CTA ── */}
      <footer className="bg-[#ffcb2e] px-5 pt-20 sm:px-8 md:pt-28">
        <div className={`${WRAP} flex items-center justify-between gap-12`}>
          <div className={s.reveal}>
            <h2 className="text-[clamp(3rem,8vw,6.5rem)]">Ready? <span lang="es">¡Vamos!</span></h2>
            <p className="mt-4 text-lg font-semibold sm:text-xl">Your first song is about two minutes long.</p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <AppStoreButton colors={vars({ "--face": "#14123a", "--base": "#b88700", "--text": "#fff" })} />
              <a href="/play" className={s.btn} style={vars({ "--base": "#b88700" })}>Play on the web</a>
            </div>
          </div>

          {/* QR code, wide screens only. Set QR_CODE_IMAGE in lib/landing/content.ts. */}
          <div className="hidden shrink-0 rounded-[32px] bg-white p-6 text-center lg:block">
            {QR_CODE_IMAGE ? (
              <img src={QR_CODE_IMAGE} alt="QR code for HablaBeat on the App Store" width={200} height={200} />
            ) : (
              <div className="grid size-[200px] place-items-center rounded-2xl border-4 border-dashed border-[#14123a]/40">
                <img src="/images/me-bunny.svg" alt="" width={120} height={120} loading="lazy" />
              </div>
            )}
            <p className="mt-4 font-extrabold">{QR_CODE_IMAGE && APP_STORE_URL ? "Scan to get the app" : "QR code coming soon"}</p>
          </div>
        </div>

        <div className={`${WRAP} mt-20 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t-4 border-[#14123a] py-6 font-bold`}>
          <img src="/landing/logo.webp" alt="HablaBeat" width={520} height={130} loading="lazy" className="h-9 w-auto" />
          <span className="flex gap-6">
            <a href="/support" className="py-2 underline-offset-4 hover:underline">Support</a>
            <a href="/privacy" className="py-2 underline-offset-4 hover:underline">Privacy</a>
          </span>
        </div>
      </footer>
    </div>
  )
}
