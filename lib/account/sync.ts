import { useSyncExternalStore } from "react"
import { ACCOUNT_DEMO, ACCOUNT_KEY, ACCOUNT_URL, accountsOn } from "./config"
import { merge, PROGRESS_KEYS, same, type Snapshot } from "./merge"

type User = { id: string; email: string }
/** What an account service has to do. The real one is Supabase; previews use a pretend one. */
type Service = {
  user: () => Promise<User | null>
  sendCode: (email: string) => Promise<void>
  enterCode: (email: string, code: string) => Promise<User>
  load: (u: User) => Promise<Snapshot | null>
  save: (u: User, data: Snapshot) => Promise<void>
  remove: () => Promise<void>
  leave: () => Promise<void>
}

const BASE = "hablabeat-account-base"
type Base = { user: string; data: Snapshot }

let me: User | null = null
let known = false
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((l) => l())
const watch = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

/** The signed-in player's email, null when signed out, undefined until we know. */
export const useAccount = () => useSyncExternalStore(watch, () => (known ? me?.email ?? null : undefined), () => undefined)

let made: Promise<Service> | null = null
const service = () => (made ??= ACCOUNT_DEMO ? Promise.resolve(pretend()) : real().catch((e) => { made = null; throw e }))

async function real(): Promise<Service> {
  const { createClient } = await import("@supabase/supabase-js")
  const db = createClient(ACCOUNT_URL, ACCOUNT_KEY, { auth: { storageKey: "hablabeat-account", detectSessionInUrl: false } })
  const ok = (error: { message: string; status?: number } | null) => { if (error) throw Object.assign(new Error(error.message), { status: error.status }) }
  return {
    async user() { const u = (await db.auth.getSession()).data.session?.user; return u ? { id: u.id, email: u.email ?? "" } : null },
    async sendCode(email) { ok((await db.auth.signInWithOtp({ email })).error) },
    async enterCode(email, token) {
      const { data, error } = await db.auth.verifyOtp({ email, token, type: "email" })
      ok(error)
      if (!data.user) throw new Error("No user")
      return { id: data.user.id, email: data.user.email ?? email }
    },
    async load(u) { const { data, error } = await db.from("saved_progress").select("data").eq("user_id", u.id).maybeSingle(); ok(error); return (data?.data as Snapshot) ?? null },
    async save(u, data) { ok((await db.from("saved_progress").upsert({ user_id: u.id, data })).error) },
    async remove() { ok((await db.rpc("delete_my_account")).error); await db.auth.signOut({ scope: "local" }) },
    async leave() { await db.auth.signOut({ scope: "local" }) },
  }
}

function pretend(): Service {
  const get = <T,>(k: string, or: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? "") as T } catch { return or } }
  const put = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v))
  return {
    async user() { return get<User | null>("demo-account-user", null) },
    async sendCode() {},
    async enterCode(email) { const u = { id: email, email }; put("demo-account-user", u); return u },
    async load(u) { return get<Record<string, Snapshot>>("demo-account-cloud", {})[u.id] ?? null },
    async save(u, data) { put("demo-account-cloud", { ...get("demo-account-cloud", {}), [u.id]: data }) },
    async remove() { const all = get<Record<string, Snapshot>>("demo-account-cloud", {}); if (me) delete all[me.id]; put("demo-account-cloud", all); localStorage.removeItem("demo-account-user") },
    async leave() { localStorage.removeItem("demo-account-user") },
  }
}

const here = (): Snapshot => Object.fromEntries(PROGRESS_KEYS.map((k) => [k, localStorage.getItem(k)] as const).filter((x): x is readonly [string, string] => x[1] !== null))
const loadBase = (): Base | null => { try { return JSON.parse(localStorage.getItem(BASE) ?? "null") } catch { return null } }
const saveBase = (user: string, data: Snapshot) => localStorage.setItem(BASE, JSON.stringify({ user, data }))
const put = (data: Snapshot) => PROGRESS_KEYS.forEach((k) => (data[k] === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, data[k])))
/** On a main page with nothing open, so starting the app again goes unnoticed. */
const idle = () => !!document.querySelector('nav[aria-label="Main"]') && !document.querySelector('[data-pad-own], [role="dialog"]')

let busy: Promise<void> | null = null
/** The account has newer progress, waiting for a quiet moment to show it. */
let behind = false
/** Makes the account and this device match. `now` may restart the app to show progress from elsewhere. */
function sync(now = false): Promise<void> {
  return (busy ??= run(now).finally(() => { busy = null }))
}
async function run(now: boolean) {
  const u = me
  if (!u) return
  const s = await service()
  const there = (await s.load(u)) ?? {}
  const base = loadBase()
  const mine = here()
  // Progress left behind by someone else's account isn't this player's
  const all = base && base.user !== u.id ? there : merge(base?.data ?? {}, mine, there)
  const changes = !same(all, mine)
  behind = changes && !now && !idle()
  if (behind) return // Later, when nobody is mid-song
  if (!same(all, there)) await s.save(u, all)
  if (changes) put(all)
  saveBase(u.id, all)
  if (changes) location.reload()
}

let started = false
/** Call once when the app opens. */
export function startAccount() {
  if (!accountsOn || started) return
  started = true
  void service().then((s) => s.user()).then((u) => { me = u; known = true; tell(); return sync() }).catch(() => { known = true; tell() })
  const push = () => { const b = loadBase(); if (me && (!b || b.user !== me.id || !same(b.data, here()))) void sync().catch(() => {}) }
  setInterval(push, 20000)
  setInterval(() => { if (behind && idle()) void sync().catch(() => {}) }, 2000)
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") push(); else if (me) void sync().catch(() => {}) })
}

export const sendCode = async (email: string) => (await service()).sendCode(email)
export async function enterCode(email: string, code: string) {
  me = await (await service()).enterCode(email, code)
  known = true
  // If saving fails now, it tries again by itself in a moment
  await sync(true).catch(() => {})
  tell()
}
/** Saves, then clears this device for the next player. */
export async function signOut() {
  await busy?.catch(() => {})
  const s = await service()
  if (me) {
    const there = (await s.load(me)) ?? {}, base = loadBase()
    await s.save(me, merge(base?.user === me.id ? base.data : {}, here(), there))
  }
  await s.leave()
  put({})
  localStorage.removeItem(BASE)
  location.reload()
}
/** Removes the account and everything saved in it. Progress on this device stays. */
export async function deleteAccount() {
  await (await service()).remove()
  me = null
  localStorage.removeItem(BASE)
  tell()
}
