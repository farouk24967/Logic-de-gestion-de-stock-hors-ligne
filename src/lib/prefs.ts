export type Theme = "clair" | "sombre" | "vert" | "bleu" | "beige"
export type UserPrefs = {
  theme: Theme
  primaryColor: string
  density: "normal" | "compact"
  animations: boolean
  neon: boolean
  hiddenWidgets: string[]
  hiddenMenus: string[]
}

export const DEFAULT_PREFS: UserPrefs = {
  theme: "clair", primaryColor: "", density: "normal", animations: true, neon: true, hiddenWidgets: [], hiddenMenus: [],
}

export const WIDGETS: { id: string; label: string; desc: string }[] = [
  { id: "shortcuts", label: "Raccourcis rapides", desc: "Clôture, journal, calendrier, personnalisation" },
  { id: "metrics", label: "Indicateurs du jour", desc: "Revenus, bénéfice, stock" },
  { id: "chart", label: "Graphique de la semaine", desc: "Ventes des 7 derniers jours" },
  { id: "bestsellers", label: "Produits les plus vendus et alertes", desc: "Classement et stock faible" },
  { id: "recent", label: "Dernières ventes", desc: "Liste des ventes récentes" },
]

/** Menus qui peuvent être masqués. Le tableau de bord et les paramètres restent toujours visibles. */
export const MENU_ITEMS: { href: string; label: string }[] = [
  { href: "/ai", label: "Assistant IA" },
  { href: "/scan", label: "Scan" },
  { href: "/analytics", label: "Analyses" },
  { href: "/journal", label: "Journal" },
  { href: "/cloture", label: "Clôture de journée" },
  { href: "/calendrier", label: "Calendrier commercial" },
  { href: "/personnalisation", label: "Personnalisation" },
  { href: "/adhkar", label: "Adhkar" },
  { href: "/database", label: "Base de données" },
  { href: "/products", label: "Produits" },
  { href: "/categories", label: "Catégories" },
  { href: "/inventory", label: "Stock" },
  { href: "/pos", label: "Point de Vente" },
  { href: "/coupons", label: "Coupons" },
  { href: "/expenses", label: "Dépenses" },
  { href: "/customers", label: "Clients" },
  { href: "/suppliers", label: "Fournisseurs" },
  { href: "/employees", label: "Employés" },
  { href: "/sauvegarde", label: "Sauvegarde" },
]

const PALETTE: Record<Theme, Record<string, string>> = {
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
  root.dataset.neon = p.neon === false ? "off" : "on"
}
