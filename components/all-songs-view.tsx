"use client"

import { gradeStars, Stars } from "./song-results"
import { useState } from "react"
import { allSongNumbers, cancelDownload, downloadSong, isApp, isBundled, removeSong, songBytes, songMB, useSongFiles } from "@/lib/songs/downloads"

type Song = { number: number; title: string }
type Group = { title: string; flag: string; songs: Song[] }

export default function AllSongsView({ groups, describe, grades, onPlay }: { groups: Group[]; describe: (n: number) => string; grades: Record<number, string>; onPlay: (s: Song) => void }) {
  const file = useSongFiles()
  const app = isApp()
  const [confirm, setConfirm] = useState<"all" | Song | null>(null)

  const numbers = allSongNumbers()
  const here = numbers.filter((n) => file(n).state === "ready")
  const missing = numbers.filter((n) => file(n).state !== "ready")
  const busy = missing.some((n) => ["queued", "downloading"].includes(file(n).state))
  const mb = (list: number[]) => Math.round(list.reduce((s, n) => s + songBytes(n), 0) / 1e6)
  const pill = "min-h-[44px] px-5 rounded-full font-black text-sm active:scale-95 transition-transform"

  return (
    <div className="px-4 pt-4 pb-16 max-w-md mx-auto text-gray-900" data-testid="all-songs">
      {app && (
        <div className="rounded-2xl bg-white p-4 mb-5 flex items-center gap-3" style={{ border: "1px solid #dfe7f3" }}>
          <div className="flex-1">
            <p className="font-black">{here.length} of {numbers.length} songs on this phone</p>
            <p className="text-sm text-gray-700">{missing.length ? "Tap any song to download and play it." : "Everything plays offline."}</p>
          </div>
          {missing.length > 0 && (busy
            ? <button onClick={() => missing.forEach(cancelDownload)} className={pill} style={{ background: "#e8eef8" }}>Stop</button>
            : <button onClick={() => setConfirm("all")} className={pill} style={{ background: "#e8eef8" }}>Get all</button>)}
        </div>
      )}

      {groups.map((g) => (
        <section key={g.title} className="mb-5">
          <h2 className="font-black mb-2">{g.flag} {g.title}</h2>
          {g.songs.map((s) => {
            const f = file(s.number)
            const status =
              f.state === "downloading" ? `Downloading ${f.pct}%`
              : f.state === "queued" ? "Waiting to download"
              : f.state === "paused" ? `${f.pct}% downloaded`
              : f.state === "failed" ? (f.reason === "storage" ? "Not enough space" : "Download stopped")
              : f.state === "remote" ? `${songMB(s.number)} MB` : ""
            return (
              <div key={s.number} className="flex items-center gap-1 mb-2 rounded-2xl bg-white pr-1" style={{ border: "1px solid #dfe7f3" }}>
                <button onClick={() => onPlay(s)} className="flex-1 min-w-0 flex items-center gap-3 p-2.5 text-left active:scale-[0.98] transition-transform">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/images/backgrounds/song-${s.number}.webp`} alt="" loading="lazy" className="w-12 h-12 rounded-xl object-cover flex-shrink-0" />
                  <span className="flex-1 min-w-0">
                    <span className="block font-black truncate">{s.title}</span>
                    <span className="block text-sm text-gray-700 truncate">{(app && status) || describe(s.number)}</span>
                  </span>
                  {grades[s.number] && <span style={{ color: "#A85B00" }}><Stars n={gradeStars(grades[s.number])} /></span>}
                </button>
                {app && !isBundled(s.number) && (
                  f.state === "ready"
                    ? <button onClick={() => setConfirm(s)} aria-label={`Remove ${s.title} from this phone`} className="w-11 h-11 flex-shrink-0 text-lg" style={{ color: "#15803d" }}>✓</button>
                    : f.state === "downloading" || f.state === "queued"
                      ? <button onClick={() => cancelDownload(s.number)} aria-label={`Stop downloading ${s.title}`} className="w-11 h-11 flex-shrink-0 text-gray-700">✕</button>
                      : <button onClick={() => void downloadSong(s.number, { first: false })} aria-label={`Download ${s.title}`} className="w-11 h-11 flex-shrink-0 text-xl font-black" style={{ color: "#0A75D3" }}>↓</button>
                )}
                {app && isBundled(s.number) && <span role="img" aria-label="On this phone" className="w-11 text-center text-lg" style={{ color: "#15803d" }}>✓</span>}
              </div>
            )
          })}
        </section>
      ))}

      {confirm && (
        <div className="fixed inset-0 z-[320] safe-screen flex items-end sm:items-center justify-center" style={{ background: "rgba(15,23,42,.55)" }} onClick={() => setConfirm(null)}>
          <div role="dialog" aria-modal="true" className="w-full max-w-md m-3 rounded-3xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <p className="font-black text-lg">{confirm === "all" ? `Get ${missing.length} songs?` : `Remove ${confirm.title}?`}</p>
            <p className="text-gray-700 mt-1 mb-4">{confirm === "all" ? `That's about ${mb(missing)} MB. Wi-Fi is best. You can stop any time.` : `Frees ${songMB(confirm.number)} MB. Your scores and progress stay.`}</p>
            <button className={`${pill} w-full text-white`} style={{ background: "#0A75D3" }}
              onClick={() => {
                if (confirm === "all") missing.forEach((n) => void downloadSong(n, { first: false }))
                else void removeSong(confirm.number)
                setConfirm(null)
              }}>{confirm === "all" ? "Get all songs" : "Remove from phone"}</button>
            <button className={`${pill} w-full mt-1 text-gray-700`} onClick={() => setConfirm(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  )
}
