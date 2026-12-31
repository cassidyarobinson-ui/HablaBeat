// Accounts stay hidden until these two are filled in. Both are public by design:
// the database's own rules (supabase/migrations) decide who can read what.
export const ACCOUNT_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
export const ACCOUNT_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""
/** For previews: the screens work, but no email is sent and nothing leaves the device. */
export const ACCOUNT_DEMO = process.env.NEXT_PUBLIC_ACCOUNTS_DEMO === "1"
export const accountsOn = ACCOUNT_DEMO || (!!ACCOUNT_URL && !!ACCOUNT_KEY)
