// Only on the check-sound branch: drives the app by itself and shows what happened.
(() => {
  localStorage.setItem("hablabeat-tutorial-done", "true")
  const out = [], box = document.createElement("pre"), wait = (ms) => new Promise((r) => setTimeout(r, ms))
  box.style.cssText = "position:fixed;left:4px;right:4px;top:60px;z-index:99999;background:#000d;color:#7CFC98;font:11px/1.35 monospace;padding:8px;white-space:pre-wrap;pointer-events:none"
  const say = (t) => { out.push(t); box.textContent = out.join("\n"); document.body.appendChild(box); try { window.Capacitor.nativePromise("Filesystem", "writeFile", { path: "chk.txt", directory: "DOCUMENTS", data: out.join("\n"), encoding: "utf8" }).catch(() => {}) } catch {} }
  const A = window.Audio, made = []
  window.Audio = function (s) { const a = new A(s); made.push(a); return a }
  window.addEventListener("error", (e) => say("ERR " + e.message)); window.addEventListener("unhandledrejection", (e) => say("REJ " + (e.reason && e.reason.message || e.reason)))
  const C = window.AudioContext; let ctx, an
  window.AudioContext = class extends C { constructor(...a) { super(...a); ctx = this } }
  let read = 0; const dd = BaseAudioContext.prototype.decodeAudioData; BaseAudioContext.prototype.decodeAudioData = function (...a) { const p = dd.apply(this, a); p.then(() => read++, () => {}); return p }
  const cn = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (d, ...r) { if (d instanceof AudioDestinationNode) { an = this.context.createAnalyser(); cn.call(this, an) } return cn.call(this, d, ...r) }
  const peak = async (ms) => { let m = 0; const a = new Float32Array(2048), end = Date.now() + ms; while (Date.now() < end) { an && an.getFloatTimeDomainData(a); for (const x of a) m = Math.max(m, Math.abs(x)); await wait(25) } return m.toFixed(2) }
  const q = (s) => document.querySelector(s), btn = (t) => [...document.querySelectorAll("button")].find((b) => b.getBoundingClientRect().width && b.textContent.trim().includes(t))
  const song = async (n, name) => {
    made.length = 0; const b = btn("Play"); say(`${name}: Play button ${b ? "found" : "MISSING"}`); if (!b) return; b.click(); const t0 = Date.now()
    while (Date.now() - t0 < 40000 && !(made[0] && made[0].currentTime > 1)) { await wait(500); const l = q("[data-testid=song-loader]"); if (l && /didn|enough/.test(l.textContent)) break }
    const a = made[0]; say(`  after ${((Date.now() - t0) / 1000).toFixed(1)}s: time ${a ? a.currentTime.toFixed(1) : "no audio"} paused ${a && a.paused} err ${a && a.error && a.error.code + " " + a.error.message} src ${a && a.src.slice(-46)}`)
    const l = q("[data-testid=song-loader]"); if (l) say("  screen: " + l.textContent.slice(0, 120))
    a && a.pause()
  }
  const go = async () => {
    for (let i = 0; i < 60 && !q("[data-testid=stats]"); i++) await wait(500)
    await wait(3000); const step = localStorage.getItem("chk") || "1"
    say("v" + step + " " + location.href)
    if (step === "1") { localStorage.setItem("chk", "2"); await song(1, "song 1 (inside the app)"); localStorage.setItem("chk-log", out.join("\n")); await wait(500); location.reload(); return }
    if (step === "2") { out.push(...(localStorage.getItem("chk-log") || "").split("\n"))
      const s = [...document.querySelectorAll("button")].filter((b) => /El Salvador/.test(b.textContent)).pop(); say("El Salvador button " + !!s); s && s.click(); await wait(3500); localStorage.setItem("chk", "3"); await song(6, "next stop's song (download)"); localStorage.setItem("chk-log", out.join("\n")); await wait(500); location.reload(); return }
    out.push(...(localStorage.getItem("chk-log") || "").split("\n"))
    try { const r = await window.Capacitor.nativePromise("CapacitorHttp", "request", { url: "https://hablabeat.com/audio/song-20.m4a", method: "GET", headers: { Range: "bytes=0-524287" }, responseType: "arraybuffer" }); say("hablabeat.com song file: " + r.status + " " + JSON.stringify(r.headers).slice(0, 700) + " size " + String(r.data).length) } catch (e) { say("hablabeat.com FAIL " + (e.message || e)) }
    const n = [...document.querySelectorAll("nav[aria-label=Main] button")][3]; n.click(); await wait(900); q("[data-testid=dj-row]").click(); await wait(2500)
    const p = q("[data-dj-pad='1']"); say("pads " + document.querySelectorAll("[data-dj-pad]").length); p.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 })); await wait(3000)
    say(`sound files the app read by itself: ${read}`)
    say(`tap a word: sound engine ${ctx && ctx.state}, clock ${ctx && ctx.currentTime.toFixed(1)}, loudest ${await peak(3000)}`)
    for (const f of ["/audio/words/1.mp3", "/audio/band/perc.mp3"]) { try { const r = await fetch(f); const b = await r.arrayBuffer(); const t = b.byteLength; const d = await ctx.decodeAudioData(b); say(`${f} ${r.status} ${t}b ${d.duration.toFixed(1)}s`) } catch (e) { say(f + " FAIL " + e) } }
    q("[data-testid=dj-play]").click(); await wait(500); say("after stop: " + (ctx && ctx.state)); q("[data-testid=dj-play]").click(); await wait(2500); say(`play button: ${ctx.state}, loudest ${await peak(3000)}`); q("[data-testid=dj-mixer]").click(); await wait(300); document.querySelectorAll("[data-testid=dj-controls] [role=switch]").forEach((b) => b.click()); await wait(1200)
    say("band off, quiet: " + await peak(1500)); for (const i of [0, 3, 6]) { const p = q(`[data-dj-pad='${i}']`); p.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 })); say(`only the word ${p.textContent}: loudest ${await peak(1500)}`) }
    for (const i of [0, 1, 2, 3]) { q(`[data-dj-fx='${i}']`).dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 })); say(`only ${q(`[data-dj-fx='${i}']`).textContent}: loudest ${await peak(3500)}`) } say("DONE")
  }
  go().catch((e) => say("FAILED " + e.stack))
})()
