import { useSyncExternalStore } from "react"

const WIDE = "(min-width: 1024px)"
const watch = (changed: () => void) => {
  const m = window.matchMedia(WIDE)
  m.addEventListener("change", changed)
  return () => m.removeEventListener("change", changed)
}

/** True on computer-size screens, which keep their own layout. */
export const useWide = () => useSyncExternalStore(watch, () => window.matchMedia(WIDE).matches, () => false)
