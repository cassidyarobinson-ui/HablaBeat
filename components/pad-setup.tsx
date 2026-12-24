"use client"

import type { PadDirection, PadMapping } from "@/hooks/use-gamepad"

const ARROW: Record<PadDirection, string> = { up: "↑", down: "↓", left: "←", right: "→" }
const SPOT: Record<PadDirection, string> = { up: "col-start-2", left: "col-start-1 row-start-2", right: "col-start-3 row-start-2", down: "col-start-2 row-start-3" }

/** Teaches the game which button on the pad is which arrow. */
export default function PadSetup({ step, done, canReset, onReset, onCancel }: {
  step: PadDirection
  done: Partial<PadMapping>
  canReset: boolean
  onReset: () => void
  onCancel: () => void
}) {
  return (
    <div role="dialog" aria-modal="true" aria-label="Set up dance pad" data-testid="pad-setup" className="fixed inset-0 z-[1000] safe-screen flex items-center justify-center text-white" style={{ background: "rgba(0,0,0,.8)" }}>
      <div className="w-full max-w-sm mx-4 p-6 rounded-3xl text-center" style={{ background: "#0f172a" }}>
        <h2 className="text-2xl font-black">Set up dance pad</h2>
        <p className="text-lg font-bold mt-2" aria-live="polite">Step on the {step} arrow</p>
        <div className="grid grid-cols-3 gap-2 w-56 mx-auto my-6">
          {(Object.keys(ARROW) as PadDirection[]).map((d) => (
            <div key={d} className={`${SPOT[d]} aspect-square rounded-2xl grid place-items-center text-3xl font-black`}
              style={{ background: d === step ? "#0A75D3" : done[d] ? "#15803d" : "rgba(255,255,255,.12)" }}>{done[d] && d !== step ? "✓" : ARROW[d]}</div>
          ))}
        </div>
        {canReset && <button onClick={onReset} className="w-full min-h-[48px] rounded-full font-bold" style={{ background: "rgba(255,255,255,.12)" }}>Use the standard layout</button>}
        <button onClick={onCancel} className="w-full min-h-[48px] rounded-full font-bold text-white/80">Cancel</button>
      </div>
    </div>
  )
}
