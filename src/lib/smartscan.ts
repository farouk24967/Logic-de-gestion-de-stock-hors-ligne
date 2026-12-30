import { Html5Qrcode } from "html5-qrcode"

import { lookupProduct, parseOff, type SmartInfo } from "./lookup-service"

export type { SmartInfo }
export { parseOff }

/** Conservé pour compatibilité : pas de catalogue partagé en version hors ligne. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function contribuerCatalogue(_code: string, _name: string, _category: string): void {}

/** Version simple (caisse) : la fiche trouvée, ou null. Le détail des sources est dans lookupProduct (lookup-service.ts). */
export async function lookupBarcode(code: string): Promise<SmartInfo | null> {
  const r = await lookupProduct(code)
  return r.status === "found" ? r.info ?? null : null
}

/** Lit un code-barres / QR directement sur une photo. */
export async function decodeBarcodeFromPhoto(file: File): Promise<string | null> {
  const host = document.createElement("div")
  host.id = `smartscan-${Date.now()}`
  host.style.display = "none"
  document.body.appendChild(host)
  try {
    const scanner = new Html5Qrcode(host.id, false)
    const text = await scanner.scanFile(file, false)
    scanner.clear()
    return text?.trim() || null
  } catch {
    return null
  } finally {
    host.remove()
  }
}

/** Nom affiché : « Marque Produit Quantité » sans doublon. */
export function displayName(i: SmartInfo): string {
  const base = i.brand && !i.name.toLowerCase().includes(i.brand.toLowerCase()) ? `${i.brand} ${i.name}` : i.name
  return i.quantity && !base.toLowerCase().includes(i.quantity.toLowerCase()) ? `${base} ${i.quantity}` : base
}
