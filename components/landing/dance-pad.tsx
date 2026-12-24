import { DANCE } from "@/lib/landing/content"
import { Arrow } from "./parts"
import s from "./landing.module.css"

const PADS = [
  { dir: "up", color: "#ffcb2e", spot: "col-start-2 row-start-1" },
  { dir: "left", color: "#3ccf7a", spot: "col-start-1 row-start-2" },
  { dir: "right", color: "#9b5cff", spot: "col-start-3 row-start-2" },
  { dir: "down", color: "#ff6f61", spot: "col-start-2 row-start-3" },
] as const

/** "Dance it on your TV". Words and picture live in lib/landing/content.ts. */
export default function DancePad() {
  return (
    <section id="dance" className="overflow-hidden bg-[#3ccf7a] px-5 py-20 sm:px-8 md:py-28">
      <div className="mx-auto grid w-full max-w-[1160px] items-center gap-14 md:grid-cols-2">
        <div className={s.reveal}>
          <h2 className="text-[clamp(2.75rem,6.5vw,5rem)]">{DANCE.title}</h2>
          <p className="mt-4 text-lg font-semibold leading-relaxed sm:text-xl">{DANCE.body}</p>
          <ol className="mt-7 space-y-4 text-lg font-bold">
            {DANCE.steps.map((step, i) => (
              <li key={step} className="flex items-center gap-4">
                <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#14123a] text-xl text-white">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
          <a href="/play" className={`${s.btn} mt-9`} style={{ "--base": "#14123a" } as React.CSSProperties}>Dance on the web</a>
          <p className="mt-5 font-semibold">{DANCE.note}</p>
        </div>

        <div>
          <div className="rounded-[24px] bg-[#0b0a1c] p-3 sm:p-4">
            <img src={DANCE.screen.src} alt={DANCE.screen.alt} width={1280} height={720} loading="lazy" decoding="async" className="block h-auto w-full rounded-[14px]" />
          </div>
          <div aria-hidden="true" className="mx-auto h-5 w-28 bg-[#0b0a1c]" />
          <div aria-hidden="true" className="mx-auto h-3 w-56 rounded-full bg-[#0b0a1c]" />

          {/* The pad, laid on the floor in front of the TV */}
          <div aria-hidden="true" className="mx-auto mt-4 w-[min(78%,340px)] [perspective:700px]">
            <div className="relative grid grid-cols-3 gap-2 rounded-3xl bg-[#14123a] p-3 [transform:rotateX(48deg)]">
              {PADS.map((p) => (
                <span key={p.dir} className={`${p.spot} grid aspect-square place-items-center rounded-2xl bg-white`}><Arrow dir={p.dir} color={p.color} size={56} /></span>
              ))}
              <span className="col-start-2 row-start-2 grid aspect-square place-items-center">
                <img src="/images/me-bunny.svg" alt="" width={90} height={90} loading="lazy" className="w-4/5" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
