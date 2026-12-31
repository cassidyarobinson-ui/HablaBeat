"use client"

import { useEffect, useRef, useState } from "react"
import Bunny from "./bunny"
import { dressForCountries, ITEMS, ownedKey, RACKS, SLOTS, useAutoDress, useOutfit, wear, type Item, type Rack, type Worn } from "@/lib/outfits"
import { countryId, sawClothes, useNewClothes, useVisited } from "@/lib/visited"

const BLUE = "#0A75D3"

export default function BunnyCloset({ coins, owned, onBuy, start, played, onGo }: {
  coins: number; owned: string[]; onBuy: (keys: string[], cost: number) => void
  /** The rack to open on. */
  start: string | null
  /** Countries with a finished song: they count as visited. */
  played: string[]
  /** Takes the bunny to a country. */
  onGo: (country: string) => void
}) {
  const worn = useOutfit(), auto = useAutoDress()
  const visited = useVisited(), fresh = useNewClothes()
  /** Everyday things being tried on but not bought. */
  const [trying, setTrying] = useState<Worn>({})
  const look = { ...worn, ...trying }

  const isOpen = (r: Rack) => !r.note || visited.includes(r.id) || played.some((c) => countryId(c) === r.id)
  const has = (i: Item) => i.cost === 0 || owned.includes(ownedKey(i.id))
  const [rackId, setRackId] = useState(() => start ?? fresh.find((id) => RACKS.some((r) => r.id === id)) ?? RACKS.find((r) => r.note && r.items.some((i) => worn[i.slot] === i.id))?.id ?? RACKS[0].id)
  const rack = RACKS.find((r) => r.id === rackId)!
  const open = isOpen(rack)
  useEffect(() => { if (open) sawClothes(rackId) }, [open, rackId])

  const row = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const box = row.current, chip = box?.querySelector<HTMLElement>("[aria-current]")
    if (box && chip) box.scrollTo({ left: chip.offsetLeft - (box.clientWidth - chip.offsetWidth) / 2, behavior: "smooth" })
  }, [rackId])

  const toBuy = SLOTS.flatMap((s) => (trying[s] ? [ITEMS[trying[s]!]] : []))
  const cost = toBuy.reduce((n, i) => n + i.cost, 0), short = cost - coins

  const tap = (i: Item) => {
    const rest = { ...trying }
    delete rest[i.slot]
    if (trying[i.slot] === i.id) return setTrying(rest)
    if (!has(i)) return setTrying({ ...rest, [i.slot]: i.id })
    setTrying(rest)
    const next = { ...worn }
    if (!trying[i.slot] && next[i.slot] === i.id) delete next[i.slot]; else next[i.slot] = i.id
    wear(next)
  }
  const all = rack.items.every((i) => look[i.slot] === i.id)
  const tapAll = () => {
    const next = { ...worn }
    rack.items.forEach((i) => { if (all) delete next[i.slot]; else next[i.slot] = i.id })
    setTrying({})
    wear(next)
  }

  return (
    <div className="mx-auto max-w-md pb-28 text-slate-900 lg:grid lg:max-w-4xl lg:grid-cols-[2fr_3fr] lg:items-start lg:gap-4" data-testid="closet">
      {/* The mirror stays in view while you look through the clothes */}
      <div className="sticky z-[5] px-4 pb-3 pt-3" style={{ top: "calc(env(safe-area-inset-top) + 44px)", background: "linear-gradient(#f7faff 92%, rgba(247,250,255,0))" }}>
        <div className="rounded-3xl bg-white px-4 pb-3 pt-2 text-center" style={{ boxShadow: "0 4px 14px rgba(15,23,42,.1)" }}>
          <Bunny className="mx-auto h-[min(13rem,26dvh)] w-[min(13rem,26dvh)] lg:h-80 lg:w-80" trying={look} />
          <div aria-live="polite">
            {toBuy.length > 0 && (short > 0
              ? <p className="mt-1 flex min-h-[52px] items-center justify-center rounded-2xl bg-slate-100 px-3 font-bold" data-testid="short">{short} more {short === 1 ? "coin" : "coins"} to go. Play a song to earn them.</p>
              : <button onClick={() => { onBuy(toBuy.map((i) => ownedKey(i.id)), cost); wear(look); setTrying({}) }} data-testid="buy" className="mt-1 min-h-[52px] w-full rounded-2xl px-3 text-lg font-black text-white active:scale-[.98] transition-transform" style={{ background: BLUE }}>{toBuy.length === 1 ? `Buy ${toBuy[0].name}` : `Buy ${toBuy.length} things`} for 💰 {cost}</button>)}
          </div>
          {toBuy.length === 0 && (
            <button role="switch" aria-checked={auto} onClick={() => dressForCountries(!auto)} data-testid="auto" className="mt-1 flex min-h-[52px] w-full items-center gap-3 text-left">
              <span className="flex-1"><span className="block font-bold leading-tight">Dress for each country</span><span className="block text-sm leading-snug text-slate-600">{auto ? "He changes when he gets there" : "He's wearing what you picked"}</span></span>
              <span aria-hidden className="relative h-8 w-[52px] shrink-0 rounded-full transition-colors" style={{ background: auto ? BLUE : "#94a3b8" }}><span className="absolute left-1 top-1 h-6 w-6 rounded-full bg-white transition-transform" style={{ transform: auto ? "translateX(20px)" : "none" }} /></span>
            </button>
          )}
        </div>
      </div>

      <div className="min-w-0 lg:pt-3">
        <nav aria-label="Clothes from" ref={row} className="relative flex gap-2 overflow-x-auto px-4 pb-1" style={{ scrollbarWidth: "none" }}>
          {RACKS.map((r) => (
            <button key={r.id} onClick={() => setRackId(r.id)} aria-current={r.id === rackId ? "true" : undefined} className="flex min-h-[48px] shrink-0 items-center gap-2 rounded-2xl px-3.5 font-bold active:scale-95 transition-transform"
              style={r.id === rackId ? { background: "#e6f1fd", border: `2px solid ${BLUE}` } : { background: "#fff", border: "2px solid #e2e8f0" }}>
              <span aria-hidden className={`text-2xl leading-none ${isOpen(r) ? "" : "opacity-60"}`}>{r.flag}</span>{r.name}
              {!isOpen(r) && <span role="img" aria-label="locked" className="text-sm">🔒</span>}
              {fresh.includes(r.id) && <span className="rounded-full px-1.5 py-0.5 text-[11px] font-black text-white" style={{ background: "#E11D48" }}>New</span>}
            </button>
          ))}
        </nav>

        <div className="px-4 pt-3">
          {open ? rack.note && <p className="text-[15px] text-slate-700">{rack.note}</p> : (
            <div className="rounded-2xl bg-white p-4 text-center" data-testid="locked" style={{ border: "2px solid #e2e8f0" }}>
              <p className="text-lg font-black"><span aria-hidden>🔒</span> Visit {rack.name} to unlock these</p>
              <button data-pad-first="" onClick={() => onGo(rack.name)} className="mt-3 min-h-[50px] w-full rounded-2xl text-lg font-black text-white active:scale-[.98] transition-transform" style={{ background: BLUE }}>Go to {rack.name}</button>
            </div>
          )}
          <div className="mt-3 grid grid-cols-3 gap-3">
            {rack.items.map((i) => {
              const on = open && look[i.slot] === i.id
              return (
                <button key={i.id} disabled={!open} onClick={() => tap(i)} aria-pressed={on} data-item={i.id} className="flex flex-col items-center rounded-2xl bg-white px-1.5 pb-2.5 pt-3 text-center active:scale-95 transition-transform" style={{ border: `2px solid ${on ? BLUE : "#e2e8f0"}` }}>
                  {i.icon ? <span aria-hidden className="grid h-16 place-items-center text-4xl">{i.icon}</span> : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/images/closet/${i.id}-icon.webp`} alt="" draggable={false} className="h-16 w-full object-contain" style={open ? undefined : { filter: "brightness(0)", opacity: 0.22 }} />
                  )}
                  <span lang={i.english ? "es" : undefined} className="mt-1.5 block text-sm font-extrabold leading-tight">{i.name}</span>
                  {i.english && <span className="mt-0.5 block text-xs leading-tight text-slate-600">{i.english}</span>}
                  {i.cost > 0 && <span className="mt-auto block pt-1 text-sm font-semibold text-slate-700">{has(i) ? (worn[i.slot] === i.id ? "Wearing" : "Yours") : `💰 ${i.cost}`}</span>}
                </button>
              )
            })}
            {rack.note && open && (
              <button onClick={tapAll} className="flex flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-3 text-center text-sm font-extrabold leading-tight active:scale-95 transition-transform" style={{ background: "#e6f1fd", color: "#0A5CA8" }}><span aria-hidden className="text-3xl">{rack.flag}</span>{all ? "Take it all off" : "Wear it all"}</button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
