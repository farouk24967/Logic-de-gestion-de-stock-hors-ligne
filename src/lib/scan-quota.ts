// Limite hebdomadaire de la reconnaissance par code-barres (recherches dans les bases externes).
// Les produits déjà dans Inventra, les résultats déjà mémorisés et les échecs réseau ne comptent pas.
// Remise à zéro chaque lundi. Compteur enregistré sur l'appareil, par compte.
import { useAuth } from "./store"

export const WEEKLY_LIMIT = 10

const nowMs = () => Date.now()

/** Lundi (AAAA-MM-JJ, heure locale) de la semaine de la date donnée. */
export function weekStart(ts = nowMs()): string {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

const key = () => `inventra_scan_quota_${useAuth.getState().user?.id ?? "anon"}`

function read(): { week: string; used: number } {
  try {
    const v = JSON.parse(localStorage.getItem(key()) || "null")
    if (v && v.week === weekStart() && Number.isFinite(v.used)) return v
  } catch { /* ignoré */ }
  return { week: weekStart(), used: 0 }
}

export function quotaStatus(limit = WEEKLY_LIMIT): { used: number; limit: number; left: number; resets: string } {
  const used = read().used
  const next = new Date(weekStart() + "T00:00:00")
  next.setDate(next.getDate() + 7)
  return { used, limit, left: Math.max(0, limit - used), resets: next.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) }
}

export function consumeQuota() {
  const r = read()
  try { localStorage.setItem(key(), JSON.stringify({ week: r.week, used: r.used + 1 })) } catch { /* stockage indisponible */ }
}
