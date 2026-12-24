// Writes lib/songs/manifest.json: size and SHA-256 of every song's audio.
// The iOS app uses it to check downloads, so run it whenever public/audio changes
// (build-ios.sh does). A shipped app expects exactly the files it was built with:
// never replace a hosted song file in place, publish it under a new name instead.
import { createHash } from "node:crypto"
import { readFileSync, writeFileSync, existsSync } from "node:fs"

const songs = {}
for (let n = 1; n <= 50; n++) {
  const file = `public/audio/song-${n}.m4a`
  if (!existsSync(file)) throw new Error(`Missing ${file}`)
  const data = readFileSync(file)
  songs[n] = { path: `/audio/song-${n}.m4a`, bytes: data.length, sha256: createHash("sha256").update(data).digest("hex") }
}
writeFileSync("lib/songs/manifest.json", JSON.stringify({ version: 1, bundled: [1, 2, 3, 4, 5], songs }, null, 1) + "\n")
console.log(`[song-manifest] ${Object.keys(songs).length} songs`)
