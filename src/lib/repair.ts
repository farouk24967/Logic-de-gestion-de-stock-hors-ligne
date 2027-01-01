"use client"

import { localdbGet, localdbSave } from "./localdb"

/**
 * Réparation des données : complète les champs manquants (anciennes sauvegardes, restaurations partielles)
 * pour éviter que les pages Produits, Clients ou Point de vente ne plantent.
 * Aucune donnée n'est supprimée : seuls les champs absents reçoivent une valeur par défaut.
 */
const str = (v: unknown, d = "") => (typeof v === "string" ? v : v == null ? d : String(v))
const num = (v: unknown, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : d)
const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : [])

export function normalizeProduct(p: Record<string, unknown>): Record<string, unknown> {
  return {
    ...p,
    name: str(p.name), sku: str(p.sku), barcode: str(p.barcode), category: str(p.category),
    notes: str(p.notes), image: str(p.image),
    tags: arr<string>(p.tags).map((t) => str(t)).filter(Boolean),
    images: arr<string>(p.images).map((t) => str(t)).filter(Boolean),
    cost_price: num(p.cost_price), selling_price: num(p.selling_price),
    stock: num(p.stock), min_stock: num(p.min_stock, 5),
    status: p.status === "draft" || p.status === "archived" ? p.status : "active",
  }
}

export function normalizeCustomer(c: Record<string, unknown>): Record<string, unknown> {
  return {
    ...c, name: str(c.name), phone: str(c.phone), email: str(c.email), address: str(c.address), notes: str(c.notes),
    points: num(c.points), orders: num(c.orders), spent: num(c.spent), lastPurchase: str(c.lastPurchase),
  }
}

export function normalizeSale(s: Record<string, unknown>): Record<string, unknown> {
  const items = arr<Record<string, unknown>>(s.items).filter((i) => i && typeof i === "object").map((i) => ({ ...i, name: str(i.name), price: num(i.price), quantity: num(i.quantity, 1) }))
  return { ...s, items, total: num(s.total), discount: num(s.discount), paymentMethod: str(s.paymentMethod, "cash") || "cash", date: str(s.date) }
}

/** Répare les données déjà enregistrées sur l'appareil. Retourne true si quelque chose a été complété. */
export async function repairStoredData(userId: string): Promise<boolean> {
  const d = (await localdbGet(userId)) as Record<string, unknown> | null
  if (!d) return false
  const before = JSON.stringify(d)
  const fixed: Record<string, unknown> = { ...d }
  if (Array.isArray(d.products)) fixed.products = d.products.filter((x) => x && typeof x === "object").map((x) => normalizeProduct(x as Record<string, unknown>))
  if (Array.isArray(d.customers)) fixed.customers = d.customers.filter((x) => x && typeof x === "object").map((x) => normalizeCustomer(x as Record<string, unknown>))
  if (Array.isArray(d.sales)) fixed.sales = d.sales.filter((x) => x && typeof x === "object").map((x) => normalizeSale(x as Record<string, unknown>))
  if (JSON.stringify(fixed) === before) return false
  await localdbSave(userId, fixed)
  return true
}
