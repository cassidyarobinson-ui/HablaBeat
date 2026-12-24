"use client"

import { useEffect, useRef, useState } from "react"
import { useGamepad } from "@/hooks/use-gamepad"
import { useKeyboardNav } from "@/hooks/use-keyboard-nav"
import Bunny from "./bunny"
import { addDays, dayKey, useDaily } from "@/lib/daily"
import { getReminder, isPreview, setReminder, type Reminder } from "@/lib/reminders"

export type Celebration =
  | { kind: "streak"; streak: number; saved: boolean }
  | { kind: "stamp"; country: string }
  | { kind: "reminder" }

const primary = "mt-6 min-h-[56px] w-full rounded-2xl text-lg font-black text-white active:scale-95 transition-transform"
const blue = { background: "#0A75D3" }

function Screen({ label, background, children }: { label: string; background: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { box.current?.focus() }, [])
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} data-testid="celebration" className="fixed inset-0 z-[320] safe-screen overflow-y-auto text-slate-900 outline-none" style={{ background }}>
      <div className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center px-6 py-6 text-center">{children}</div>
    </div>
  )
}

/** Lets a dance pad or the → key move on, after a pause so the song's last steps don't. */
function usePadContinue(go: () => void) {
  const from = useRef(Date.now())
  const press = (b: string, keys: string[]) => { if (keys.includes(b) && Date.now() - from.current > 1500) go() }
  useGamepad({ enabled: true, onPress: (b) => press(b, ["right", "start"]) })
  useKeyboardNav({ onPress: (b) => press(b, ["right"]) })
}

function StreakScreen({ streak, saved, onNext }: { streak: number; saved: boolean; onNext: () => void }) {
  const d = useDaily()
  usePadContinue(onNext)
  const monday = addDays(dayKey(), -((new Date().getDay() + 6) % 7))
  return (
    <Screen label={`${streak} day streak`} background="linear-gradient(#fff7ed,#fed7aa)">
      <span aria-hidden className="streak-pop text-[110px] leading-none">🔥</span>
      <h1><span className="block text-8xl font-black leading-none" style={{ color: "#c2410c" }}>{streak}</span><span className="mt-2 block text-3xl font-black">day streak!</span></h1>
      <p className="mt-1 font-semibold text-slate-700">{streak === 1 ? "You finished a song. Your streak starts today." : "You finished today's song."}</p>
      <ul className="mt-6 flex gap-1.5 min-[380px]:gap-2">
        {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((name, i) => {
          const day = addDays(monday, i)
          const done = d.days.includes(day), off = d.saved.includes(day)
          return (
            <li key={name} className="flex flex-col items-center gap-1.5 text-sm font-extrabold">
              <span className="grid h-8 w-8 place-items-center rounded-full text-lg min-[380px]:h-10 min-[380px]:w-10" style={done ? { background: "#c2410c", color: "#fff" } : { background: "#fff" }}>
                <span aria-hidden>{done ? "✓" : off ? "🧊" : ""}</span><span className="sr-only">{name}{done ? ", done" : off ? ", day off" : ""}</span>
              </span>
              <span aria-hidden>{name[0]}</span>
            </li>
          )
        })}
      </ul>
      <div className="mt-6 flex w-full items-center gap-3 rounded-3xl bg-white p-4 text-left">
        <span aria-hidden className="text-3xl">🧊</span>
        <div><h2 className="font-extrabold">{saved ? "We saved your streak" : "One day off is okay"}</h2><p className="text-[15px] font-medium text-slate-700">{saved ? "You missed a day, and it still counts." : "Miss one day a week and your streak stays safe."}</p></div>
      </div>
      <button onClick={onNext} className={primary} style={blue}>Continue</button>
    </Screen>
  )
}

export type StampInfo = { country: string; flag: string; songs: number; stamps: number; countries: number; next: string | null }

/** A square picture of the stamp, ready to send to a friend. */
function drawStamp(s: StampInfo): Promise<Blob | null> {
  const c = document.createElement("canvas")
  c.width = c.height = 1080
  const g = c.getContext("2d")
  if (!g) return Promise.resolve(null)
  const font = getComputedStyle(document.body).fontFamily
  const sky = g.createLinearGradient(0, 0, 0, 1080)
  sky.addColorStop(0, "#dbeafe"); sky.addColorStop(0.6, "#fce7f3"); sky.addColorStop(1, "#fef3c7")
  g.fillStyle = sky
  g.fillRect(0, 0, 1080, 1080)
  g.textAlign = "center"
  g.save()
  g.translate(540, 450)
  g.rotate(-0.1)
  g.fillStyle = "#fff"; g.strokeStyle = "#263f8f"; g.lineWidth = 16
  g.beginPath(); g.roundRect(-360, -250, 720, 500, 70); g.fill(); g.stroke()
  g.fillStyle = "#263f8f"
  g.font = `200px ${font}`; g.fillText(s.flag, 0, 10)
  g.font = `900 ${s.country.length > 14 ? 50 : 72}px ${font}`; g.fillText(s.country.toUpperCase(), 0, 115)
  g.font = `900 44px ${font}`; g.fillText("★ STAMPED ★", 0, 190)
  g.restore()
  g.fillStyle = "#0f172a"
  g.font = `900 54px ${font}`; g.fillText(`${s.stamps} of ${s.countries} stamps in my passport`, 540, 880)
  g.font = `700 42px ${font}`; g.fillText("Learning Spanish with songs · hablabeat.com", 540, 960)
  return new Promise((r) => c.toBlob(r, "image/png"))
}

function StampScreen({ stamp, onNext }: { stamp: StampInfo; onNext: () => void }) {
  usePadContinue(onNext)
  const picture = useRef<Blob | null>(null)
  const [note, setNote] = useState("")
  useEffect(() => { void drawStamp(stamp).then((b) => { picture.current = b }) }, [stamp])
  const share = async () => {
    const text = `I finished ${stamp.country} on HablaBeat! ${stamp.flag} https://hablabeat.com`
    const file = picture.current && new File([picture.current], "hablabeat-stamp.png", { type: "image/png" })
    try {
      if (file && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text })
      else if (navigator.share) await navigator.share({ text })
      else if (picture.current) {
        const a = document.createElement("a")
        a.href = URL.createObjectURL(picture.current)
        a.download = "hablabeat-stamp.png"
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 5000)
        setNote("Saved your stamp picture.")
      }
    } catch { /* The player closed the share sheet. */ }
  }
  return (
    <Screen label={`${stamp.country} complete`} background="linear-gradient(#dbeafe,#fce7f3 60%,#fef3c7)">
      <p className="text-sm font-extrabold uppercase tracking-wide text-slate-700">Country complete</p>
      <h1 className="mt-1 text-4xl font-black">¡{stamp.country}!</h1>
      <div className="my-6" style={{ transform: "rotate(-6deg)" }}>
        <div className="stamp-drop flex flex-col items-center rounded-3xl bg-white px-9 py-5" style={{ border: "5px solid #263f8f", color: "#263f8f" }}>
          <span aria-hidden className="text-7xl leading-none">{stamp.flag}</span>
          <b className="mt-1.5 text-xl font-black uppercase">{stamp.country}</b>
          <span className="mt-1.5 rounded-full px-4 py-1 text-sm font-black text-white" style={{ background: "#263f8f" }}>STAMPED</span>
        </div>
      </div>
      <Bunny className="bunny-dance h-28 w-28" />
      <p className="mt-3 font-semibold text-slate-700">{stamp.songs} {stamp.songs === 1 ? "song" : "songs"} · {stamp.stamps} of {stamp.countries} stamps</p>
      <button onClick={onNext} className={primary} style={blue}>{stamp.next ? `Next stop: ${stamp.next}` : "Continue"}</button>
      <button onClick={share} className="mt-2.5 min-h-[52px] w-full rounded-2xl bg-white text-lg font-black active:scale-95 transition-transform">Share my stamp</button>
      <p aria-live="polite" className="mt-2 min-h-6 font-semibold">{note}</p>
    </Screen>
  )
}

const TIMES: { icon: string; name: string; at: Reminder }[] = [
  { icon: "☀️", name: "Morning", at: { hour: 8, minute: 0 } },
  { icon: "🌤️", name: "After school or work", at: { hour: 16, minute: 0 } },
  { icon: "🌙", name: "Evening", at: { hour: 19, minute: 30 } },
]
export const clock = (r: Reminder) => new Date(2000, 0, 1, r.hour, r.minute).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })

export function ReminderScreen({ onNext }: { onNext: () => void }) {
  const { songDone } = useDaily()
  usePadContinue(onNext)
  const [saved] = useState(getReminder)
  const [at, setAt] = useState<Reminder>(saved ?? TIMES[1].at)
  const [blocked, setBlocked] = useState(false)
  const [busy, setBusy] = useState(false)
  const same = (a: Reminder) => a.hour === at.hour && a.minute === at.minute
  const go = async (r: Reminder | null) => {
    setBusy(true)
    const ok = await setReminder(r, songDone).catch(() => false)
    setBusy(false)
    if (ok) onNext()
    else setBlocked(true)
  }
  return (
    <Screen label="Daily reminder" background="linear-gradient(#fff,#e3effb)">
      <Bunny className="h-36 w-36" />
      <h1 className="mt-2 text-3xl font-black">Want a song a day?</h1>
      <p className="mt-1 font-semibold text-slate-700">Pick a time and I&apos;ll remind you.</p>
      <div role="radiogroup" aria-label="Reminder time" className="mt-5 w-full space-y-2.5">
        {TIMES.map((t) => (
          <button key={t.name} role="radio" aria-checked={same(t.at)} onClick={() => setAt(t.at)} className="flex min-h-[56px] w-full items-center gap-2.5 rounded-2xl px-4 text-left font-extrabold" style={same(t.at) ? { background: "#e6f1fd", border: "2px solid #0A75D3" } : { background: "#fff", border: "2px solid #d5dfec" }}>
            <span aria-hidden>{t.icon}</span><span className="flex-1">{t.name}</span><span className="font-semibold text-slate-700">{clock(t.at)}</span>
          </button>
        ))}
      </div>
      {blocked && <p role="alert" className="mt-4 font-semibold">Notifications are off for HablaBeat. You can turn them on in your iPhone&apos;s Settings.</p>}
      {isPreview() && <p className="mt-4 text-sm font-semibold text-slate-700">Preview: reminders only arrive in the iPhone app.</p>}
      <button disabled={busy} onClick={() => go(at)} className={primary} style={blue}>Remind me</button>
      {saved && <button disabled={busy} onClick={() => go(null)} className="mt-1 min-h-[48px] px-6 font-extrabold" style={{ color: "#075AA3" }}>Turn off reminders</button>}
      <button onClick={onNext} className="mt-1 min-h-[48px] px-6 font-extrabold" style={{ color: "#075AA3" }}>{saved ? "Close" : "Not now"}</button>
    </Screen>
  )
}

export default function CelebrationView({ item, stamp, onNext }: { item: Celebration; stamp: (country: string) => StampInfo; onNext: () => void }) {
  const [info] = useState(() => (item.kind === "stamp" ? stamp(item.country) : null))
  if (item.kind === "streak") return <StreakScreen streak={item.streak} saved={item.saved} onNext={onNext} />
  if (info) return <StampScreen stamp={info} onNext={onNext} />
  return <ReminderScreen onNext={onNext} />
}
