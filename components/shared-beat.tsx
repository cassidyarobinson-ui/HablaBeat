"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import { readLink, type SharedBeat } from "@/lib/dj-share"

const DjBooth = dynamic(() => import("./dj-booth"), { ssr: false })

/** Opens DJ mode when the app was opened from a friend's link. */
export default function SharedBeatOpener() {
  const [shared, setShared] = useState<SharedBeat | null>(null)
  useEffect(() => {
    const look = () => {
      const s = readLink(location.hash)
      if (!s) return
      history.replaceState(history.state, "", location.pathname + location.search)
      setShared(s)
    }
    look()
    window.addEventListener("hashchange", look)
    return () => window.removeEventListener("hashchange", look)
  }, [])
  return shared && <DjBooth shared={shared} onClose={() => setShared(null)} />
}
