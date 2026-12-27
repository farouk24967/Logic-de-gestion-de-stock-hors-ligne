"use client"

import { localdbGet, localdbSave } from "./localdb"

export type ModuleName = "closings" | "calendar" | "prefs" | "adhkar"

/** Données propres à un module (clôtures, calendrier, préférences), stockées à part pour chaque compte. */
export async function loadModule<T>(userId: string, name: ModuleName, fallback: T): Promise<T> {
  const d = await localdbGet(`${userId}::${name}`)
  return d && d.value !== undefined ? (d.value as T) : fallback
}

export async function saveModule<T>(userId: string, name: ModuleName, value: T): Promise<void> {
  await localdbSave(`${userId}::${name}`, { value })
}

/** Données de la boutique (ventes, produits, stock) telles qu'enregistrées sur l'appareil. */
export type ShopSnapshot = {
  sales: import("./store").Sale[]
  products: import("./store").Product[]
  inventory: import("./store").InventoryMovement[]
  deletedItems: { type: string; id: number; deletedAt: number }[]
}

export async function loadShop(userId: string): Promise<ShopSnapshot> {
  const d = (await localdbGet(userId)) || {}
  return {
    sales: d.sales ?? [],
    products: d.products ?? [],
    inventory: d.inventory ?? [],
    deletedItems: d.deletedItems ?? [],
  }
}

/** Montant formaté (dinar algérien par défaut), sans dépendre d'autres fichiers. */
export function formatMoney(n: number): string {
  return n.toLocaleString("fr-DZ", { style: "currency", currency: "DZD", minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
