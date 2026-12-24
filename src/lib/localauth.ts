// Compte local (version hors ligne) : le mot de passe n'est jamais stocké en clair.
// PBKDF2-SHA256 (200 000 itérations) + sel aléatoire ; un code de récupération permet de réinitialiser le mot de passe.

const KEY = "app_local_account"
const ITER = 200_000
const RECOVERY_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"

type Account = {
  username: string
  salt: string; hash: string
  recSalt: string; recHash: string
  iter: number
  createdAt: number
}

const enc = new TextEncoder()
const b64 = (u8: Uint8Array) => btoa(String.fromCharCode(...u8))
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const rand = (n: number) => crypto.getRandomValues(new Uint8Array(n))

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

function normRecovery(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "")
}

function newRecoveryCode(): string {
  const chars = Array.from(rand(16), (b) => RECOVERY_ALPHABET[b % RECOVERY_ALPHABET.length])
  return [0, 4, 8, 12].map((i) => chars.slice(i, i + 4).join("")).join("-")
}

function read(): Account | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Account) : null
  } catch { return null }
}

async function write(acc: Account): Promise<void> {
  localStorage.setItem(KEY, JSON.stringify(acc))
  try { await window.electronStorage?.set(KEY, acc) } catch {}
}

export function hasLocalAccount(): boolean { return read() !== null }
export function localUsername(): string | null { return read()?.username ?? null }

export async function removeLocalAccount(): Promise<void> {
  localStorage.removeItem(KEY)
  try { await window.electronStorage?.remove(KEY) } catch {}
}

/** Crée le compte du propriétaire (une seule fois). Renvoie le code de récupération à montrer une seule fois. */
export async function createLocalAccount(username: string, password: string): Promise<{ ok: true; recoveryCode: string } | { ok: false; error: string }> {
  const name = username.trim()
  if (read()) return { ok: false, error: "Un compte existe déjà sur cet appareil." }
  if (name.length < 2) return { ok: false, error: "Le nom doit contenir au moins 2 caractères." }
  if (password.length < 6) return { ok: false, error: "Le mot de passe doit contenir au moins 6 caractères." }
  const recoveryCode = newRecoveryCode()
  const salt = rand(16), recSalt = rand(16)
  await write({
    username: name,
    salt: b64(salt), hash: await pbkdf2(password, salt, ITER),
    recSalt: b64(recSalt), recHash: await pbkdf2(normRecovery(recoveryCode), recSalt, ITER),
    iter: ITER, createdAt: Date.now(),
  })
  return { ok: true, recoveryCode }
}

export async function verifyLocalLogin(username: string, password: string): Promise<boolean> {
  const acc = read()
  if (!acc) return false
  const hash = await pbkdf2(password, unb64(acc.salt), acc.iter)
  const okPass = same(hash, acc.hash)
  const okName = acc.username.toLowerCase() === username.trim().toLowerCase()
  if (!(okPass && okName)) await new Promise((r) => setTimeout(r, 600)) // ralentit les essais répétés
  return okPass && okName
}

/** Réinitialise le mot de passe avec le code de récupération ; renvoie un nouveau code. */
export async function resetWithRecovery(code: string, newPassword: string): Promise<{ ok: true; recoveryCode: string } | { ok: false; error: string }> {
  const acc = read()
  if (!acc) return { ok: false, error: "Aucun compte sur cet appareil." }
  if (newPassword.length < 6) return { ok: false, error: "Le mot de passe doit contenir au moins 6 caractères." }
  const hash = await pbkdf2(normRecovery(code), unb64(acc.recSalt), acc.iter)
  if (!same(hash, acc.recHash)) {
    await new Promise((r) => setTimeout(r, 600))
    return { ok: false, error: "Code de récupération incorrect." }
  }
  const recoveryCode = newRecoveryCode()
  const salt = rand(16), recSalt = rand(16)
  await write({
    ...acc,
    salt: b64(salt), hash: await pbkdf2(newPassword, salt, ITER),
    recSalt: b64(recSalt), recHash: await pbkdf2(normRecovery(recoveryCode), recSalt, ITER), iter: ITER,
  })
  return { ok: true, recoveryCode }
}
