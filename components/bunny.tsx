"use client"

import { useOutfit, type OutfitId } from "@/lib/outfits"

// Drawn on the same 824 x 824 square as me-bunny.svg.
const ART: Record<OutfitId, React.ReactNode> = {
  hat: (
    <g transform="rotate(5 430 250)">
      <path d="M312 250C312 165 360 128 430 128s118 37 118 122Z" fill="#F7CB62" />
      <path d="M312 218h236v36H312Z" fill="#E2574C" />
      <ellipse cx="430" cy="258" rx="222" ry="36" fill="#F2B93B" />
    </g>
  ),
  sunglasses: (
    <g transform="rotate(5 400 415)" fill="#111827">
      <path d="M252 382h296v18H252Z" />
      <path d="M258 384h124v28c0 38-26 58-62 58s-62-20-62-58Z" />
      <path d="M418 384h124v28c0 38-26 58-62 58s-62-20-62-58Z" />
      <path d="M276 398h34l-24 42c-8-8-10-24-10-42Zm160 0h34l-24 42c-8-8-10-24-10-42Z" fill="#6B7A90" />
    </g>
  ),
  guitar: (
    <g transform="rotate(-24 390 620)">
      <path d="M470 600h236v34H470Z" fill="#7A4524" />
      <path d="M700 588h62v58h-62Z" fill="#4A2A16" />
      <circle cx="318" cy="617" r="92" fill="#D9822B" />
      <circle cx="432" cy="617" r="70" fill="#D9822B" />
      <circle cx="402" cy="617" r="33" fill="#4A2A16" />
      <path d="M268 588h16v58h-16Z" fill="#4A2A16" />
      <path d="M276 607h470M276 617h470M276 627h470" stroke="#FFF3DC" strokeWidth="3" />
    </g>
  ),
  scarf: (
    <g fill="#E2574C">
      <path d="M478 548l76-6 18 132-68 10Z" fill="#C5443A" />
      <path d="M214 508c118 52 262 58 384 12 10 18 10 40 2 58-128 46-276 40-390-10-6-20-4-42 4-60Z" />
      <path d="M300 540l-10 56M392 556l-2 60M488 552l8 58" stroke="#F9D9A8" strokeWidth="14" />
      <path d="M508 646l62-10" stroke="#F9D9A8" strokeWidth="14" />
    </g>
  ),
  crown: (
    <g transform="rotate(4 425 200)">
      <path d="M306 268l-16-138 74 62 61-92 61 92 74-62-16 138Z" fill="#F7C531" />
      <path d="M306 236h238v34H306Z" fill="#E5A91B" />
      <circle cx="425" cy="253" r="13" fill="#E2574C" /><circle cx="352" cy="253" r="10" fill="#2F8F5B" /><circle cx="498" cy="253" r="10" fill="#2F8F5B" />
    </g>
  ),
  headphones: (
    <g>
      <path d="M236 420C232 290 300 214 424 214s190 84 184 214" fill="none" stroke="#1F2937" strokeWidth="30" strokeLinecap="round" />
      <rect x="196" y="372" width="66" height="122" rx="32" fill="#E2574C" /><rect x="578" y="380" width="66" height="122" rx="32" fill="#E2574C" />
      <rect x="244" y="384" width="24" height="98" rx="12" fill="#1F2937" /><rect x="572" y="392" width="24" height="98" rx="12" fill="#1F2937" />
    </g>
  ),
}

/** The bunny, in whatever the player dressed it in. `trying` shows an outfit before buying. */
export default function Bunny({ className = "", trying, style }: { className?: string; trying?: OutfitId | null; style?: React.CSSProperties }) {
  const worn = useOutfit()
  const outfit = trying === undefined ? worn : trying
  return (
    <span aria-hidden className={`pointer-events-none block ${/absolute|relative/.test(className) ? "" : "relative"} ${className}`} style={style} data-outfit={outfit ?? "none"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/me-bunny.svg" alt="" draggable={false} className="absolute inset-0 h-full w-full" />
      {outfit && <svg viewBox="0 0 824 824" className="absolute inset-0 h-full w-full">{ART[outfit]}</svg>}
    </span>
  )
}
