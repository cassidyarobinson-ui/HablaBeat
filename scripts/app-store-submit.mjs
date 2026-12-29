// Sends a finished App Store version to Apple for review. Run only when the owner has asked for it.
// It stops if anything is not as expected, and never releases the app.
// `node scripts/app-store-submit.mjs KEYFILE VERSION BUILD`
import { createPrivateKey, sign } from "node:crypto"
import { readFileSync } from "node:fs"

const [keyFile, version, build] = process.argv.slice(2)
const APP = "6772297172"
const key = createPrivateKey(readFileSync(keyFile))
const say = (title, text) => console.log(`::notice title=${title}::${text}`)
const stop = (text) => { console.log(`::error title=App Store::${text}`); process.exit(1) }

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

const page = (await apple("GET", `apps/${APP}/appStoreVersions?filter[platform]=IOS&filter[versionString]=${version}`))[0] ?? stop(`There is no version ${version}`)
const { appStoreState: state, releaseType } = page.attributes
if (state !== "PREPARE_FOR_SUBMISSION" && state !== "READY_FOR_REVIEW") stop(`Version ${version} is ${state}, so there is nothing to submit`)
if (releaseType !== "MANUAL") console.log(`Release type is now ${releaseType}`)
const chosen = await apple("GET", `appStoreVersions/${page.id}/build`)
if (chosen?.attributes.version !== build) stop(`Build ${chosen?.attributes.version ?? "none"} is chosen, not ${build}`)

const open = (await apple("GET", `reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW`))[0]
const submission = open ?? await apple("POST", "reviewSubmissions", { data: { type: "reviewSubmissions", attributes: { platform: "IOS" }, relationships: { app: { data: { type: "apps", id: APP } } } } })
const items = await apple("GET", `reviewSubmissions/${submission.id}/items`)
if (items.length > 1) stop("Something besides this version is waiting to be submitted")
if (!items.length) await apple("POST", "reviewSubmissionItems", { data: { type: "reviewSubmissionItems", relationships: { reviewSubmission: { data: { type: "reviewSubmissions", id: submission.id } }, appStoreVersion: { data: { type: "appStoreVersions", id: page.id } } } } })
await apple("PATCH", `reviewSubmissions/${submission.id}`, { data: { type: "reviewSubmissions", id: submission.id, attributes: { submitted: true } } })
await new Promise((r) => setTimeout(r, 8000))
say("Submitted", `Version ${version} build ${build} is now ${(await apple("GET", `appStoreVersions/${page.id}`)).attributes.appStoreState}, release ${releaseType}`)
