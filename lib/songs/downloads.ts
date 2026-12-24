// Song audio on the phone.
//
// The iOS app ships with a few starter songs. The rest are fetched from
// hablabeat.com the first time someone taps them, checked, and kept for good.
// On the website every song simply plays from its normal address.
import { useEffect, useSyncExternalStore } from "react"
import { Capacitor, CapacitorHttp } from "@capacitor/core"
import { Directory, Filesystem } from "@capacitor/filesystem"
import manifest from "./manifest.json"
import { sha256Hex } from "./sha256"

export const SITE = "https://hablabeat.com"

export type SongFile =
  | { state: "ready"; url: string }
  | { state: "remote" }
  | { state: "queued"; pct: number }
  | { state: "downloading"; pct: number }
  | { state: "paused"; pct: number }
  | { state: "failed"; pct: number; reason: "network" | "storage" }

type Entry = { path: string; bytes: number; sha256: string }
const SONGS = manifest.songs as Record<string, Entry>
const DIR = Directory.LibraryNoCloud
const FOLDER = "songs"
const CHUNK = 512 * 1024
const REMOTE: SongFile = { state: "remote" }

export const isApp = () => Capacitor.isNativePlatform()
export const isBundled = (n: number) => manifest.bundled.includes(n)
export const songBytes = (n: number) => SONGS[n]?.bytes ?? 0
/** Songs are saved at 128 kbps: 16,000 bytes a second. */
export const songMinutes = (n: number) => Math.max(1, Math.round(songBytes(n) / 16_000 / 60))
export const songMB = (n: number) => (songBytes(n) / 1e6).toFixed(1)

const fileName = (n: number) => `song-${n}-${SONGS[n].sha256.slice(0, 10)}.m4a`
const filePath = (n: number) => `${FOLDER}/${fileName(n)}`
const partPath = (n: number) => `${filePath(n)}.part`

// ── State, readable from any component ───────────────────────────────────────
const files: Record<number, SongFile> = {}
const listeners = new Set<() => void>()
let version = 0
function set(n: number, f: SongFile) {
  files[n] = f
  version++
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => { listeners.delete(l) }
}

export function getSongFile(n: number): SongFile {
  if (files[n]) return files[n]
  if (!isApp() || isBundled(n)) return (files[n] = { state: "ready", url: SONGS[n]?.path ?? "" })
  return REMOTE
}

/** Re-renders whenever any song's download state changes. */
export function useSongFiles(): (n: number) => SongFile {
  useSyncExternalStore(subscribe, () => version, () => 0)
  useEffect(() => { void scan() }, [])
  return getSongFile
}

/** Finds what earlier sessions downloaded. Runs once; the container path can
 *  change between app updates, so addresses are worked out fresh every launch. */
let scanning: Promise<void> | null = null
export function scan(): Promise<void> {
  if (!isApp()) return Promise.resolve()
  return (scanning ??= (async () => {
    const onDisk = await Filesystem.readdir({ path: FOLDER, directory: DIR }).then((r) => r.files, () => [])
    for (const key of Object.keys(SONGS)) {
      const n = Number(key)
      if (isBundled(n) || files[n]) continue
      const full = onDisk.find((f) => f.name === fileName(n))
      const part = onDisk.find((f) => f.name === `${fileName(n)}.part`)
      if (full && full.size === SONGS[n].bytes) set(n, { state: "ready", url: await localUrl(n) })
      else if (part && part.size > 0) set(n, { state: "paused", pct: pct(part.size, n) })
    }
  })())
}

async function localUrl(n: number) {
  const { uri } = await Filesystem.getUri({ path: filePath(n), directory: DIR })
  return Capacitor.convertFileSrc(uri)
}
const pct = (have: number, n: number) => Math.min(99, Math.floor((have / SONGS[n].bytes) * 100))

// ── Gameplay guard: no network, hashing or disk writes while notes are falling ─
let playing = false
let wake: (() => void)[] = []
export function setSongPlaying(on: boolean) {
  playing = on
  if (!on) { wake.forEach((w) => w()); wake = [] }
}
const whenIdle = () => (playing ? new Promise<void>((r) => wake.push(r)) : Promise.resolve())

// ── Queue: one song at a time, the one just tapped goes first ─────────────────
const queue: number[] = []
const cancelled = new Set<number>()
let current: number | null = null

export async function downloadSong(n: number, opts: { first?: boolean } = {}) {
  if (!isApp()) return
  await scan()
  cancelled.delete(n)
  const f = getSongFile(n)
  if (f.state === "ready" || f.state === "downloading") return
  const at = queue.indexOf(n)
  if (at >= 0) queue.splice(at, 1)
  if (opts.first === false) queue.push(n)
  else queue.unshift(n)
  set(n, { state: "queued", pct: "pct" in f ? f.pct : 0 })
  void pump()
}

export function cancelDownload(n: number) {
  const at = queue.indexOf(n)
  if (at >= 0) queue.splice(at, 1)
  if (current === n) { cancelled.add(n); return }
  const f = getSongFile(n)
  if (f.state === "queued") set(n, f.pct > 0 ? { state: "paused", pct: f.pct } : REMOTE)
}

export async function removeSong(n: number) {
  cancelDownload(n)
  if (isBundled(n) || current === n) return
  await Filesystem.deleteFile({ path: filePath(n), directory: DIR }).catch(() => {})
  await Filesystem.deleteFile({ path: partPath(n), directory: DIR }).catch(() => {})
  set(n, REMOTE)
}

export function allSongNumbers() {
  return Object.keys(SONGS).map(Number)
}

async function pump() {
  if (current !== null) return
  const n = queue.shift()
  if (n === undefined) return
  current = n
  try {
    await fetchSong(n)
    set(n, { state: "ready", url: await localUrl(n) })
  } catch (e) {
    const have = await partSize(n)
    if (e === CANCELLED) set(n, have > 0 ? { state: "paused", pct: pct(have, n) } : REMOTE)
    else set(n, { state: "failed", pct: pct(have, n), reason: e instanceof StorageError ? "storage" : "network" })
  } finally {
    current = null
    cancelled.delete(n)
    void pump()
  }
}

const CANCELLED = Symbol("cancelled")
class StorageError extends Error {}
class DamagedError extends Error {}

const partSize = (n: number) =>
  Filesystem.stat({ path: partPath(n), directory: DIR }).then((s) => s.size, () => 0)

const dropPart = (n: number) => Filesystem.deleteFile({ path: partPath(n), directory: DIR }).catch(() => {})

async function fetchSong(n: number) {
  for (let attempt = 0; ; attempt++) {
    await fetchParts(n)
    await whenIdle()
    try {
      await verify(n)
      break
    } catch (e) {
      // A damaged file starts over once, then reports the problem.
      if (!(e instanceof DamagedError) || attempt > 0) throw e
      await dropPart(n)
    }
  }
  try {
    await Filesystem.deleteFile({ path: filePath(n), directory: DIR }).catch(() => {})
    await Filesystem.rename({ from: partPath(n), to: filePath(n), directory: DIR, toDirectory: DIR })
  } catch {
    throw new StorageError()
  }
}

async function fetchParts(n: number) {
  const { path, bytes } = SONGS[n]
  let have = await partSize(n)
  if (have > bytes) { await dropPart(n); have = 0 }
  while (have < bytes) {
    await whenIdle()
    if (cancelled.has(n)) throw CANCELLED
    set(n, { state: "downloading", pct: pct(have, n) })
    const last = Math.min(have + CHUNK, bytes) - 1
    const data = await withRetry(() => fetchRange(SITE + path, have, last, bytes))
    if (cancelled.has(n)) throw CANCELLED
    await whenIdle()
    try {
      const target = { path: partPath(n), directory: DIR, data }
      if (have === 0) await Filesystem.writeFile({ ...target, recursive: true })
      else await Filesystem.appendFile(target)
    } catch {
      throw new StorageError()
    }
    have = last + 1
  }
}

/** One slice of the file as base64. Anything but the exact bytes asked for is an error. */
async function fetchRange(url: string, first: number, last: number, total: number): Promise<string> {
  const res = await CapacitorHttp.get({
    url,
    headers: { Range: `bytes=${first}-${last}` },
    responseType: "arraybuffer",
    connectTimeout: 15000,
    readTimeout: 30000,
  })
  const range = Object.entries(res.headers ?? {}).find(([k]) => k.toLowerCase() === "content-range")?.[1]
  if (res.status !== 206 || range !== `bytes ${first}-${last}/${total}`) throw new Error(`Unexpected reply ${res.status}`)
  const data = String(res.data)
  const size = (data.length / 4) * 3 - (data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0)
  if (size !== last - first + 1) throw new Error("Short reply")
  return data
}

async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn()
    } catch (e) {
      if (attempt >= 2) throw e
      await new Promise((r) => setTimeout(r, 800 * 3 ** attempt))
    }
  }
}

async function verify(n: number) {
  const { data } = await Filesystem.readFile({ path: partPath(n), directory: DIR })
  const bytes = typeof data === "string"
    ? Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
    : new Uint8Array(await data.arrayBuffer())
  if (bytes.length !== SONGS[n].bytes || (await sha256Hex(bytes)) !== SONGS[n].sha256) throw new DamagedError()
}
