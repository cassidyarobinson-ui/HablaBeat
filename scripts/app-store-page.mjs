// Fills in the App Store page for the next version as a draft: text, screenshots and the newest build.
// It never submits anything for review. That button stays with the owner.
// `node scripts/app-store-page.mjs KEYFILE VERSION`
import { createHash, createPrivateKey, sign } from "node:crypto"
import { readFileSync, readdirSync } from "node:fs"

const [keyFile, version] = process.argv.slice(2)
const APP = "6772297172", LOCALE = "en-US", DIR = "docs/app-store/", SHOTS = "APP_IPHONE_67"
const EDITABLE = ["PREPARE_FOR_SUBMISSION", "DEVELOPER_REJECTED", "REJECTED", "METADATA_REJECTED", "INVALID_BINARY"]
const key = createPrivateKey(readFileSync(keyFile))
const say = (title, text) => console.log(`::notice title=${title}::${text}`)
const stop = (text) => { console.log(`::error title=App Store page::${text}`); process.exit(1) }

const b64 = (v) => Buffer.from(JSON.stringify(v)).toString("base64url")
async function apple(method, path, body) {
  const now = Math.floor(Date.now() / 1000)
  const text = `${b64({ alg: "ES256", kid: process.env.KEY_ID.trim(), typ: "JWT" })}.${b64({ iss: process.env.ISSUER_ID.trim(), iat: now - 30, exp: now + 600, aud: "appstoreconnect-v1" })}`
  const token = `${text}.${sign("sha256", Buffer.from(text), { key, dsaEncoding: "ieee-p1363" }).toString("base64url")}`
  const r = await fetch(`https://api.appstoreconnect.apple.com/v1/${path}`, { method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: body && JSON.stringify(body) })
  const data = await r.json().catch(() => ({}))
  if (!r.ok) stop(`${method} ${path.split("?")[0].replace(/[0-9a-f-]{36}/g, "…")} answered ${r.status}: ${(data.errors ?? []).map((e) => e.detail ?? e.title).join("; ")}`)
  return data.data
}
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000))

// The version page
const versions = await apple("GET", `apps/${APP}/appStoreVersions?filter[platform]=IOS&limit=10`)
console.log("Versions:", versions.map((v) => `${v.attributes.versionString} ${v.attributes.appStoreState}`).join(", "))
let page = versions.find((v) => EDITABLE.includes(v.attributes.appStoreState))
if (!page && versions.some((v) => v.attributes.versionString === version)) stop(`Version ${version} is already with Apple, so it can't be changed`)
if (!page) {
  page = await apple("POST", "appStoreVersions", { data: { type: "appStoreVersions", attributes: { platform: "IOS", versionString: version, releaseType: "MANUAL" }, relationships: { app: { data: { type: "apps", id: APP } } } } })
} else if (page.attributes.versionString !== version) {
  await apple("PATCH", `appStoreVersions/${page.id}`, { data: { type: "appStoreVersions", id: page.id, attributes: { versionString: version } } })
}

// The words
const words = await apple("GET", `appStoreVersions/${page.id}/appStoreVersionLocalizations`)
const text = words.find((w) => w.attributes.locale === LOCALE) ?? stop(`No ${LOCALE} text. Found: ${words.map((w) => w.attributes.locale).join(", ")}`)
await apple("PATCH", `appStoreVersionLocalizations/${text.id}`, { data: { type: "appStoreVersionLocalizations", id: text.id, attributes: {
  description: readFileSync(DIR + "description.txt", "utf8").trim(), whatsNew: readFileSync(DIR + "whats-new.txt", "utf8").trim() } } })
say("Text", "Description and What's New are filled in")

// The pictures: new ones go up first, and old ones only come off once Apple has accepted them
const sets = await apple("GET", `appStoreVersionLocalizations/${text.id}/appScreenshotSets`)
const old = []
for (const s of sets) for (const p of await apple("GET", `appScreenshotSets/${s.id}/appScreenshots`)) old.push(p.id)
console.log("Screenshot sets before:", sets.map((s) => s.attributes.screenshotDisplayType).join(", "), "pictures:", old.length)
const set = sets.find((s) => s.attributes.screenshotDisplayType === SHOTS) ?? await apple("POST", "appScreenshotSets", { data: { type: "appScreenshotSets", attributes: { screenshotDisplayType: SHOTS }, relationships: { appStoreVersionLocalization: { data: { type: "appStoreVersionLocalizations", id: text.id } } } } })
const fresh = []
for (const name of readdirSync(DIR).filter((f) => f.endsWith(".jpg")).sort()) {
  const file = readFileSync(DIR + name)
  const shot = await apple("POST", "appScreenshots", { data: { type: "appScreenshots", attributes: { fileName: name, fileSize: file.length }, relationships: { appScreenshotSet: { data: { type: "appScreenshotSets", id: set.id } } } } })
  for (const op of shot.attributes.uploadOperations) {
    const r = await fetch(op.url, { method: op.method, headers: Object.fromEntries(op.requestHeaders.map((h) => [h.name, h.value])), body: file.subarray(op.offset, op.offset + op.length) })
    if (!r.ok) stop(`${name} did not upload (${r.status})`)
  }
  await apple("PATCH", `appScreenshots/${shot.id}`, { data: { type: "appScreenshots", id: shot.id, attributes: { uploaded: true, sourceFileChecksum: createHash("md5").update(file).digest("hex") } } })
  fresh.push({ id: shot.id, name })
}
for (const f of fresh) for (let i = 0; ; i++) {
  const { state, errors } = (await apple("GET", `appScreenshots/${f.id}`)).attributes.assetDeliveryState
  if (state === "COMPLETE") break
  if (state === "FAILED" || i > 40) stop(`${f.name}: ${state} ${(errors ?? []).map((e) => e.description).join("; ")}`)
  await wait(5)
}
for (const id of old) await apple("DELETE", `appScreenshots/${id}`)
say("Screenshots", `${fresh.length} new ones added, ${old.length} old ones taken off this version`)

// The newest build Apple has finished with
const versionsOfBuilds = await apple("GET", `preReleaseVersions?filter[app]=${APP}&filter[version]=${version}&filter[platform]=IOS`)
if (!versionsOfBuilds.length) stop(`Apple has no build of ${version}`)
const builds = await apple("GET", `builds?filter[app]=${APP}&filter[preReleaseVersion]=${versionsOfBuilds[0].id}&sort=-uploadedDate&limit=10`)
console.log("Builds:", builds.map((b) => `${b.attributes.version} ${b.attributes.processingState} ${b.attributes.uploadedDate}`).join(", "))
const build = builds[0]?.attributes.processingState === "VALID" ? builds[0] : stop(`The newest build (${builds[0]?.attributes.version}) is ${builds[0]?.attributes.processingState}, not ready`)
await apple("PATCH", `appStoreVersions/${page.id}/relationships/build`, { data: { type: "builds", id: build.id } })
say("Build", `Build ${build.attributes.version} of ${version} is chosen`)

const now = (await apple("GET", `appStoreVersions/${page.id}`)).attributes
say("App Store page", `Version ${now.versionString} is a draft (${now.appStoreState}), release ${now.releaseType}. Not submitted`)
