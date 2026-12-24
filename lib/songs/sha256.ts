// SHA-256 of a byte array. Uses the system version when the web view offers it
// (custom URL schemes don't always), otherwise a plain implementation.
export async function sha256Hex(data: Uint8Array): Promise<string> {
  const subtle = globalThis.crypto?.subtle
  if (subtle) {
    try {
      return hex(new Uint8Array(await subtle.digest("SHA-256", data as unknown as ArrayBuffer)))
    } catch {}
  }
  return sha256Js(data)
}

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("")

const K = (() => {
  const k: number[] = []
  for (let n = 2; k.length < 64; n++) {
    let prime = true
    for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break }
    if (prime) k.push(((Math.cbrt(n) % 1) * 2 ** 32) | 0)
  }
  return new Int32Array(k)
})()

export function sha256Js(data: Uint8Array): string {
  const h = new Int32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19])
  const w = new Int32Array(64)
  const tail = new Uint8Array(((data.length + 9 + 63) & ~63) - (data.length & ~63))
  tail.set(data.subarray(data.length & ~63))
  tail[data.length & 63] = 0x80
  const tv = new DataView(tail.buffer)
  tv.setUint32(tail.length - 8, Math.floor(data.length / 0x20000000))
  tv.setUint32(tail.length - 4, (data.length << 3) >>> 0)

  const block = (b: Uint8Array, o: number) => {
    for (let i = 0; i < 16; i++, o += 4) w[i] = (b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]
    for (let i = 16; i < 64; i++) {
      const x = w[i - 15], y = w[i - 2]
      const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)
      const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0
    }
    let [a, bb, c, d, e, f, g, hh] = h
    for (let i = 0; i < 64; i++) {
      const s1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))
      const t1 = (hh + s1 + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0
      const s0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))
      const t2 = (s0 + ((a & bb) ^ (a & c) ^ (bb & c))) | 0
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0
    }
    h[0] += a; h[1] += bb; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh
  }
  for (let o = 0; o + 64 <= data.length; o += 64) block(data, o)
  for (let o = 0; o < tail.length; o += 64) block(tail, o)
  return Array.from(h, (x) => (x >>> 0).toString(16).padStart(8, "0")).join("")
}
