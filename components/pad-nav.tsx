"use client"

import { useEffect, useRef, useState } from "react"
import { loadPadMapping, PAD_CHANGED, useGamepad, type PadButton, type PadDirection, type PadMapping } from "@/hooks/use-gamepad"

/** Sent from whatever the highlight lands on. */
export const PAD_AT = "hablabeat-pad-at"

/**
 * Drives every screen with a dance pad (or arrow keys).
 *   one arrow          moves the highlight
 *   ← and → together   selects (so does Start)
 *   ↑ and ↓ together   goes back (so does Select)
 * While a song or game is using the arrows it stays out of the way; standing on two opposite arrows pauses.
 *
 * Screens work without any markup. These attributes fine-tune them:
 *   data-pad-own      the arrows belong to this game right now ("duel": two players, so it watches for its own pause)
 *   data-pad-pause    the button that pauses or leaves that game
 *   data-pad-layer    a pop-up that covers the screen (fixed ones are found by themselves)
 *   data-pad-first    what is highlighted when the screen opens
 *   data-pad-back     what "back" presses
 *   data-pad-wait     milliseconds to ignore steps, so a song's last steps don't choose something
 *   data-pad-list     a list whose data-pad-item children are stepped through in order
 *   data-pad-auto     presses itself once the highlight rests on it
 *   data-pad-then     after this is selected, press what matches this selector
 *   data-pad-focus    after this is selected, highlight what matches this selector
 *   data-pad-up|down|left|right   where that arrow goes from here (first match wins)
 */

const CAN = 'button, a[href], input, select, [role="button"], [data-pad]'
const OPPOSITE: Record<PadDirection, PadDirection> = { up: "down", down: "up", left: "right", right: "left" }
const KEYS: Record<string, PadDirection> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }
const HOLD_TO_PAUSE = 1500

const isShown = (el: HTMLElement) => {
  if ((el as HTMLButtonElement).disabled || el.closest('[inert]')) return false
  const r = el.getBoundingClientRect()
  if (r.width < 2 || r.height < 2) return false
  const css = getComputedStyle(el)
  return css.visibility !== "hidden" && css.pointerEvents !== "none" && css.opacity !== "0"
}
const choices = (root: ParentNode) => [...root.querySelectorAll<HTMLElement>(CAN)].filter(isShown)
const isFixed = (el: HTMLElement | null) => { for (let e = el; e; e = e.parentElement) if (/fixed|sticky/.test(getComputedStyle(e).position)) return true; return false }

const inBars = (el: HTMLElement | null) => !!el?.closest('nav[aria-label="Main"], [data-testid="stats"]')

/** The pop-up on top, or the whole page. */
function topLayer(): HTMLElement {
  let el = document.elementFromPoint(innerWidth / 2, innerHeight / 2) as HTMLElement | null
  for (; el && el !== document.body; el = el.parentElement) {
    if (!el.hasAttribute("data-pad-layer") && getComputedStyle(el).position !== "fixed") continue
    const r = el.getBoundingClientRect()
    if (r.width >= innerWidth * 0.95 && r.height >= innerHeight * 0.85 && (el.matches("[data-pad]") || choices(el).length > 0)) return el
  }
  return document.body
}

const find = (layer: HTMLElement, selector: string) => [...layer.querySelectorAll<HTMLElement>(selector)].find(isShown) ?? null

function firstIn(layer: HTMLElement): HTMLElement | null {
  const marked = find(layer, "[data-pad-first]")
  if (marked) return marked
  const all = choices(layer)
  const page = all.filter((el) => !inBars(el) && !el.hasAttribute("data-pad-back") && !/^(close|back)/i.test(el.getAttribute("aria-label") ?? ""))
  const seen = page.filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight })
  return seen[0] ?? page[0] ?? all[0] ?? (layer.matches("[data-pad]") ? layer : null)
}

function nextFrom(from: HTMLElement, dir: PadDirection, layer: HTMLElement): HTMLElement | null {
  const list = from.closest<HTMLElement>("[data-pad-list]")
  if (list && from.matches("[data-pad-item]") && (dir === "up" || dir === "down")) {
    const items = [...list.querySelectorAll<HTMLElement>("[data-pad-item]")]
    const next = items[items.indexOf(from) + (dir === "down" ? 1 : -1)]
    if (next) return next
  }
  const rule = from.closest<HTMLElement>(`[data-pad-${dir}]`)
  const target = rule && rule.getAttribute(`data-pad-${dir}`)!.split(", ").map((one) => find(layer, one)).find(Boolean)
  if (target && target !== from) return target

  const a = from.getBoundingClientRect()
  const upright = dir === "up" || dir === "down"
  const sign = dir === "down" || dir === "right" ? 1 : -1
  const pinned = isFixed(from) && layer === document.body
  // Bars pinned to an edge come last, once the page itself has nothing further that way
  let best: HTMLElement | null = null, bestScore = Infinity
  let bar: HTMLElement | null = null, barScore = Infinity
  for (const el of choices(layer)) {
    if (el === from || el.contains(from) || from.contains(el)) continue
    // A long list is entered through its rule, not from the side
    if (el.closest("[data-pad-list]") && el.closest("[data-pad-list]") !== list) continue
    const b = el.getBoundingClientRect()
    // Bars pinned to an edge are reached by heading for that edge
    if (!pinned && upright && layer === document.body && isFixed(el) && (b.top < innerHeight / 2) === (dir === "down")) continue
    if (pinned && (b.top >= innerHeight || b.bottom <= 0)) continue
    const [a0, a1, b0, b1] = upright ? [a.top, a.bottom, b.top, b.bottom] : [a.left, a.right, b.left, b.right]
    const [p0, p1, q0, q1] = upright ? [a.left, a.right, b.left, b.right] : [a.top, a.bottom, b.top, b.bottom]
    if (((b0 + b1) / 2 - (a0 + a1) / 2) * sign < 4) continue
    const ahead = sign > 0 ? b0 - a1 : a0 - b1
    // Most of it must be past where we are, not alongside
    if (ahead < -Math.min(a1 - a0, b1 - b0) * 0.6) continue
    const aside = Math.max(0, q0 - p1, p0 - q1)
    if (!upright && aside > 40) continue
    const score = Math.max(0, ahead) + aside * 3 + Math.abs((q0 + q1) / 2 - (p0 + p1) / 2) * 0.3
    if (!pinned && upright && layer === document.body && isFixed(el)) { if (score < barScore) { bar = el; barScore = score } }
    else if (score < bestScore) { best = el; bestScore = score }
  }
  return best ?? bar
}

/** Brings the highlighted thing to a comfortable place on screen. */
function reveal(el: HTMLElement) {
  const behavior: ScrollBehavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
  let tall = false
  for (let box = el.parentElement; box && box !== document.body; box = box.parentElement) {
    const css = getComputedStyle(box)
    const r = el.getBoundingClientRect(), b = box.getBoundingClientRect()
    if (/(auto|scroll)/.test(css.overflowX) && box.scrollWidth > box.clientWidth + 4) box.scrollBy({ left: r.left + r.width / 2 - (b.left + b.width / 2), behavior })
    if (!tall && /(auto|scroll)/.test(css.overflowY) && box.scrollHeight > box.clientHeight + 4) { tall = true; box.scrollBy({ top: r.top + r.height / 2 - (b.top + b.height * 0.42), behavior }) }
  }
  if (!tall && !isFixed(el)) { const r = el.getBoundingClientRect(); window.scrollBy({ top: r.top + r.height / 2 - innerHeight * 0.42, behavior }) }
}

export default function PadNav() {
  const [mapping, setMapping] = useState<PadMapping | null>(null)
  const [plugged, setPlugged] = useState(false)
  const [help, setHelp] = useState(false)
  const press = useRef<(b: PadButton) => void>(() => {})
  const release = useRef<(b: PadButton) => void>(() => {})

  useEffect(() => {
    const read = () => setMapping(loadPadMapping())
    const look = () => setPlugged([...(navigator.getGamepads?.() ?? [])].some(Boolean))
    read(); look()
    window.addEventListener(PAD_CHANGED, read)
    window.addEventListener("gamepadconnected", look)
    window.addEventListener("gamepaddisconnected", look)
    return () => {
      window.removeEventListener(PAD_CHANGED, read)
      window.removeEventListener("gamepadconnected", look)
      window.removeEventListener("gamepaddisconnected", look)
    }
  }, [])

  useGamepad({ enabled: plugged, padMapping: mapping, onPress: (b) => press.current(b), onRelease: (b) => release.current(b) })

  useEffect(() => {
    let on = false
    let at: HTMLElement | null = null
    let before: HTMLElement | null = null
    let movedAt = 0
    let ownedAt = 0
    let shownHelp = false
    let waiting: { el: Element | null; since: number } = { el: null, since: 0 }
    const places = new WeakMap<HTMLElement, HTMLElement>()
    const held = new Set<PadDirection>()
    let locked = false // after a two-arrow step, until both feet are off
    const timers: Record<string, ReturnType<typeof setTimeout> | undefined> = {}
    const after = (name: string, ms: number, run: () => void) => { clearTimeout(timers[name]); timers[name] = setTimeout(run, ms) }
    const cancel = (...names: string[]) => names.forEach((n) => clearTimeout(timers[n]))

    const owned = () => !!document.querySelector("[data-pad-own]")
    const highlight = (el: HTMLElement | null) => {
      if (at !== el) at?.removeAttribute("data-pad-on")
      at = el
      if (!el) return
      el.setAttribute("data-pad-on", "")
      el.dispatchEvent(new Event(PAD_AT, { bubbles: true }))
      places.set(topLayer(), el)
      cancel("auto")
      if (el.hasAttribute("data-pad-auto")) after("auto", 350, () => { if (at === el && el.hasAttribute("data-pad-auto")) el.click() })
    }
    const go = (el: HTMLElement | null) => { if (el) { highlight(el); reveal(el) } }
    const settle = () => {
      // Keeps the highlight on something real as screens open, close and change
      const layer = topLayer()
      if (at && at.isConnected && layer.contains(at) && isShown(at)) { at.setAttribute("data-pad-on", ""); return }
      const last = places.get(layer)
      const next = last && last !== at && last.isConnected && layer.contains(last) && isShown(last) ? last : firstIn(layer)
      go(next)
      // Only the bars so far: the page is still arriving, so look again
      if (inBars(next)) after("arriving", 400, () => { if (on && at === next) { const better = firstIn(topLayer()); if (!inBars(better)) go(better) } })
    }
    const wake = () => {
      if (on) return true
      on = true
      if (!shownHelp && !owned()) { shownHelp = true; setHelp(true); after("help", 8000, () => setHelp(false)) }
      return false
    }
    const sleep = () => { on = false; highlight(null); cancel("auto", "repeat", "move"); setHelp(false) }

    const select = () => {
      const el = at
      if (!el) return
      cancel("auto")
      const then = el.getAttribute("data-pad-then")
      if (!then || el.hasAttribute("data-pad-auto")) el.click()
      const focus = el.getAttribute("data-pad-focus")
      if (focus) after("then", 90, () => go(find(topLayer(), focus)))
      if (then) after("then", 90, () => find(topLayer(), then)?.click())
    }
    const back = () => {
      const layer = topLayer()
      if (layer.matches("[data-pad]")) return layer.click()
      const button = find(layer, "[data-pad-back]")
        ?? choices(layer).find((b) => /^(close|back|cancel)\b/i.test(b.getAttribute("aria-label") ?? "") || /^(close|cancel|back|not now|done)$/i.test(b.textContent?.trim() ?? ""))
        ?? (layer === document.body ? find(layer, 'nav[aria-label="Main"] button:not([aria-current])') : null)
      const home = document.querySelector<HTMLElement>('nav[aria-label="Main"] button')
      if (button && !button.closest('nav[aria-label="Main"]')) button.click()
      else if (layer === document.body && home && !home.hasAttribute("aria-current")) home.click()
    }
    const move = (dir: PadDirection) => {
      settle()
      if (!at) return
      const next = nextFrom(at, dir, topLayer())
      before = at
      movedAt = Date.now()
      const step = dir === "down" ? 1 : -1
      const more = dir === "down" ? scrollY + innerHeight < document.documentElement.scrollHeight - 8 : scrollY > 8
      // Nothing to land on for a while: scroll and read, instead of jumping to the tabs
      const spot = next?.getBoundingClientRect()
      const far = spot && !isFixed(next) && (dir === "down" ? spot.top > innerHeight * 0.85 : spot.bottom < innerHeight * 0.1)
      if ((dir === "up" || dir === "down") && topLayer() === document.body && !document.querySelector("[data-pad-list]") && more && !isFixed(at) && (!next || isFixed(next) || far)) window.scrollBy({ top: step * innerHeight * 0.45, behavior: "smooth" })
      else if (next) go(next)
      else if (dir === "up" || dir === "down") window.scrollBy({ top: dir === "down" ? 240 : -240, behavior: "smooth" })
    }
    /** Steps right after a song or a results page belong to the song. */
    const tooSoon = () => {
      const now = Date.now()
      if (now - ownedAt < 350) return true
      return !!waiting.el?.isConnected && now - waiting.since < Number(waiting.el.getAttribute("data-pad-wait"))
    }

    const down = (b: PadButton) => {
      if (owned()) {
        ownedAt = Date.now()
        on = true
        cancel("pause")
        if (b === "select") return find(document.body, "[data-pad-pause]")?.click()
        if (b === "start") return
        held.add(b)
        if (held.has(OPPOSITE[b]) && !document.querySelector('[data-pad-own="duel"]') && !(b === "left" || b === "right" ? document.querySelector('[data-pad-own="run"]') : null)) after("pause", HOLD_TO_PAUSE, () => { if (owned()) { locked = true; find(document.body, "[data-pad-pause]")?.click() } })
        return
      }
      if (b !== "start" && b !== "select") held.add(b)
      if (locked || tooSoon()) return
      if (!wake()) { settle(); return }
      setHelp(false)
      if (b === "start") return select()
      if (b === "select") return back()
      cancel("repeat")
      if (held.has(OPPOSITE[b])) {
        cancel("move")
        locked = true
        // The first foot moved the highlight a moment ago: put it back
        if (before?.isConnected && Date.now() - movedAt < 1500) highlight(before)
        if (b === "left" || b === "right") select()
        else back()
        return
      }
      before = null
      // A short wait shows whether the other foot is landing too
      after("move", 110, () => move(b))
      if (b === "up" || b === "down") {
        const again = () => { if (held.has(b) && !owned()) { move(b); before = null; after("repeat", 380, again) } }
        after("repeat", 800, again)
      }
    }
    const up = (b: PadButton) => {
      if (b === "start" || b === "select") return
      held.delete(b)
      cancel("pause")
      if (!held.size) { locked = false; cancel("repeat") }
    }
    press.current = down
    release.current = up

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (e.metaKey || e.ctrlKey || e.altKey || target?.closest?.('textarea, select, input:not([type="checkbox"]):not([type="radio"]):not([type="button"])')) return
      const dir = KEYS[e.key]
      if (owned()) { if (dir && !e.repeat) down(dir); return }
      const b: PadButton | undefined = dir ?? (on && (e.key === "Enter" || e.key === " ") ? "start" : on && e.key === "Escape" ? "select" : undefined)
      if (!b) return
      e.preventDefault()
      // The page that tests a pad needs to see the arrows as well
      if (!document.querySelector('[data-testid="dance-pad"]')) e.stopImmediatePropagation()
      if (!e.repeat) down(b)
    }
    const onKeyUp = (e: KeyboardEvent) => { if (KEYS[e.key]) up(KEYS[e.key]) }
    const onBlur = () => { held.clear(); locked = false; cancel("repeat", "pause", "move") }
    window.addEventListener("keydown", onKeyDown, true)
    window.addEventListener("keyup", onKeyUp, true)
    window.addEventListener("pointerdown", sleep, true)
    window.addEventListener("blur", onBlur)

    const watch = setInterval(() => {
      if (owned()) { ownedAt = Date.now(); if (at) highlight(null); return }
      const el = document.querySelector("[data-pad-wait]")
      if (el !== waiting.el) waiting = { el, since: Date.now() }
      if (on) settle()
    }, 150)

    return () => {
      clearInterval(watch)
      Object.values(timers).forEach(clearTimeout)
      highlight(null)
      window.removeEventListener("keydown", onKeyDown, true)
      window.removeEventListener("keyup", onKeyUp, true)
      window.removeEventListener("pointerdown", sleep, true)
      window.removeEventListener("blur", onBlur)
    }
  }, [])

  if (!help) return null
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 z-[1100] flex justify-center px-4" style={{ top: "calc(env(safe-area-inset-top) + 6px)" }}>
      <p className="rounded-2xl px-4 py-2 text-center text-sm font-bold leading-snug text-white" style={{ background: "rgba(15,23,42,.94)" }}><b className="text-orange-300">← →</b> together: select<br /><b className="text-orange-300">↑ ↓</b> together: back</p>
    </div>
  )
}
