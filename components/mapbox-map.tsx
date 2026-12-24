"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import maplibregl from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"
import { useGamepad, type PadButton } from "@/hooks/use-gamepad"

// ── World nodes with real geographic coordinates ──
const MAP_NODES: {
  sectionId: string
  label: string
  country: string
  icon: string
  lat: number
  lng: number
  category: "nouns" | "verbs"
  verbLetter?: string
  verbStyle?: { bg: string; color: string }
  bgColor?: string
}[] = [
  // Nouns — ordered by song number (1→24), positioned for mobile readability
  { sectionId: "alphabet-vowels", label: "Alphabet", country: "Mexico", icon: "✏️", lat: 23.6, lng: -102.5, category: "nouns", bgColor: "#a020b0" },
  { sectionId: "body-world", label: "Body", country: "Guatemala", icon: "🖐️", lat: 15.7, lng: -90.3, category: "nouns", bgColor: "#2090f0" },
  { sectionId: "roles-world", label: "Roles", country: "El Salvador", icon: "👨‍🌾", lat: 13.7, lng: -88.9, category: "nouns", bgColor: "#50b050" },
  { sectionId: "pets-syllables", label: "Pet", country: "Honduras", icon: "🐕", lat: 14.8, lng: -86.6, category: "nouns", bgColor: "#f06090" },
  { sectionId: "places", label: "Travel", country: "Nicaragua", icon: "🌴", lat: 12.9, lng: -85.2, category: "nouns", bgColor: "#e03030" },
  { sectionId: "numbers", label: "Numbers", country: "Costa Rica", icon: "🎲", lat: 9.9, lng: -84.1, category: "nouns", bgColor: "#8020a0" },
  { sectionId: "numbers-time", label: "Time", country: "Panama", icon: "🕐", lat: 8.5, lng: -80.1, category: "nouns", bgColor: "#1060c0" },
  { sectionId: "foods", label: "Food", country: "Cuba", icon: "🌮", lat: 21.9, lng: -78.9, category: "nouns", bgColor: "#40a040" },
  { sectionId: "colors", label: "Colors", country: "Dominican Republic", icon: "🌈", lat: 18.9, lng: -70.5, category: "nouns", bgColor: "#f09000" },
  { sectionId: "feelings", label: "Feelings", country: "Puerto Rico", icon: "💖", lat: 18.2, lng: -66.4, category: "nouns", bgColor: "#00c0d0" },
  // Verbs — South America, spread for mobile readability
  { sectionId: "ar-verbs", label: "AR Verbs", country: "Colombia", icon: "", lat: 4.0, lng: -73.0, category: "verbs", verbLetter: "A", verbStyle: { bg: "linear-gradient(135deg,#1e1b4b,#312e81)", color: "#fbbf24" }, bgColor: "#f0d030" },
  { sectionId: "er-verbs", label: "ER Verbs", country: "Venezuela", icon: "", lat: 7.0, lng: -66.0, category: "verbs", verbLetter: "E", verbStyle: { bg: "linear-gradient(135deg,#164e63,#0e7490)", color: "#6ee7b7" }, bgColor: "#309040" },
  { sectionId: "ir-verbs", label: "IR Verbs", country: "Ecuador", icon: "", lat: -1.5, lng: -78.5, category: "verbs", verbLetter: "I", verbStyle: { bg: "linear-gradient(135deg,#4a1942,#831843)", color: "#f9a8d4" }, bgColor: "#c01060" },
  { sectionId: "preterite", label: "Quick Past", country: "Peru", icon: "⏪", lat: -10.0, lng: -75.0, category: "verbs", bgColor: "#f07000" },
  { sectionId: "imperfecto", label: "Long Past", country: "Bolivia", icon: "🔄", lat: -17.0, lng: -64.5, category: "verbs", bgColor: "#2090f0" },
  { sectionId: "futuro", label: "Future", country: "Paraguay", icon: "⏩", lat: -23.2, lng: -58.3, category: "verbs", bgColor: "#7020a0" },
  { sectionId: "conditional", label: "Conditional", country: "Uruguay", icon: "🤔", lat: -32.8, lng: -56.0, category: "verbs", bgColor: "#202080" },
  { sectionId: "pronouns", label: "Pronoun", country: "Chile", icon: "👥", lat: -33.0, lng: -71.0, category: "verbs", bgColor: "#00c0d0" },
  { sectionId: "advanced", label: "Advanced", country: "Argentina", icon: "🎓", lat: -37.0, lng: -63.0, category: "verbs", bgColor: "#f02060" },
]

const NOUN_NODES = MAP_NODES.filter(n => n.category === "nouns")
const VERB_NODES = MAP_NODES.filter(n => n.category === "verbs")

export type MapStop = { flag: string; state: "done" | "active" | "open" | "locked"; status: string }

// Neighbours in Central America sit too close to tap, so their pins are nudged
// apart, into open sea where there is some. [right, down] in pixels.
type Nudges = Record<string, [number, number]>
const PHONE_NUDGE: Nudges = {
  "body-world": [-26, -12], "roles-world": [-55, 45], "pets-syllables": [16, -19], "places": [-8, 46],
  "numbers": [-41, 90], "numbers-time": [16, 24], "foods": [-8, -27], "colors": [-12, 28], "feelings": [0, -41],
  "ar-verbs": [-12, 6], "er-verbs": [22, -4], "ir-verbs": [-14, 4], "preterite": [-8, 14], "conditional": [14, -4], "advanced": [-2, 12],
}
const WIDE_NUDGE: Nudges = {
  "body-world": [-20, -10], "roles-world": [-60, 60], "pets-syllables": [25, -30], "places": [20, 40],
  "numbers": [-30, 70], "numbers-time": [30, 10], "colors": [-20, 20], "feelings": [30, -20],
  "ar-verbs": [-14, 0], "er-verbs": [50, 0], "ir-verbs": [-55, 4], "preterite": [-20, 26], "futuro": [22, 0], "conditional": [24, 0], "pronouns": [-20, 0],
}

const PIN_CSS = `
  .hb-pin { cursor: pointer; background: none; border: 0; padding: 0; font-family: inherit; z-index: 10; }
  .hb-pin.is-picked, .hb-pin:hover, .hb-pin:focus-visible { z-index: 100; }
  .hb-pin[data-state=active] { z-index: 20; }
  .hb-in { position: relative; display: flex; flex-direction: column; align-items: center; gap: 2px; transform-origin: 50% 100%; transition: transform .2s ease; }
  .hb-pin.is-picked .hb-in { transform: scale(1.5); }
  @media (hover: hover) { .hb-pin:hover .hb-in { transform: scale(1.2); } }
  .hb-pin:active .hb-in { transform: scale(.94); }
  .hb-dot { position: relative; width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; font-size: 25px; line-height: 1; background: #fff; border: 3px solid #94a3b8; box-shadow: 0 3px 8px rgba(15,23,42,.25); }
  .hb-pin[data-state=done] .hb-dot { border-color: #15803d; }
  .hb-pin[data-state=open] .hb-dot { border-color: #0A75D3; }
  .hb-pin[data-state=active] .hb-dot { border-color: #f59e42; background: #fff4e6; box-shadow: 0 0 0 5px rgba(245,158,66,.4), 0 3px 8px rgba(15,23,42,.25); }
  .hb-pin[data-state=locked] .hb-flag { opacity: .55; }
  .hb-pin.is-picked .hb-dot { border-color: #fbbf24; }
  .hb-badge { position: absolute; right: -7px; bottom: -5px; min-width: 21px; height: 21px; border-radius: 11px; display: grid; place-items: center; font-size: 11px; font-weight: 900; color: #fff; background: #15803d; border: 2px solid #fff; }
  .hb-pin[data-state=locked] .hb-badge { background: #e2e8f0; }
  .hb-name { background: #fff; color: #0f172a; border-radius: 7px; padding: 2px 6px; font-size: 12px; font-weight: 800; line-height: 1.15; white-space: nowrap; box-shadow: 0 1px 4px rgba(15,23,42,.25); }
  .hb-bunny { position: absolute; top: -40px; left: 50%; width: 42px; height: 42px; margin-left: -21px; pointer-events: none; }
  .hb-topic { display: none; }
  @media (max-width: 767px) { .maplibregl-ctrl-top-right { top: 64px; } }
  @media (min-width: 768px) {
    .hb-dot { width: 58px; height: 58px; font-size: 32px; }
    .hb-name { font-size: 14px; padding: 3px 9px; text-align: center; }
    .hb-topic { display: block; font-size: 12px; font-weight: 600; color: #475569; }
  }
`

interface MapboxMapProps {
  stops: Record<string, MapStop>
  /** The country to start on. */
  currentId: string
  onSelectSection: (sectionId: string, originX: string, originY: string) => void
  openSectionId?: string
  onHoverSound?: () => void
  flyToSectionId?: string // when set, map flies to this section's country
}

// Compute bounding box from marker nodes
function computeBounds(nodes: typeof MAP_NODES): [[number, number], [number, number]] {
  let minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity
  for (const n of nodes) {
    if (n.lng < minLng) minLng = n.lng
    if (n.lng > maxLng) maxLng = n.lng
    if (n.lat < minLat) minLat = n.lat
    if (n.lat > maxLat) maxLat = n.lat
  }
  return [[minLng, minLat], [maxLng, maxLat]]
}


// Padding for fitBounds — accounts for header, side panels, NOUNS/VERBS buttons
function getBoundsPadding(region: "nouns" | "verbs") {
  const isMobile = typeof window !== "undefined" && window.innerWidth < 768
  return isMobile
    ? { top: 135, right: 46, bottom: region === "nouns" ? 240 : 168, left: 46 }
    : { top: 160, right: 120, bottom: region === "nouns" ? 225 : 165, left: 120 }
}

const REGIONS = { nouns: "North & Central", verbs: "South America" } as const

export default function MapboxMap({ stops, currentId, onSelectSection, openSectionId, onHoverSound, flyToSectionId }: MapboxMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const markersRef = useRef<{ marker: maplibregl.Marker; category: "nouns" | "verbs"; sectionId: string }[]>([])
  const [activeRegion, setActiveRegion] = useState<"nouns" | "verbs">(MAP_NODES.find((n) => n.sectionId === currentId)?.category ?? "nouns")
  const [selectedIndex, setSelectedIndex] = useState<number>(-1)
  const activeRegionRef = useRef<"nouns" | "verbs">(activeRegion)
  const selectedIndexRef = useRef<number>(-1)
  const onSelectSectionRef = useRef(onSelectSection)
  const onHoverSoundRef = useRef(onHoverSound)
  onSelectSectionRef.current = onSelectSection
  onHoverSoundRef.current = onHoverSound

  // Fit map to show all markers for a given region
  const fitToRegion = useCallback((region: "nouns" | "verbs", options?: { duration?: number; animate?: boolean }) => {
    const map = mapRef.current
    if (!map) return
    const nodes = region === "nouns" ? NOUN_NODES : VERB_NODES
    const bounds = computeBounds(nodes)
    const padding = getBoundsPadding(region)
    map.fitBounds(bounds as [[number, number], [number, number]], {
      padding,
      duration: options?.duration ?? 1200,
      animate: options?.animate ?? true,
      maxZoom: 6,
    })
  }, [])

  // Zoom into country, then open the overlay
  const zoomAndOpen = useCallback((node: typeof MAP_NODES[number]) => {
    const map = mapRef.current
    if (!map) {
      onSelectSectionRef.current(node.sectionId, "50%", "50%")
      return
    }
    map.flyTo({ center: [node.lng, node.lat], zoom: 6, duration: 800, essential: true })
    setTimeout(() => {
      const point = map.project([node.lng, node.lat])
      const rect = containerRef.current?.getBoundingClientRect()
      if (point && rect) {
        const pctX = ((point.x / rect.width) * 100).toFixed(1) + "%"
        const pctY = ((point.y / rect.height) * 100).toFixed(1) + "%"
        onSelectSectionRef.current(node.sectionId, pctX, pctY)
      } else {
        onSelectSectionRef.current(node.sectionId, "50%", "50%")
      }
    }, 850)
  }, [])

  // Keep refs in sync
  activeRegionRef.current = activeRegion
  selectedIndexRef.current = selectedIndex

  const getActiveNodes = useCallback(() => {
    return activeRegionRef.current === "nouns" ? NOUN_NODES : VERB_NODES
  }, [])

  // Highlight selected marker, un-highlight others
  const highlightMarker = useCallback((index: number) => {
    const nodes = getActiveNodes()
    markersRef.current.forEach(({ marker, category, sectionId }) => {
      const picked = category === activeRegionRef.current && nodes[index]?.sectionId === sectionId
      marker.getElement().classList.toggle("is-picked", picked)
    })
  }, [getActiveNodes])

  const showMarkersForRegion = useCallback((region: "nouns" | "verbs") => {
    markersRef.current.forEach(({ marker, category }) => {
      const el = marker.getElement()
      if (category === region) {
        el.style.display = "block"
        el.style.opacity = "1"
        el.style.pointerEvents = "auto"
      } else {
        el.style.display = "none"
        el.style.opacity = "0"
        el.style.pointerEvents = "none"
      }
    })
  }, [])

  const flyTo = useCallback((region: "nouns" | "verbs") => {
    const map = mapRef.current
    if (!map) return
    setActiveRegion(region)
    activeRegionRef.current = region
    setSelectedIndex(-1)
    selectedIndexRef.current = -1
    showMarkersForRegion(region)
    markersRef.current.forEach(({ marker }) => marker.getElement().classList.remove("is-picked"))
    fitToRegion(region, { duration: 1200 })
  }, [showMarkersForRegion, fitToRegion])

  // Dance pad navigation
  // Navigate through ALL nodes in order (nouns then verbs), auto-switching region
  const navigateToGlobalIndex = useCallback((globalIdx: number) => {
    const total = MAP_NODES.length
    const idx = ((globalIdx % total) + total) % total // wrap around
    const node = MAP_NODES[idx]
    const targetRegion = node.category === "nouns" ? "nouns" : "verbs"

    // Switch region if needed
    if (activeRegionRef.current !== targetRegion) {
      setActiveRegion(targetRegion)
      activeRegionRef.current = targetRegion
      showMarkersForRegion(targetRegion)
      fitToRegion(targetRegion, { duration: 800 })
      // After region switch animation, highlight and pan to the node
      setTimeout(() => {
        const regionNodes = targetRegion === "nouns" ? NOUN_NODES : VERB_NODES
        const localIdx = regionNodes.findIndex(n => n.sectionId === node.sectionId)
        setSelectedIndex(localIdx)
        selectedIndexRef.current = localIdx
        highlightMarker(localIdx)
        mapRef.current?.flyTo({ center: [node.lng, node.lat], duration: 600, essential: true })
      }, 850)
    } else {
      const regionNodes = targetRegion === "nouns" ? NOUN_NODES : VERB_NODES
      const localIdx = regionNodes.findIndex(n => n.sectionId === node.sectionId)
      setSelectedIndex(localIdx)
      selectedIndexRef.current = localIdx
      highlightMarker(localIdx)
      mapRef.current?.flyTo({ center: [node.lng, node.lat], duration: 600, essential: true })
    }
  }, [highlightMarker, showMarkersForRegion])

  // Get current global index from active region + selectedIndex
  const getGlobalIndex = useCallback(() => {
    if (selectedIndexRef.current < 0) return -1
    const regionNodes = activeRegionRef.current === "nouns" ? NOUN_NODES : VERB_NODES
    const node = regionNodes[selectedIndexRef.current]
    if (!node) return -1
    return MAP_NODES.findIndex(n => n.sectionId === node.sectionId)
  }, [])

  const handlePadPress = useCallback((btn: PadButton) => {
    if (btn === "left") {
      const globalIdx = getGlobalIndex()
      navigateToGlobalIndex(globalIdx <= 0 ? MAP_NODES.length - 1 : globalIdx - 1)
    } else if (btn === "right") {
      const globalIdx = getGlobalIndex()
      navigateToGlobalIndex(globalIdx < 0 ? 0 : globalIdx + 1)
    } else if (btn === "up" || btn === "down") {
      // Up/Down toggles between Nouns and Verbs
      const newRegion = activeRegionRef.current === "nouns" ? "verbs" : "nouns"
      flyTo(newRegion)
    } else if (btn === "start" || btn === "select") {
      // Select the current marker — zoom in then open
      if (selectedIndexRef.current >= 0) {
        const nodes = getActiveNodes()
        const node = nodes[selectedIndexRef.current]
        if (node) zoomAndOpen(node)
      }
    }
  }, [getActiveNodes, getGlobalIndex, navigateToGlobalIndex, flyTo, zoomAndOpen])

  useGamepad({ onPress: handlePadPress, enabled: !openSectionId })

  // Keyboard arrow support for map navigation
  useEffect(() => {
    if (openSectionId) return // Don't handle when overlay is open
    const handler = (e: KeyboardEvent) => {
      let btn: PadButton | null = null
      if (e.key === "ArrowLeft") btn = "left"
      else if (e.key === "ArrowRight") btn = "right"
      else if (e.key === "ArrowUp") btn = "up"
      else if (e.key === "ArrowDown") btn = "down"
      else if (e.key === "Enter" || e.key === " ") btn = "start"
      else if (e.key === "Escape" || e.key === "Backspace") btn = "select"
      if (!btn) return
      e.preventDefault()
      handlePadPress(btn)
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [openSectionId, handlePadPress])

  // When overlay opens, disable map interaction and hide markers; restore on close
  const prevOpenRef = useRef(openSectionId)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (openSectionId) {
      // Disable all map interaction
      map.dragPan.disable()
      map.scrollZoom.disable()
      map.touchZoomRotate.disable()
      map.doubleClickZoom.disable()
      map.keyboard.disable()
      // Hide all markers
      markersRef.current.forEach(({ marker }) => {
        const el = marker.getElement()
        el.style.pointerEvents = "none"
        el.style.opacity = "0"
        el.style.transition = "opacity 0.3s"
      })
    } else {
      // Re-enable map interaction
      map.dragPan.enable()
      map.scrollZoom.enable()
      map.touchZoomRotate.enable()
      map.doubleClickZoom.enable()
      map.keyboard.enable()
      // Fly back to region view and restore markers
      if (prevOpenRef.current) {
        fitToRegion(activeRegionRef.current, { duration: 800 })
      }
      // Restore markers for active region
      showMarkersForRegion(activeRegionRef.current)
    }
    prevOpenRef.current = openSectionId
  }, [openSectionId, showMarkersForRegion])

  // Fly map to a section's country when navigating between worlds inside the overlay
  useEffect(() => {
    if (!flyToSectionId || !mapRef.current) return
    const node = MAP_NODES.find(n => n.sectionId === flyToSectionId)
    if (node) {
      mapRef.current.flyTo({ center: [node.lng, node.lat], zoom: 6, duration: 800, essential: true })
    }
  }, [flyToSectionId])

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: "raster",
            tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
            tileSize: 256,
            attribution: "&copy; OpenStreetMap contributors",
          },
        },
        layers: [
          {
            id: "osm",
            type: "raster",
            source: "osm",
            minzoom: 0,
            maxzoom: 19,
          },
        ],
      },
      center: (activeRegion === "nouns" ? [-79, 12] : [-65, -15]) as [number, number], // temporary — fitBounds called on load
      zoom: 3,
      minZoom: 1.5,
      maxZoom: 8,
      pitchWithRotate: false,
      dragRotate: false,
      touchZoomRotate: true,
      attributionControl: false,
    })

// Phones pinch to zoom; the buttons would only cover the map.
    if (window.innerWidth >= 768) map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right")
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "top-right")

    mapRef.current = map

    map.on("load", () => {
      const phone = window.innerWidth < 768
      MAP_NODES.forEach((node) => {
        const stop = stops[node.sectionId]
        if (!stop) return
        const el = document.createElement("button")
        el.type = "button"
        el.className = "hb-pin"
        el.dataset.state = stop.state
        el.setAttribute("aria-label", `${node.country}, ${node.label}, ${stop.status}`)
        const badge = stop.state === "done" ? "✓" : stop.state === "locked" ? "🔒" : ""
        el.innerHTML = `<span class="hb-in">
          ${stop.state === "active" ? '<img class="hb-bunny" src="/images/me-bunny.svg" alt="">' : ""}
          <span class="hb-dot"><span class="hb-flag">${stop.flag}</span>${badge ? `<span class="hb-badge">${badge}</span>` : ""}</span>
          <span class="hb-name">${node.country === "Dominican Republic" && phone ? "Dominican Rep." : node.country}<span class="hb-topic">${node.label}</span></span>
        </span>`
        el.addEventListener("mouseenter", () => onHoverSoundRef.current?.())
        el.addEventListener("click", () => zoomAndOpen(node))

        const marker = new maplibregl.Marker({ element: el, anchor: "bottom", offset: (phone ? PHONE_NUDGE : WIDE_NUDGE)[node.sectionId] ?? [0, 0] })
          .setLngLat([node.lng, node.lat])
          .addTo(map)
        markersRef.current.push({ marker, category: node.category, sectionId: node.sectionId })
      })
      showMarkersForRegion(activeRegionRef.current)
      fitToRegion(activeRegionRef.current, { duration: 0, animate: false })
    })

    return () => {
      map.remove()
      mapRef.current = null
      markersRef.current = []
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="relative w-full h-full" style={{ minHeight: 400 }}>
      <style>{PIN_CSS}</style>
      <div ref={containerRef} className="w-full h-full" />

      {/* Selected marker name overlay */}
      {selectedIndex >= 0 && (
        <div style={{
          position: "absolute",
          top: 76,
          left: "50%",
          transform: "translateX(-50%)",
          background: "white",
          color: "#1e293b",
          padding: "10px 24px",
          borderRadius: 16,
          fontSize: 16,
          fontWeight: 900,
          fontFamily: "system-ui, -apple-system, sans-serif",
          boxShadow: "0 4px 16px rgba(0,0,0,0.15)",
          zIndex: 10,
          textAlign: "center",
          lineHeight: 1.3,
          border: `3px solid ${activeRegion === "nouns" ? "#2090f0" : "#7020a0"}`,
          textTransform: "uppercase" as const,
          letterSpacing: "0.08em",
        }}>
          <div>{(activeRegion === "nouns" ? NOUN_NODES : VERB_NODES)[selectedIndex]?.icon} {(activeRegion === "nouns" ? NOUN_NODES : VERB_NODES)[selectedIndex]?.label}</div>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>{(activeRegion === "nouns" ? NOUN_NODES : VERB_NODES)[selectedIndex]?.country}</div>
        </div>
      )}

      {/* Which half of the Americas */}
      <div role="group" aria-label="Part of the map" className="absolute left-1/2 top-3 z-10 flex -translate-x-1/2 rounded-full bg-white p-1" style={{ boxShadow: "0 3px 12px rgba(15,23,42,.2)" }}>
        {(["nouns", "verbs"] as const).map((region) => (
          <button key={region} onClick={() => flyTo(region)} aria-pressed={activeRegion === region}
            className="min-h-[44px] whitespace-nowrap rounded-full px-4 text-sm font-extrabold transition-colors"
            style={activeRegion === region ? { background: "#0A75D3", color: "#fff" } : { color: "#334155" }}>{REGIONS[region]}</button>
        ))}
      </div>
    </div>
  )
}
