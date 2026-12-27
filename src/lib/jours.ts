import type { ShopSnapshot } from "./modules-data"

/** Date locale au format AAAA-MM-JJ. */
export function dayKey(d: Date | string | number): string {
  const x = new Date(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split("-").map(Number)
  return dayKey(new Date(y, m - 1, d + n))
}

export type DaySummary = {
  day: string
  salesCount: number
  revenue: number
  itemsSold: number
  cost: number
  purchases: number
  estimatedProfit: number
  deletedSales: number
  lowStock: ShopSnapshot["products"]
  outOfStock: ShopSnapshot["products"]
  warnings: string[]
}

/**
 * Récapitulatif d'une journée, à partir des données réelles.
 * Bénéfice estimé = chiffre d'affaires − coût d'achat des articles vendus.
 * Limite : le coût utilisé est le prix d'achat actuel du produit (l'historique des prix n'est pas conservé).
 */
export function summarizeDay(day: string, data: ShopSnapshot): DaySummary {
  const sales = data.sales.filter((s) => dayKey(s.date) === day)
  const products = new Map(data.products.map((p) => [p.id, p]))
  const warnings: string[] = []
  const missing = new Set<string>()

  let revenue = 0, itemsSold = 0, cost = 0
  for (const sale of sales) {
    revenue += sale.total
    const subtotal = sale.items.reduce((a, it) => a + it.price * it.quantity, 0)
    if (Math.abs(subtotal - sale.discount - sale.total) > 0.01) {
      warnings.push(`Vente n°${sale.id} : total incohérent avec les articles (à vérifier)`)
    }
    for (const it of sale.items) {
      itemsSold += it.quantity
      const p = products.get(it.productId)
      if (!p) { warnings.push(`Article « ${it.name} » introuvable dans les produits`); continue }
      if (!p.cost_price) missing.add(p.name)
      cost += it.quantity * (p.cost_price || 0)
    }
  }

  const purchases = data.inventory
    .filter((m) => m.type === "in" && dayKey(m.date) === day)
    .reduce((a, m) => a + m.quantity * (products.get(m.productId)?.cost_price || 0), 0)

  const deletedSales = data.deletedItems.filter((t) => t.type === "sales" && dayKey(t.deletedAt) === day).length
  if (deletedSales > 0) warnings.push(`${deletedSales} vente(s) supprimée(s) ce jour-là`)

  const active = [...products.values()].filter((p) => p.status === "active")
  const negative = active.filter((p) => p.stock < 0)
  if (negative.length) warnings.push(`${negative.length} produit(s) avec un stock négatif : incohérence de stock`)
  if (missing.size) warnings.push(`Coût d'achat non renseigné pour : ${[...missing].slice(0, 5).join(", ")}${missing.size > 5 ? "…" : ""}`)

  return {
    day,
    salesCount: sales.length,
    revenue,
    itemsSold,
    cost,
    purchases,
    estimatedProfit: revenue - cost,
    deletedSales,
    lowStock: active.filter((p) => p.stock > 0 && p.stock <= p.min_stock),
    outOfStock: active.filter((p) => p.stock <= 0),
    warnings,
  }
}

/** Récapitulatif écrit automatiquement à partir des données de la journée (sans IA, hors ligne). */
export function resumeAutomatique(s: DaySummary, tasks: string[]): string {
  const money = (n: number) => `${Math.round(n).toLocaleString("fr-DZ")} DA`
  const lignes = [
    `Récapitulatif du ${new Date(s.day + "T12:00:00").toLocaleDateString("fr-FR")}.`,
    `Ventes : ${s.salesCount} vente(s), ${s.itemsSold} article(s) vendu(s).`,
    `Chiffre d'affaires : ${money(s.revenue)}.`,
    `Bénéfice estimé : ${money(s.estimatedProfit)} (chiffre d'affaires moins le coût d'achat actuel des articles vendus ; les charges ne sont pas déduites).`,
    s.outOfStock.length ? `Ruptures : ${s.outOfStock.length} produit(s).` : "Aucune rupture.",
    s.lowStock.length ? `Stock faible : ${s.lowStock.length} produit(s).` : "",
    s.warnings.length ? `À vérifier : ${s.warnings.join(" ; ")}.` : "Aucune anomalie détectée.",
    tasks.length ? `Reste à faire : ${tasks.join(" ; ")}.` : "Rien en attente.",
  ]
  return lignes.filter(Boolean).join("\n")
}
