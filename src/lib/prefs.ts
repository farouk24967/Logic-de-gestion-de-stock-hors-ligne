import type { UserPrefs } from "./store"

const PALETTE: Record<string, Record<string, string>> = {
  clair: {},
  sombre: {},
  vert: { "--primary": "#15803d" },
  bleu: { "--primary": "#1d4ed8" },
  beige: { "--background": "#f5efe3", "--card": "#fbf8f1" },
}
const ALL_VARS = ["--primary", "--background", "--card"]

/** Applique la personnalisation à la page (thème, couleur, densité, animations). */
export function applyPrefs(p: UserPrefs, setTheme: (t: string) => void) {
  if (typeof document === "undefined") return
  const root = document.documentElement
  setTheme(p.theme === "sombre" ? "dark" : "light")
  for (const v of ALL_VARS) root.style.removeProperty(v)
  for (const [k, v] of Object.entries(PALETTE[p.theme] || {})) root.style.setProperty(k, v)
  if (p.primaryColor) root.style.setProperty("--primary", p.primaryColor)
  root.dataset.density = p.density
  root.dataset.anim = p.animations ? "on" : "off"
}

export const WIDGETS: { id: string; label: string; desc: string }[] = [
  { id: "shortcuts", label: "Raccourcis rapides", desc: "Clôture, journal, calendrier, personnalisation" },
  { id: "metrics", label: "Indicateurs du jour", desc: "Revenus, bénéfice, stock" },
  { id: "chart", label: "Graphique de la semaine", desc: "Ventes des 7 derniers jours" },
  { id: "bestsellers", label: "Produits les plus vendus et alertes", desc: "Classement et stock faible" },
  { id: "recent", label: "Dernières ventes", desc: "Liste des ventes récentes" },
]

export const DEFAULT_PREFS: UserPrefs = { theme: "clair", primaryColor: "", density: "normal", animations: true, hiddenWidgets: [] }
