// Authentification locale Inventra : aucun serveur ni connexion Internet requis.
import accounts from "./accounts.json"

export type LocalRole = "proprietaire" | "gerant" | "vendeur"
export type LocalAccount = {
  u: string
  salt: string
  hash: string
  iter: number
  ownerId: string
  role: LocalRole
  active: boolean
  managed: boolean
}

type LegacyAccount = { u: string; salt: string; hash: string; iter: number }
const STORAGE_KEY = "inventra:local-accounts:v1"
const ITERATIONS = 310000
const enc = new TextEncoder()
const b64 = (u8: Uint8Array) => btoa(String.fromCharCode(...u8))
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

async function pbkdf2(secret: string, salt: Uint8Array, iter: number): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveBits"])
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt as unknown as BufferSource, iterations: iter }, key, 256)
  return b64(new Uint8Array(bits))
}

function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let r = 0
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return r === 0
}

function readManagedAccounts(): LocalAccount[] {
  if (typeof window === "undefined") return []
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]")
    return Array.isArray(parsed) ? parsed.filter((a) => a && typeof a.u === "string" && typeof a.ownerId === "string") : []
  } catch { return [] }
}

function legacyAccount(username: string): LegacyAccount | undefined {
  return (accounts as LegacyAccount[]).find((a) => a.u.toLowerCase() === username.trim().toLowerCase())
}

export function getLocalAccount(username: string): LocalAccount | null {
  const normalized = username.trim().toLowerCase()
  const managed = readManagedAccounts().find((a) => a.u.toLowerCase() === normalized)
  if (managed) return managed
  const legacy = legacyAccount(username)
  if (!legacy) return null
  return { ...legacy, ownerId: "u_" + legacy.u.trim().toLowerCase(), role: "proprietaire", active: true, managed: false }
}

/** Identifiant canonique d'un compte (ou null s'il n'existe pas). */
export function knownUsername(username: string): string | null {
  const account = getLocalAccount(username)
  return account?.active ? account.u : null
}

export async function verifyLocalLogin(username: string, password: string): Promise<boolean> {
  const account = getLocalAccount(username)
  const fallback = account ?? (accounts as LegacyAccount[])[0]
  const hash = await pbkdf2(password, unb64(fallback.salt), fallback.iter)
  const ok = !!account && account.active && same(hash, account.hash)
  if (!ok) await new Promise((r) => setTimeout(r, 600))
  return ok
}

export async function createLocalAccount(input: {
  username: string
  password: string
  role: Exclude<LocalRole, "proprietaire">
  ownerId: string
}): Promise<void> {
  const username = input.username.trim()
  if (!/^[a-zA-Z0-9._-]{3,24}$/.test(username)) throw new Error("Le nom doit contenir 3 à 24 caractères : lettres, chiffres, point, tiret ou underscore.")
  if (input.password.length < 8) throw new Error("Le mot de passe doit contenir au moins 8 caractères.")
  if (!input.ownerId) throw new Error("Compte propriétaire introuvable.")
  if (getLocalAccount(username)) throw new Error("Ce nom d'utilisateur existe déjà.")
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const account: LocalAccount = {
    u: username, salt: b64(salt), hash: await pbkdf2(input.password, salt, ITERATIONS),
    iter: ITERATIONS, ownerId: input.ownerId, role: input.role, active: true, managed: true,
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...readManagedAccounts(), account]))
}

export function listLocalAccounts(ownerId: string): LocalAccount[] {
  return readManagedAccounts().filter((a) => a.ownerId === ownerId)
}

export function setLocalAccountActive(username: string, ownerId: string, active: boolean): void {
  const next = readManagedAccounts().map((a) => a.ownerId === ownerId && a.u === username ? { ...a, active } : a)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
}

export function deleteLocalAccount(username: string, ownerId: string): void {
  const next = readManagedAccounts().filter((a) => !(a.ownerId === ownerId && a.u === username))
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
}
