"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { arrive, RACKS } from "@/lib/outfits"
import { countryId, visit } from "@/lib/visited"

/** In each country the bunny changes into its clothes. The first time, they also go into the closet. */
export default function Arrival({ country, onCloset }: { country: string; onCloset: (rack: string) => void }) {
  const [rackId, setRackId] = useState<string | null>(null)
  const landed = useRef(false)
  useLayoutEffect(() => {
    const id = countryId(country)
    // Hopping over from the next country, he changes as he lands
    if (!landed.current) { landed.current = true; arrive(id); return }
    const t = setTimeout(() => arrive(id), 380)
    return () => clearTimeout(t)
  }, [country])
  useEffect(() => {
    const id = countryId(country), rack = RACKS.find((r) => r.id === id)
    setRackId(null)
    if (!country) return
    let hide: ReturnType<typeof setTimeout> | undefined
    const t = setTimeout(() => {
      if (!visit(id, !!rack) || !rack) return
      setRackId(id)
      hide = setTimeout(() => setRackId(null), 5000)
    }, 900)
    return () => { clearTimeout(t); clearTimeout(hide) }
  }, [country])
  const rack = RACKS.find((r) => r.id === rackId)
  if (!rack) return null
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 z-[45] flex justify-center px-4" style={{ top: "calc(env(safe-area-inset-top) + 52px)" }}>
      <button data-testid="unlocked" onClick={() => onCloset(rack.id)} className="arrival-in pointer-events-auto flex w-full max-w-sm items-center gap-2.5 rounded-full bg-white py-2 pl-4 pr-2 text-left text-slate-900 active:scale-[.98] transition-transform" style={{ border: "2px solid #f2b93b", boxShadow: "0 10px 30px rgba(15,23,42,.28)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/images/closet/${rack.items.find((i) => i.slot === "head")?.id ?? rack.items[0].id}-icon.webp`} alt="" className="h-11 w-12 shrink-0 object-contain" />
        <span className="min-w-0 flex-1"><span className="block whitespace-nowrap text-[15px] font-black leading-tight">{rack.flag} New in your closet!</span><span className="block truncate text-sm leading-snug text-slate-700">Clothes from {rack.name}</span></span>
        <span className="shrink-0 rounded-full px-4 py-2 font-black text-white" style={{ background: "#0A75D3" }}>Look</span>
      </button>
    </div>
  )
}
