// Fidélité : niveaux, numéro de carte, messages. 1 point = 100 DA d'achats (règle de la caisse).
import type { Customer } from "./store"

export type Tier = { id: "bronze" | "argent" | "or" | "platine"; label: string; min: number; from: string; to: string; text: string; perk: string }

export const TIERS: Tier[] = [
  { id: "bronze", label: "Bronze", min: 0, from: "#8a5a3c", to: "#c98f64", text: "#fff7ee", perk: "Bienvenue dans la famille" },
  { id: "argent", label: "Argent", min: 500, from: "#4b5563", to: "#9ca3af", text: "#ffffff", perk: "Nos remerciements pour votre fidélité" },
  { id: "or", label: "Or", min: 2000, from: "#8a6a12", to: "#e2b93b", text: "#fffbea", perk: "Client privilégié" },
  { id: "platine", label: "Platine", min: 5000, from: "#0f172a", to: "#475569", text: "#f8fafc", perk: "Client d'exception" },
]

export function tierOf(points: number): Tier {
  return [...TIERS].reverse().find((t) => points >= t.min) ?? TIERS[0]
}

export function nextTier(points: number): { tier: Tier; missing: number } | null {
  const n = TIERS.find((t) => t.min > points)
  return n ? { tier: n, missing: n.min - points } : null
}

/** Numéro de carte à 8 chiffres : celui enregistré, sinon dérivé de l'identifiant (stable). */
export function cardNumber(c: Pick<Customer, "id" | "cardNo">): string {
  return c.cardNo || String(Math.abs(c.id) % 100000000).padStart(8, "0")
}
export const formatCardNo = (n: string) => n.replace(/(\d{4})(?=\d)/g, "$1 ")
/** Texte encodé dans le code-barres de la carte (préfixe CL pour ne pas confondre avec un produit). */
export const cardBarcode = (c: Pick<Customer, "id" | "cardNo">) => `CL${cardNumber(c)}`
export function customerByCard(customers: Customer[], scanned: string): Customer | undefined {
  const m = scanned.trim().toUpperCase().match(/^CL(\d{8})$/)
  return m ? customers.find((c) => cardNumber(c) === m[1]) : undefined
}

export function newCardNo(existing: Customer[]): string {
  const used = new Set(existing.map(cardNumber))
  for (let i = 0; i < 50; i++) {
    const n = String(Math.floor(10000000 + Math.random() * 89999999))
    if (!used.has(n)) return n
  }
  return String(Date.now()).slice(-8)
}

/** Numéro WhatsApp international (Algérie par défaut : 05… → 2135…). */
export function whatsappNumber(phone: string): string {
  const d = phone.replace(/\D/g, "")
  if (d.startsWith("00")) return d.slice(2)
  if (d.startsWith("0")) return "213" + d.slice(1)
  return d
}

export function welcomeMessage(shop: string, c: Customer): string {
  return `Bonjour ${c.name.split(" ")[0]} 👋\nMerci de votre confiance ! Bienvenue dans la famille ${shop}.\nVotre carte de fidélité n° ${formatCardNo(cardNumber(c))} est prête : à chaque achat vous gagnez des points, et plus vous nous êtes fidèle, plus nos avantages grandissent.\nÀ très bientôt ! ❤️`
}
