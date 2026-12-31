"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import Bunny from "./bunny"
import WarmUp, { hasWarmUp } from "./warm-up"
import { cancelDownload, downloadSong, songMB, useSongFiles } from "@/lib/songs/downloads"

// The song a player is warming up for. It waits for them to finish and tap Play.
let holding: number | null = null
const listeners = new Set<() => void>()
const hold = (n: number | null) => { if (holding !== n) { holding = n; listeners.forEach((l) => l()) } }
const useHolding = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => holding, () => null)

/** The address to play a song from, or null until it is on the phone.
 *  Opening a song is the go-ahead to download it. */
export function useSongAudio(n: number): string | null {
  const file = useSongFiles()(n)
  const held = useHolding() === n
  useEffect(() => {
    if (file.state === "remote" || file.state === "paused" || file.state === "failed") void downloadSong(n)
    // Only when a song is opened: after that, a failed or stopped download waits for "Try again".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n])
  return file.state === "ready" && !held ? file.url : null
}

/** Full-screen "getting your song" page with progress, retry and a way out. */
export function SongLoader({ song, title, error, onRetry, onBack }: { song: number; title: string; error?: boolean; onRetry?: () => void; onBack: () => void }) {
  const file = useSongFiles()(song)
  const warm = useHolding() === song
  const [canWarmUp] = useState(() => hasWarmUp(song))
  useEffect(() => () => hold(null), [song])
  const [slow, setSlow] = useState(false)
  // Most songs arrive in a moment. The warm-up only comes out for a longer wait.
  const [long, setLong] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 400)
    const l = setTimeout(() => setLong(true), 3000)
    return () => { clearTimeout(t); clearTimeout(l) }
  }, [])

  const failed = file.state === "failed"
  const busy = file.state === "downloading" || file.state === "queued"
  const stopped = file.state === "paused" || file.state === "remote"
  const retry = () => { if (failed || stopped) void downloadSong(song); onRetry?.() }
  const pct = "pct" in file ? file.pct : 0

  const ready = warm && file.state === "ready"
  const showWarmUp = canWarmUp && long && !error && (busy || ready)

  let heading = "Getting your song ready…"
  let detail = ""
  if (failed && file.reason === "storage") {
    heading = "Not enough space"
    detail = `This song needs ${songMB(song)} MB. Free up some space on your phone, then try again.`
  } else if (failed) {
    heading = "The song didn't finish downloading"
    detail = pct > 0 ? `${pct}% is saved. Check your connection and we'll pick up where it stopped.` : "Check your connection and try again."
  } else if (error) {
    heading = "This song didn't open"
    detail = "Try again, or pick another song."
  } else if (ready) {
    heading = `${title} is ready!`
    detail = "Finish your warm-up, or start the song."
  } else if (busy) {
    heading = "Downloading…"
  }

  return (
    <div className="fixed inset-0 z-[210] safe-screen overflow-y-auto" style={{ background: "#eef4fd", color: "#0f172a" }} data-testid="song-loader">
      <div className="max-w-sm mx-auto min-h-full px-6 py-4 flex flex-col items-center justify-center text-center">
        {(slow || failed || error) && (
          <>
            <Bunny className={showWarmUp ? "h-16 w-16" : "h-24 w-24"} />
            <div role="status">
              <h1 className="font-black text-xl mt-3">{heading}</h1>
              {detail && <p className="text-gray-700 mt-1">{detail}</p>}
            </div>
            {busy && (
              <>
                <div className="w-full h-3 mt-4 rounded-full bg-white overflow-hidden">
                  <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${Math.max(3, pct)}%`, background: "#0A75D3" }} />
                </div>
              </>
            )}
            {ready && <button onClick={() => hold(null)} className="w-full min-h-[52px] mt-4 rounded-full font-black text-white active:scale-95 transition-transform" style={{ background: "#0A75D3" }}><span aria-hidden>▶</span> Play the song</button>}
            {showWarmUp && <WarmUp song={song} onTouch={() => hold(song)} />}
            {(failed || error) && (
              <button onClick={retry} className="w-full min-h-[52px] mt-6 rounded-full font-black text-white active:scale-95 transition-transform" style={{ background: "#0A75D3" }}>
                {failed && pct > 0 ? "Resume download" : "Try again"}
              </button>
            )}
          </>
        )}
        <button data-pad-back="" onClick={() => { cancelDownload(song); onBack() }} className="min-h-[48px] px-6 mt-3 rounded-full font-bold text-gray-700">Back to songs</button>
      </div>
    </div>
  )
}
