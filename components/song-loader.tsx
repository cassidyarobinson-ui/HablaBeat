"use client"

import { useEffect, useState } from "react"
import { cancelDownload, downloadSong, songMB, useSongFiles } from "@/lib/songs/downloads"

/** The address to play a song from, or null until it is on the phone.
 *  Opening a song is the go-ahead to download it. */
export function useSongAudio(n: number): string | null {
  const file = useSongFiles()(n)
  useEffect(() => {
    if (file.state === "remote" || file.state === "paused") void downloadSong(n)
    // Only when the song changes: a failed or stopped download waits for "Try again".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n])
  return file.state === "ready" ? file.url : null
}

/** Full-screen "getting your song" page with progress, retry and a way out. */
export function SongLoader({ song, title, error, onRetry, onBack }: { song: number; title: string; error?: boolean; onRetry?: () => void; onBack: () => void }) {
  const file = useSongFiles()(song)
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 400)
    return () => clearTimeout(t)
  }, [])

  const failed = file.state === "failed"
  const busy = file.state === "downloading" || file.state === "queued"
  const stopped = file.state === "paused" || file.state === "remote"
  const retry = () => { if (failed || stopped) void downloadSong(song); onRetry?.() }
  const pct = "pct" in file ? file.pct : 0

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
  } else if (busy) {
    heading = `Getting ${title}`
    detail = `Downloads once, ${songMB(song)} MB. Then it plays offline.`
  }

  return (
    <div className="fixed inset-0 z-[210] safe-screen" style={{ background: "#eef4fd", color: "#0f172a" }} data-testid="song-loader">
      <div className="max-w-sm mx-auto h-full px-6 flex flex-col items-center justify-center text-center" role="status">
        {(slow || failed || error) && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/me-bunny.svg" alt="" className="w-24 h-24 object-contain" />
            <h1 className="font-black text-xl mt-4">{heading}</h1>
            {detail && <p className="text-gray-700 mt-1">{detail}</p>}
            {busy && (
              <>
                <div className="w-full h-3 mt-5 rounded-full bg-white overflow-hidden">
                  <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${Math.max(3, pct)}%`, background: "#0A75D3" }} />
                </div>
                <p className="font-bold mt-2 tabular-nums">{pct}%</p>
              </>
            )}
            {(failed || error) && (
              <button onClick={retry} className="w-full min-h-[52px] mt-6 rounded-full font-black text-white active:scale-95 transition-transform" style={{ background: "#0A75D3" }}>
                {failed && pct > 0 ? "Resume download" : "Try again"}
              </button>
            )}
          </>
        )}
        <button onClick={() => { cancelDownload(song); onBack() }} className="min-h-[48px] px-6 mt-3 rounded-full font-bold text-gray-700">Back to songs</button>
      </div>
    </div>
  )
}
