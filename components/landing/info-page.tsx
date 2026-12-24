import { SiteLinks } from "./parts"
import s from "./landing.module.css"

const vars = (v: Record<string, string>) => v as React.CSSProperties
const WRAP = "mx-auto w-full max-w-[1160px]"

/** Shared shell for the support and privacy pages, matching the landing page. */
export function InfoPage({ title, intro, children }: { title: string; intro: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={`${s.page} flex min-h-screen flex-col bg-[#ffcb2e]`}>
      <header className="overflow-hidden bg-[#1464dc] px-5 text-white sm:px-8" style={vars({ "--focus": "#fff" })}>
        <nav aria-label="Main" className={`${WRAP} flex items-center justify-between gap-4 py-5`}>
          <a href="/">
            <img src="/landing/logo.webp" alt="HablaBeat home" width={520} height={130} className="h-9 w-auto sm:h-12" />
          </a>
          <a href="/play" className={`${s.btn} ${s.small} whitespace-nowrap`} style={vars({ "--base": "#0a3f94" })}>Play on the web</a>
        </nav>
        <div className={`${WRAP} flex items-end justify-between gap-8 pt-10 sm:pt-14`}>
          <div className="pb-14 sm:pb-20">
            <h1 className="text-[clamp(2.75rem,7vw,5.25rem)]">{title}</h1>
            <div className="mt-5 max-w-[36em] text-lg font-semibold leading-relaxed">{intro}</div>
          </div>
          <img src="/images/me-bunny.svg" alt="" width={190} height={190} className={`${s.hop} hidden shrink-0 md:block`} />
        </div>
      </header>

      <main className="flex-1 bg-white px-5 py-10 sm:px-8 md:py-16">
        <div className={WRAP}>{children}</div>
      </main>

      <footer className="px-5 sm:px-8">
        <div className={WRAP}><SiteLinks /></div>
      </footer>
    </div>
  )
}

/** One topic: heading on the left, text on the right. Stacks on phones. */
export function Topic({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={`${s.topic} grid gap-3 border-t-4 border-[#14123a] py-8 first:border-t-0 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-10 md:py-10`}>
      <h2 className="text-[1.75rem] md:text-[2rem]">{title}</h2>
      <div className="max-w-[40em] space-y-4 text-[17px] font-medium leading-relaxed">{children}</div>
    </section>
  )
}
