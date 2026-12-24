"use client"

import { useState } from "react"
import Bunny from "./bunny"
import { OUTFITS, ownedKey, useOutfit, wear, type OutfitId } from "@/lib/outfits"

export default function BunnyCloset({ coins, owned, onBuy }: { coins: number; owned: string[]; onBuy: (key: string, cost: number) => void }) {
  const worn = useOutfit()
  const [picked, setPicked] = useState<OutfitId | null>(worn)
  const item = OUTFITS.find((o) => o.id === picked)
  const has = item && owned.includes(ownedKey(item.id))
  const short = item ? item.cost - coins : 0
  const main = "mt-4 min-h-[52px] w-full rounded-2xl text-lg font-black active:scale-[.98] transition-transform"

  return (
    <div className="mx-auto max-w-md px-4 pb-28 pt-4 text-slate-900" data-testid="closet">
      <div className="rounded-3xl bg-white p-5 text-center" style={{ boxShadow: "0 4px 14px rgba(15,23,42,.1)" }}>
        <p className="text-right text-lg font-black" aria-label={`${coins} coins`}>💰 {coins.toLocaleString()}</p>
        <Bunny className="mx-auto h-48 w-48" trying={picked} />
        <p className="mt-1 font-bold" aria-live="polite">{item ? item.name : "Tap an outfit to try it on"}</p>
        {item && (has
          ? worn === item.id
            ? <button className={`${main} bg-slate-100`} onClick={() => { wear(null); setPicked(null) }}>Take it off</button>
            : <button className={`${main} text-white`} style={{ background: "#0A75D3" }} onClick={() => wear(item.id)}>Wear it</button>
          : short > 0
            ? <p className="mt-4 rounded-2xl bg-slate-100 px-3 py-3.5 font-bold">{short} more {short === 1 ? "coin" : "coins"} to go. Play a song to earn them.</p>
            : <button className={`${main} text-white`} style={{ background: "#0A75D3" }} onClick={() => { onBuy(ownedKey(item.id), item.cost); wear(item.id) }}>Buy for 💰 {item.cost}</button>)}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {OUTFITS.map((o) => (
          <button key={o.id} onClick={() => setPicked(picked === o.id ? worn : o.id)} aria-pressed={picked === o.id}
            className="rounded-2xl bg-white px-1 py-3.5 text-center active:scale-95 transition-transform" style={{ border: `2px solid ${picked === o.id ? "#0A75D3" : "#e2e8f0"}` }}>
            <span aria-hidden className="block text-4xl">{o.icon}</span>
            <span className="mt-1 block text-sm font-extrabold">{o.name}</span>
            <span className="block text-sm font-semibold text-slate-700">{worn === o.id ? "Wearing" : owned.includes(ownedKey(o.id)) ? "Yours" : `💰 ${o.cost}`}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
