"use client"

import { useEffect, useRef, useState } from "react"
import { loadPadMapping, useGamepad, type PadDirection, type PadMapping } from "@/hooks/use-gamepad"
import { isApp } from "@/lib/songs/downloads"
import { getTvView, setTvView } from "@/lib/tv-view"
import PadSetup, { PAD_ARROW, PAD_SPOT } from "./pad-setup"

const COLOR: Record<PadDirection, string> = { left: "#22c55e", down: "#ef4444", up: "#facc15", right: "#a855f7" }
const KEYS: Record<string, PadDirection> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }

/** Check a pad works before dancing, and how to get HablaBeat on a TV. */
export default function DancePadView({ onPickSong, doneLabel = "Pick a song" }: { onPickSong: () => void; doneLabel?: string }) {
  const app = isApp()
  const [mapping, setMapping] = useState<PadMapping | null>(null)
  const [setup, setSetup] = useState(false)
  const [lit, setLit] = useState<PadDirection | null>(null)
  const [found, setFound] = useState<"controller" | "keyboard" | null>(null)
  const [tv, setTv] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    setMapping(loadPadMapping())
    setTv(getTvView())
    return () => clearTimeout(timer.current)
  }, [])

  const flash = (d: PadDirection) => {
    setLit(d)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setLit(null), 350)
  }
  useGamepad({
    enabled: !setup,
    padMapping: mapping,
    onRawPress: () => setFound("controller"),
    onPress: (b) => { if (b !== "start" && b !== "select") flash(b) },
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const d = KEYS[e.key]
      if (!d) return
      e.preventDefault()
      setFound((f) => f ?? "keyboard")
      flash(d)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const card = "rounded-2xl bg-white p-4 mt-4"
  const edge = { border: "1px solid #dfe7f3" }

  return (
    <div className="px-4 pt-4 pb-16 max-w-md mx-auto text-gray-900" data-testid="dance-pad">
      <section className="rounded-2xl bg-white p-5 text-center" style={edge}>
        <h2 className="font-black text-xl" aria-live="polite">{found ? "Your pad is connected" : "Connect your pad, then step on any arrow"}</h2>
        <p className="text-gray-700 mt-1">{found ? "Each arrow should light up when you step on it." : "The arrows light up when it works."}</p>
        <div className="grid grid-cols-3 gap-2 w-56 mx-auto mt-4" aria-hidden>
          {(Object.keys(PAD_ARROW) as PadDirection[]).map((d) => (
            <div key={d} data-lit={lit === d} className={`${PAD_SPOT[d]} aspect-square rounded-2xl grid place-items-center text-4xl font-black transition-transform ${lit === d ? "scale-105" : ""}`}
              style={{ background: lit === d ? COLOR[d] : "#e8eef8", color: "#0f172a" }}>{PAD_ARROW[d]}</div>
          ))}
        </div>
        {found && <button onClick={onPickSong} className="w-full min-h-[52px] mt-5 rounded-full font-black text-white active:scale-95 transition-transform" style={{ background: "#0A75D3" }}>{doneLabel}</button>}
        {found === "controller" && <button onClick={() => setSetup(true)} className="w-full min-h-[48px] mt-1 rounded-full font-bold text-gray-700">Wrong arrow lights up? Set up pad</button>}
      </section>

      <section className={card} style={edge}>
        <h2 className="font-black">Use the pad for everything</h2>
        <ul className="mt-2 space-y-1.5 text-gray-800">
          <li><b>One arrow</b> moves the orange outline.</li>
          <li><b>← and → together</b> select.</li>
          <li><b>↑ and ↓ together</b> go back.</li>
          <li><b>During a song</b>, stand on ← and → until it pauses.</li>
          <li><b>In the bunny game</b>, ↑ hops, ↓ dives, and ← → run. Stand on ↑ and ↓ to leave.</li>
        </ul>
      </section>

      {app && (
        <label className={`${card} flex items-center gap-3 min-h-[64px]`} style={edge}>
          <span className="flex-1"><span className="block font-black">TV view</span><span className="block text-sm text-gray-700">Turns songs sideways to fill the TV</span></span>
          <input type="checkbox" role="switch" checked={tv} onChange={(e) => { setTv(e.target.checked); setTvView(e.target.checked) }} className="w-7 h-7 accent-[#0A75D3]" />
        </label>
      )}

      <section className={card} style={edge}>
        <h2 className="font-black">Put it on your TV</h2>
        <ol className="mt-2 space-y-2 list-decimal pl-5 text-gray-800">
          {app ? (
            <>
              <li>Use an HDMI adapter made for your iPhone. Or open Control Center, tap Screen Mirroring and pick your TV.</li>
              <li>Turn on TV view above, then pick a song.</li>
              <li>A cable keeps the steps closest to the music. Wireless can lag.</li>
            </>
          ) : (
            <>
              <li>Connect your computer to the TV with an HDMI cable.</li>
              <li>Plug the pad into the computer.</li>
              <li>Make this window full screen, then pick a song.</li>
            </>
          )}
        </ol>
      </section>

      {app && (
        <section className={card} style={edge}>
          <h2 className="font-black">Nothing lights up?</h2>
          <p className="mt-1 text-gray-800">iPhone only works with pads it sees as a game controller or a keyboard, and many USB pads aren&apos;t. Tap the screen once and step again. If that doesn&apos;t help, plug the pad into a computer and play at hablabeat.com/play.</p>
        </section>
      )}

      {setup && <PadSetup onClose={(m) => { setMapping(m); setSetup(false) }} />}
    </div>
  )
}
