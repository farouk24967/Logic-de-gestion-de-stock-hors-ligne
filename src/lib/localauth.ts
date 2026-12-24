// Connexion hors ligne : les comptes sont préparés à l'avance (src/lib/accounts.json) et vérifiés sur l'appareil.
// Aucun serveur, aucune création de compte. Seuls des hachages PBKDF2-SHA256 (200 000 itérations) sont stockés : jamais les mots de passe.
import accounts from "./accounts.json"

type Account = { u: string; salt: string; hash: string; iter: number }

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

const find = (username: string): Account | undefined =>
  (accounts as Account[]).find((a) => a.u.toLowerCase() === username.trim().toLowerCase())

/** Identifiant canonique d'un compte (ou null s'il n'existe pas). */
export function knownUsername(username: string): string | null {
  return find(username)?.u ?? null
}

/** Vérifie l'identifiant et le mot de passe. Un compte inconnu est vérifié quand même (même durée) pour ne rien révéler. */
export async function verifyLocalLogin(username: string, password: string): Promise<boolean> {
  const acc = find(username)
  const ref = acc ?? (accounts as Account[])[0]
  const hash = await pbkdf2(password, unb64(ref.salt), ref.iter)
  const ok = !!acc && same(hash, ref.hash)
  if (!ok) await new Promise((r) => setTimeout(r, 600)) // ralentit les essais répétés
  return ok
}
