"use client"

import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import Bunny from "./bunny"
import { ACCOUNT_DEMO, accountsOn } from "@/lib/account/config"
import { deleteAccount, enterCode, sendCode, signOut, startAccount, useAccount } from "@/lib/account/sync"
import { SITE } from "@/lib/songs/downloads"

const BLUE = "#0A75D3"
const main = "min-h-[54px] w-full rounded-2xl text-lg font-black text-white active:scale-[.98] transition-transform disabled:opacity-50"
const field = "mt-1.5 min-h-[54px] w-full rounded-2xl bg-white px-4 text-lg font-semibold text-slate-900"
const edge = { border: "2px solid #94a3b8" }

/** Starts saving in the background. Render once. */
export function AccountKeeper() {
  useEffect(startAccount, [])
  return null
}

/** After a song: save it to an account. */
export function SaveProgressCard() {
  const email = useAccount()
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState(false)
  if (!accountsOn || email === undefined || (email && !open && !saved)) return null
  if (saved && !open) return <p role="status" className="mt-4 w-full rounded-2xl bg-white p-4 font-bold text-slate-900">Your progress is saved to your account.</p>
  return (
    <>
      <div className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-white p-4 text-left" data-testid="save-progress">
        <div className="min-w-0 flex-1">
          <p className="font-black text-slate-900">Save your progress</p>
          <p className="text-sm text-slate-700">Keep your trophies and coins on any device.</p>
        </div>
        <button onClick={() => setOpen(true)} className="min-h-[46px] shrink-0 rounded-full px-4 font-black text-white active:scale-95 transition-transform" style={{ background: BLUE }}>Create account</button>
      </div>
      {open && <AccountSheet onClose={(done) => { setOpen(false); setSaved(done) }} />}
    </>
  )
}

/** On the Progress page: sign in, sign out or delete the account. */
export function AccountRow() {
  const email = useAccount()
  const [open, setOpen] = useState(false)
  const [asking, setAsking] = useState<"out" | "delete" | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  if (!accountsOn || email === undefined) return null
  const go = async (run: () => Promise<void>) => {
    setBusy(true); setError("")
    try { await run(); setAsking(null) } catch { setError("That didn't work. Check your internet and try again.") }
    setBusy(false)
  }
  return (
    <section aria-label="Account" className="mt-6" data-testid="account-row">
      <h2 className="mb-2 px-1 text-lg font-bold text-slate-900">Account</h2>
      <div className="rounded-2xl bg-white p-4 text-slate-900" style={{ border: "1px solid #dfe7f3" }}>
        {email ? (
          <>
            <p className="font-bold">Your progress is saved</p>
            <p className="break-words text-slate-700">{email}</p>
            {asking ? (
              <div className="mt-3">
                <p className="font-semibold">{asking === "out" ? "Your progress stays in your account. This device will be cleared for the next player." : "This deletes your account and everything saved in it. It can't be undone."}</p>
                <div className="mt-3 flex gap-2">
                  <button disabled={busy} onClick={() => go(asking === "out" ? signOut : deleteAccount)} className="min-h-[48px] flex-1 rounded-full font-black text-white disabled:opacity-50" style={{ background: asking === "out" ? BLUE : "#B91C1C" }}>{asking === "out" ? "Sign out" : "Delete account"}</button>
                  <button disabled={busy} onClick={() => setAsking(null)} className="min-h-[48px] flex-1 rounded-full bg-slate-100 font-bold">Cancel</button>
                </div>
              </div>
            ) : (
              <div className="mt-2 flex gap-5">
                <button onClick={() => setAsking("out")} className="min-h-[44px] font-bold" style={{ color: "#075AA3" }}>Sign out</button>
                <button onClick={() => setAsking("delete")} className="min-h-[44px] font-bold text-slate-600">Delete account</button>
              </div>
            )}
            {error && <p role="alert" className="mt-2 font-semibold text-red-700">{error}</p>}
          </>
        ) : (
          <>
            <p className="font-bold">Save your progress</p>
            <p className="text-slate-700">Keep your trophies and coins on any device.</p>
            <button onClick={() => setOpen(true)} className={`${main} mt-3`} style={{ background: BLUE }}>Create account or sign in</button>
          </>
        )}
      </div>
      {open && <AccountSheet onClose={() => setOpen(false)} />}
    </section>
  )
}

function AccountSheet({ onClose }: { onClose: (done: boolean) => void }) {
  const [step, setStep] = useState<"email" | "code" | "done">("email")
  const [email, setEmail] = useState("")
  const [okAge, setOkAge] = useState(false)
  const [code, setCode] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [note, setNote] = useState("")

  const attempt = async (run: () => Promise<void>, wrong: string) => {
    setBusy(true); setError(""); setNote("")
    try { await run() } catch (e) {
      const status = (e as { status?: number }).status
      setError(!navigator.onLine || !status ? "Check your internet and try again." : status === 429 ? "Too many tries. Wait a minute, then try again." : wrong)
    }
    setBusy(false)
  }
  const send = (again: boolean) => attempt(async () => {
    await sendCode(email.trim())
    setCode(""); setStep("code")
    if (again) setNote("We sent a new code.")
  }, "We couldn't send a code to that email. Check it and try again.")
  const check = () => attempt(async () => { await enterCode(email.trim(), code); setStep("done") }, "That code didn't work. Check it, or send a new one.")

  return createPortal(
    <div data-pad-layer="" className="fixed inset-0 z-[320] flex items-end justify-center overflow-y-auto text-slate-900 sm:items-center" style={{ background: "rgba(15,23,42,.55)" }}>
      <div role="dialog" aria-modal="true" aria-labelledby="account-title" data-testid="account-sheet" className="w-full max-w-md rounded-t-3xl px-5 pt-3 text-left sm:rounded-3xl" style={{ background: "#eef4fd", paddingBottom: "max(24px, env(safe-area-inset-bottom))" }}>
        <div className="flex justify-end"><button data-pad-back="" onClick={() => onClose(step === "done")} aria-label="Close" className="-mr-2 grid h-11 w-11 place-items-center text-2xl">✕</button></div>
        <Bunny className="mx-auto -mt-6 h-20 w-20" />
        <h2 id="account-title" className="mt-2 text-center text-2xl font-black">{step === "email" ? "Save your progress" : step === "code" ? "Check your email" : "You're all set!"}</h2>

        {step === "email" && (
          <form onSubmit={(e) => { e.preventDefault(); void send(false) }}>
            <p className="mt-1 text-center text-slate-700">Type your email and we&apos;ll send you a code. No password needed. If you already have an account, this signs you in.</p>
            <label className="mt-4 block font-bold">Email
              <input autoFocus type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} style={edge} />
            </label>
            <label className="mt-3 flex min-h-[48px] items-center gap-3 font-semibold">
              <input type="checkbox" required checked={okAge} onChange={(e) => setOkAge(e.target.checked)} className="h-6 w-6 shrink-0" style={{ accentColor: BLUE }} />
              I&apos;m 13 or older, or a grown-up is doing this for me
            </label>
            {error && <p role="alert" className="mt-2 font-semibold text-red-700">{error}</p>}
            <button disabled={busy} className={`${main} mt-3`} style={{ background: BLUE }}>{busy ? "Sending…" : "Email me a code"}</button>
            <p className="mt-3 text-center text-sm text-slate-700">We only use your email to save your progress. <a href={`${SITE}/privacy`} target="_blank" rel="noreferrer" className="font-bold underline">Privacy</a></p>
          </form>
        )}

        {step === "code" && (
          <form onSubmit={(e) => { e.preventDefault(); void check() }}>
            <p className="mt-1 break-words text-center text-slate-700">{ACCOUNT_DEMO ? "This is a preview, so no email was sent. Type any 6 numbers." : <>We sent a code to <b>{email.trim()}</b>.</>}</p>
            <label className="mt-4 block font-bold">Code
              <input autoFocus required autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6,10}" maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className={`${field} text-center text-2xl tracking-[.3em]`} style={edge} />
            </label>
            {error && <p role="alert" className="mt-2 font-semibold text-red-700">{error}</p>}
            {note && <p role="status" className="mt-2 font-semibold text-slate-700">{note}</p>}
            <button disabled={busy || code.length < 6} className={`${main} mt-4`} style={{ background: BLUE }}>{busy ? "Saving…" : "Save my progress"}</button>
            <div className="mt-2 flex justify-between">
              <button type="button" onClick={() => { setStep("email"); setError("") }} className="min-h-[46px] font-bold" style={{ color: "#075AA3" }}>Change email</button>
              <button type="button" disabled={busy} onClick={() => void send(true)} className="min-h-[46px] font-bold" style={{ color: "#075AA3" }}>Send a new code</button>
            </div>
          </form>
        )}

        {step === "done" && (
          <>
            <p className="mt-1 text-center text-slate-700">Your progress saves by itself from now on. Use the same email to sign in on another device.</p>
            <button data-pad-first="" autoFocus onClick={() => onClose(true)} className={`${main} mt-5`} style={{ background: BLUE }}>Keep going</button>
          </>
        )}
      </div>
    </div>, document.body)
}
