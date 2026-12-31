"use client"

import { useRef, useState } from "react"
import { clearPadMapping, loadPadMapping, savePadMapping, useGamepad, type PadDirection, type PadMapping } from "@/hooks/use-gamepad"

export const PAD_ARROW: Record<PadDirection, string> = { up: "↑", down: "↓", left: "←", right: "→" }
export const PAD_SPOT: Record<PadDirection, string> = { up: "col-start-2", left: "col-start-1 row-start-2", right: "col-start-3 row-start-2", down: "col-start-2 row-start-3" }
const ORDER: PadDirection[] = ["left", "down", "up", "right"]

/** Teaches the game which button on the pad is which arrow. */
export default function PadSetup({ onClose }: { onClose: (mapping: PadMapping | null) => void }) {
  const [done, setDone] = useState<Partial<PadMapping>>({})
  const saved = useRef(loadPadMapping())
  const step = ORDER.find((d) => !done[d])

  useGamepad({
    onRawPress: ([input]) => {
      // A button already used can't be two arrows.
      if (!step || Object.values(done).includes(input)) return
      const next = { ...done, [step]: input }
      setDone(next)
      if (ORDER.every((d) => next[d])) {
        savePadMapping(next as PadMapping)
        setTimeout(() => onClose(next as PadMapping), 600)
      }
    },
  })

  return (
    <div role="dialog" aria-modal="true" aria-label="Set up dance pad" data-testid="pad-setup" data-pad-own="" className="fixed inset-0 z-[1000] safe-screen overflow-y-auto text-white" style={{ background: "rgba(0,0,0,.8)" }}>
      <div className="min-h-full flex items-center justify-center p-4">
        <div className="w-full max-w-sm p-5 rounded-3xl text-center" style={{ background: "#0f172a" }}>
          <h2 className="text-2xl font-black">Set up dance pad</h2>
          <p className="text-lg font-bold mt-1" aria-live="polite">{step ? `Step on the ${step} arrow` : "All set!"}</p>
          <div className="grid grid-cols-3 gap-2 w-44 mx-auto my-4">
            {ORDER.map((d) => (
              <div key={d} className={`${PAD_SPOT[d]} aspect-square rounded-2xl grid place-items-center text-3xl font-black`}
                style={{ background: d === step ? "#0A75D3" : done[d] ? "#15803d" : "rgba(255,255,255,.12)" }}>{done[d] ? "✓" : PAD_ARROW[d]}</div>
            ))}
          </div>
          {saved.current && (
            <button onClick={() => { clearPadMapping(); onClose(null) }} className="w-full min-h-[48px] rounded-full font-bold" style={{ background: "rgba(255,255,255,.12)" }}>Use the standard layout</button>
          )}
          <button onClick={() => onClose(saved.current)} className="w-full min-h-[48px] rounded-full font-bold text-white/80">Cancel</button>
        </div>
      </div>
    </div>
  )
}
