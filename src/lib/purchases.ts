// Journal des achats d'un produit (entrées de stock et leur coût). Sans effet sur les statistiques de stock.
import type { Product, PurchaseEntry } from "./store"

let seq = 0
export function withPurchase(p: Product, qty: number, note: string, date = new Date().toISOString()): Product {
  if (qty <= 0) return p
  const e: PurchaseEntry = { id: Date.now() * 100 + (seq++ % 100), date, qty, unitCost: p.cost_price, supplierId: p.supplierId, note }
  return { ...p, purchases: [...(p.purchases ?? []), e] }
}
