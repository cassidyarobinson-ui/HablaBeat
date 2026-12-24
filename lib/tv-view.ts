// TV view: turns songs sideways so a mirrored iPhone fills the TV.
// Everything else in the app stays upright.
import { ScreenOrientation } from "@capacitor/screen-orientation"
import { isApp } from "./songs/downloads"

const KEY = "hablabeat-tv-view"

export const getTvView = () => {
  try { return isApp() && localStorage.getItem(KEY) === "true" } catch { return false }
}
export const setTvView = (on: boolean) => {
  try { localStorage.setItem(KEY, String(on)) } catch {}
}

/** Call with true while a song is on screen, false everywhere else. */
export function turnSideways(on: boolean) {
  if (!isApp()) return
  document.body.classList.toggle("tv-play", on)
  ScreenOrientation.lock({ orientation: on ? "landscape" : "portrait" }).catch(() => {})
}
