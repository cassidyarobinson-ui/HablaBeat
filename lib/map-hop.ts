// From the map to a country's songs in one move: the bunny hops onto the country,
// its painting opens out from there, and the bunny lands on the song you're up to.

const SIZE = 88
type Box = { x: number; y: number; width: number }
const boxOf = (el: Element): Box => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width } }
const at = (b: Box) => `translate(${b.x}px, ${b.y}px) scale(${b.width / SIZE})`
const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()))
const done = (a: Animation) => a.finished.then(() => {}, () => {})

/** Where the bunny sits once the country's page is open. */
const homeBunny = () => document.querySelector<HTMLElement>('[data-testid="path-bunny"]')
  ?? document.querySelector<HTMLElement>('[data-testid="explore"] li [data-outfit]')
  ?? document.querySelector<HTMLElement>('[data-testid="explore"] [data-outfit]')

let hopping = false

export async function hopHome({ bunny, from, pin, map, song, open }: {
  /** A bunny to copy, dressed the way the player left it. */
  bunny: HTMLElement
  /** The bunny on the map now, if its country is showing. */
  from: HTMLElement | null
  /** The circle of the country that was picked. */
  pin: HTMLElement
  map: HTMLElement
  /** The song whose painting the page opens on. */
  song: number
  /** Switches to the country's page. */
  open: () => void
}) {
  if (hopping) return
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return open()
  hopping = true
  const layer = document.createElement("div")
  layer.dataset.testid = "map-hop"
  layer.style.cssText = "position:fixed;inset:0;z-index:35;overflow:hidden"
  const art = document.createElement("img")
  art.src = `/images/backgrounds/song-${song}.webp`
  art.alt = ""
  art.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;clip-path:circle(0px at 0 0)"
  const mover = document.createElement("div")
  mover.style.cssText = `position:absolute;left:0;top:0;width:${SIZE}px;height:${SIZE}px;transform-origin:0 0;filter:drop-shadow(0 0 7px rgba(255,255,255,.95))`
  const body = bunny.cloneNode(true) as HTMLElement
  body.className = "relative block"
  body.style.cssText = "width:100%;height:100%;transform-origin:50% 100%"
  mover.append(body)
  layer.append(art, mover)
  document.body.append(layer)
  const loaded = art.decode().catch(() => {})

  const hop = (a: Box, b: Box, ms: number, high: number) => {
    body.animate([
      { transform: "scale(1.16,.8)", offset: 0 },
      { transform: `translateY(${-high * 0.35}px) scale(.92,1.1)`, offset: 0.18, easing: "ease-out" },
      { transform: `translateY(${-high}px)`, offset: 0.5, easing: "ease-in" },
      { transform: "translateY(0) scale(.95,1.06)", offset: 0.84 },
      { transform: "scale(1.16,.82)", offset: 0.92 },
      { transform: "none", offset: 1 },
    ], { duration: ms })
    // Lands as the body comes down, not after
    return done(mover.animate([{ transform: at(a) }, { transform: at(b), offset: 0.84 }, { transform: at(b) }], { duration: ms, easing: "cubic-bezier(.4,.1,.5,1)", fill: "forwards" }))
  }

  let landing: HTMLElement | null = null
  try {
    // 1. Onto the country
    const p = pin.getBoundingClientRect()
    const small = 46
    const onPin: Box = { x: p.left + p.width / 2 - small / 2, y: p.top - small + 8, width: small }
    const start: Box = from ? boxOf(from) : { x: onPin.x, y: -small * 1.5, width: small }
    if (from) from.style.visibility = "hidden"
    const far = Math.hypot(start.x - onPin.x, start.y - onPin.y)
    await hop(start, onPin, far < 12 ? 340 : 520, Math.min(150, 50 + far * 0.25) * (SIZE / small))
    pin.animate([{ transform: "none" }, { transform: "scale(1.12,.86)" }, { transform: "none" }], { duration: 220 })

    // 2. The country's painting opens out from under the bunny
    await Promise.race([loaded, pause(900)])
    const cx = p.left + p.width / 2, cy = p.top + p.height / 2
    const reach = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy))
    map.style.transformOrigin = `${cx - map.getBoundingClientRect().left}px ${cy - map.getBoundingClientRect().top}px`
    map.animate([{ transform: "scale(1)" }, { transform: "scale(1.5)" }], { duration: 560, easing: "ease-in", fill: "forwards" })
    await done(art.animate([{ clipPath: `circle(${p.width / 2}px at ${cx}px ${cy}px)` }, { clipPath: `circle(${reach}px at ${cx}px ${cy}px)` }], { duration: 560, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" }))

    // 3. The page opens underneath, and the bunny hops to its place on it
    open()
    let last = ""
    for (let i = 0; i < 90; i++) {
      await frame()
      landing = homeBunny()
      const now = landing && landing.getBoundingClientRect().width > 0 ? at(boxOf(landing)) : ""
      if (now && now === last) break // it has stopped moving
      last = now
    }
    if (landing) landing.style.opacity = "0"
    const fade = done(art.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: "ease-out", fill: "forwards" }))
    if (landing) await hop(onPin, boxOf(landing), 560, 60)
    await fade
  } finally {
    if (landing) landing.style.opacity = ""
    layer.remove()
    hopping = false
  }
}
