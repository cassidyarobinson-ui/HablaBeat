"use client"

import { useState } from "react"
import { createPortal } from "react-dom"
import { MAX_GOAL, MIN_GOAL, setGoal, showGoal, useGoal, useGoalOpen, type Goal, type Period } from "@/lib/time-goal"

type Props = {
  streak: number
  /** Today's song is finished, so the flame is lit. */
  lit: boolean
  coins: number
  /** Minutes in the app today and this week. */
  spent: Record<Period, number>
  onStreak: () => void
  onCoins: () => void
}

/** The top of every main screen: streak, coins, and time in the app against the daily or weekly goal. */
export default function StatsBar({ streak, lit, coins, spent, onStreak, onCoins }: Props) {
  const goals = useGoal()
  const goal = goals[goals.per], minutes = spent[goals.per], when = goals.per === "day" ? "today" : "this week"
  const open = useGoalOpen()
  const met = minutes >= goal
  const item = "flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full px-1 text-base font-bold text-slate-900 active:scale-95 transition-transform"
  return (
    <div className="mx-auto flex w-full max-w-md items-center gap-3 max-[350px]:gap-1 lg:max-w-xl" data-testid="stats">
      <button onClick={onStreak} data-testid="streak" aria-label={`${streak} day streak. ${lit ? "Today's song is done" : "Finish a song today to add a day"}`} className={item}><span aria-hidden className="text-xl leading-none" style={lit ? undefined : { filter: "grayscale(1)", opacity: 0.55 }}>🔥</span>{streak}</button>
      <button onClick={onCoins} data-testid="coins" aria-label={`${coins} coins. Open the bunny's closet`} className={item}><span aria-hidden className="text-xl leading-none">💰</span>{coins.toLocaleString()}</button>
      <button onClick={() => showGoal(true)} data-testid="week-time" aria-label={`${minutes} of ${goal} minutes ${when}. Change your goal`} className={`${item} ml-auto`}>
        <span aria-hidden className="text-xl leading-none">⏱️</span>
        <span>
          <span className="block leading-tight">{minutes}<span className="text-sm font-semibold text-slate-600">/{goal} min</span> <span className="text-[11px] font-semibold text-slate-600">{when}</span></span>
          <span aria-hidden className="mt-0.5 block h-1.5 overflow-hidden rounded-full bg-slate-200"><span className="block h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.min(100, (minutes / goal) * 100)}%`, background: met ? "#15803d" : "#0A75D3" }} /></span>
        </span>
      </button>
      {open && createPortal(<GoalSheet saved={goals} spent={spent} />, document.body)}
    </div>
  )
}

const CHOICES: Record<Period, number[]> = { day: [5, 10, 15, 20, 30, 60], week: [15, 30, 60, 90, 120, 180] }
const say = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ""}`)

function GoalSheet({ saved, spent }: { saved: Goal; spent: Record<Period, number> }) {
  const [goals, setGoals] = useState(saved)
  const per = goals.per, pick = goals[per], most = MAX_GOAL[per]
  const setPick = (m: number) => setGoals((g) => ({ ...g, [g.per]: m }))
  const close = () => showGoal(false)
  const step = "grid h-14 w-14 shrink-0 place-items-center rounded-full bg-slate-100 text-3xl font-bold disabled:opacity-40 active:scale-90 transition-transform"
  return (
    <div className="fixed inset-0 z-[310] flex items-end justify-center sm:items-center" style={{ background: "rgba(15,23,42,.55)" }} onClick={close}>
      <div role="dialog" aria-modal="true" aria-label="Time goal" data-testid="goal-sheet" onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-t-3xl bg-white px-5 pt-5 text-center text-slate-900 sm:rounded-3xl" style={{ paddingBottom: "max(20px, calc(env(safe-area-inset-bottom) + 8px))" }}>
        <h2 className="text-2xl font-extrabold">Time goal</h2>
        <div role="radiogroup" aria-label="Goal for each" className="mt-3 grid grid-cols-2 gap-1 rounded-full bg-slate-100 p-1">
          {(["day", "week"] as const).map((x) => <button key={x} role="radio" aria-checked={per === x} onClick={() => setGoals((g) => ({ ...g, per: x }))} className="min-h-[44px] rounded-full font-bold active:scale-[.98] transition-transform" style={per === x ? { background: "#fff", boxShadow: "0 1px 5px rgba(15,23,42,.2)" } : { color: "#475569" }}>{x === "day" ? "Daily" : "Weekly"}</button>)}
        </div>
        <p className="mt-3 font-medium text-slate-700">{per === "day" ? `${spent.day} min so far today` : `${spent.week} min so far this week, since Monday`}</p>
        <div className="my-4 flex items-center justify-center gap-4">
          <button onClick={() => setPick(Math.max(MIN_GOAL, pick - 5))} disabled={pick <= MIN_GOAL} aria-label="5 minutes less" className={step}>−</button>
          <p aria-live="polite" className="min-w-[150px] text-4xl font-extrabold">{say(pick)}</p>
          <button onClick={() => setPick(Math.min(most, pick + 5))} disabled={pick >= most} aria-label="5 minutes more" className={step}>+</button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {CHOICES[per].map((m) => <button key={m} onClick={() => setPick(m)} aria-pressed={pick === m} data-pad-first={pick === m || undefined} className="min-h-[48px] rounded-2xl font-bold active:scale-95 transition-transform" style={pick === m ? { background: "#e6f1fd", border: "2px solid #0A75D3" } : { background: "#fff", border: "2px solid #dfe5ee" }}>{say(m)}</button>)}
        </div>
        <button onClick={() => { setGoal(goals); close() }} className="mt-4 min-h-[54px] w-full rounded-full text-lg font-bold text-white active:scale-[.98] transition-transform" style={{ background: "#0A75D3" }}>Save</button>
        <button onClick={close} className="min-h-[44px] px-6 font-bold text-slate-700">Cancel</button>
      </div>
    </div>
  )
}
