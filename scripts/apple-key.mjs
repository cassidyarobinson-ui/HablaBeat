// Checks the App Store Connect key before a Mac is needed. Prints what is wrong, never the values.
// `node scripts/apple-key.mjs` checks; `node scripts/apple-key.mjs write FILE` saves the tidied key.
import { createPrivateKey, sign } from "node:crypto"
import { writeFileSync } from "node:fs"

const fail = (text) => { console.log(`::error title=Apple key::${text}`); process.exit(1) }
const read = (name) => (process.env[name] ?? "").trim() || fail(`The repository secret APPLE_${name} is missing`)
const keyId = read("KEY_ID"), issuer = read("ISSUER_ID"), raw = read("API_KEY")

if (!/^[A-Z0-9]{10}$/.test(keyId)) fail(`APPLE_KEY_ID should be 10 capital letters and numbers. The saved one has ${keyId.length} characters or a wrong character`)
if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(issuer)) fail(`APPLE_ISSUER_ID should be 36 characters with 4 dashes. The saved one has ${issuer.length} characters${issuer === keyId ? " and is the same as the key ID" : ""}${/PRIVATE KEY/.test(issuer) ? " and is the key file" : ""}`)
const body = raw.replace(/-+\s*(BEGIN|END) PRIVATE KEY\s*-+/g, "").replace(/\s/g, "")
const pem = `-----BEGIN PRIVATE KEY-----\n${body.match(/.{1,64}/g)?.join("\n") ?? ""}\n-----END PRIVATE KEY-----\n`
let key
try { key = createPrivateKey(pem) } catch { fail(`APPLE_API_KEY is not a complete key. It should be all the text in the .p8 file; the saved one has ${raw.length} characters${/BEGIN PRIVATE KEY/.test(raw) ? "" : " and no BEGIN line"}`) }
if (key.asymmetricKeyType !== "ec") fail("APPLE_API_KEY is a different kind of key than App Store Connect uses")

if (process.argv[2] === "write") {
  writeFileSync(process.argv[3], pem, { mode: 0o600 })
} else {
  const b64 = (v) => Buffer.from(JSON.stringify(v)).toString("base64url")
  const ask = async (path, who) => {
    const now = Math.floor(Date.now() / 1000)
    const text = `${b64({ alg: "ES256", kid: keyId, typ: "JWT" })}.${b64({ ...who, iat: now - 30, exp: now + 600, aud: "appstoreconnect-v1" })}`
    const token = `${text}.${sign("sha256", Buffer.from(text), { key, dsaEncoding: "ieee-p1363" }).toString("base64url")}`
    const r = await fetch(`https://api.appstoreconnect.apple.com/v1/${path}`, { headers: { Authorization: `Bearer ${token}` } })
    return { status: r.status, data: await r.json().catch(() => ({})) }
  }
  const team = { iss: issuer }
  const apps = await ask("apps?filter[bundleId]=com.hablabeat.app&fields[apps]=bundleId", team)
  if (apps.status === 401) {
    const personal = await ask("apps?limit=1", { sub: "user" })
    fail(personal.status !== 401
      ? "This is an Individual key. Uploading needs one from the Team Keys tab"
      : "All three values look complete, but Apple does not recognize them together. The key ID, issuer ID and key file must come from the same key and account, and the key must still be active")
  }
  if (apps.status !== 200) fail(`Apple answered ${apps.status}: ${apps.data.errors?.[0]?.title ?? "no reason given"}`)
  if (!apps.data.data?.length) fail("The key works, but its account has no app called com.hablabeat.app")
  const users = await ask("users?limit=1", team)
  if (users.status === 403) fail("The key works, but its Access is not Admin, which signing the app needs")
  console.log("::notice title=Apple key::Apple accepts the key and can see HablaBeat")
}
