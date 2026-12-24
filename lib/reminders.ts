// The optional "song a day" reminder. The phone shows it by itself: no account, no server.
import { isApp } from "./songs/downloads"
import { addDays, dayKey } from "./daily"

const KEY = "hablabeat-reminder"
const ASKED = "hablabeat-reminder-asked"
const FIRST_ID = 7100
// Two weeks ahead. Someone who stops opening the app stops hearing from it.
const DAYS = 14
const TEXT = [
  "Your song for today is ready. It takes about 4 minutes.",
  "¡Hola! Sing one song and review five words.",
  "A little Spanish today? Your bunny is warmed up.",
]

export type Reminder = { hour: number; minute: number }

/** Preview links show the screen too, so it can be tried in a browser. */
export const isPreview = () => typeof window !== "undefined" && !isApp() && window.location.hostname.endsWith(".vercel.app")
export const canRemind = () => isApp() || isPreview()

export function getReminder(): Reminder | null {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "null") } catch { return null }
}
export const wasAsked = () => { try { return localStorage.getItem(ASKED) === "true" } catch { return true } }
export const markAsked = () => { try { localStorage.setItem(ASKED, "true") } catch {} }

/** Returns false when the phone doesn't allow notifications. */
export async function setReminder(r: Reminder | null, doneToday: boolean): Promise<boolean> {
  if (r && isApp()) {
    const { LocalNotifications } = await import("@capacitor/local-notifications")
    if ((await LocalNotifications.requestPermissions()).display !== "granted") return false
  }
  try { localStorage.setItem(KEY, JSON.stringify(r)) } catch {}
  await syncReminders(doneToday)
  return true
}

/** Plans the next two weeks again. A day whose song is already done stays quiet. */
export async function syncReminders(doneToday: boolean) {
  if (!isApp()) return
  const r = getReminder()
  if (!r && !wasAsked()) return
  const { LocalNotifications } = await import("@capacitor/local-notifications")
  const ids = Array.from({ length: DAYS }, (_, i) => FIRST_ID + i)
  await LocalNotifications.cancel({ notifications: ids.map((id) => ({ id })) })
  if (!r) return
  const today = dayKey()
  const notifications = ids.flatMap((id, i) => {
    const [y, m, d] = addDays(today, i).split("-").map(Number)
    const at = new Date(y, m - 1, d, r.hour, r.minute)
    if (at <= new Date() || (i === 0 && doneToday)) return []
    return [{ id, title: "Time for today's song 🎵", body: TEXT[i % TEXT.length], schedule: { at } }]
  })
  await LocalNotifications.schedule({ notifications })
}
