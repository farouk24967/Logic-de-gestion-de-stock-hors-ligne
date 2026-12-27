import { Html5Qrcode } from "html5-qrcode"

import { classify, cleanCategory, isIsbn, parseGoogleBooks, parseOpenLibrary, parseUpcItemDb, type SmartInfoBase, type SourceHint } from "./smartsources"

export type SmartInfo = SmartInfoBase

// Bases ouvertes Open*Facts (alimentation, beauté, produits divers, animaux)
const OFF_SOURCES: [string, string, SourceHint][] = [
  ["Open Food Facts", "https://world.openfoodfacts.org", "food"],
  ["Open Beauty Facts", "https://world.openbeautyfacts.org", "beauty"],
  ["Open Products Facts", "https://world.openproductsfacts.org", "general"],
  ["Open Pet Food Facts", "https://world.openpetfoodfacts.org", "pet"],
]

type OffProduct = Record<string, unknown>
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "")

/** Convertit la réponse Open Food Facts en infos de fiche produit. */
export function parseOff(barcode: string, p: OffProduct, source: string): SmartInfo | null {
  const name = str(p.product_name_fr) || str(p.product_name) || str(p.generic_name_fr) || str(p.generic_name)
  if (!name) return null
  const cats = str(p.categories).split(",").map((c) => c.trim()).filter(Boolean)
  return {
    barcode,
    name,
    brand: str(p.brands).split(",")[0]?.trim() ?? "",
    quantity: str(p.quantity),
    category: cats[0] ?? "",
    image: str(p.image_front_small_url) || str(p.image_front_url) || str(p.image_url),
    source,
  }
}

/** Conservé pour compatibilité : pas de catalogue partagé en version hors ligne. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function contribuerCatalogue(_code: string, _name: string, _category: string): void {}

async function getJson(url: string, ms: number): Promise<unknown> {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), ms)
  try {
    const res = await fetch(url, { signal: ctl.signal })
    return res.ok ? await res.json() : null
  } finally {
    clearTimeout(timer)
  }
}

/** Catégorie finale : classement automatique (livre, vêtement, électroménager…), sinon catégorie brute nettoyée. */
function finalize(info: SmartInfo, hint: SourceHint): SmartInfo {
  const auto = classify(`${info.name} ${info.category} ${info.brand}`, hint)
  return { ...info, category: auto || cleanCategory(info.category) }
}

/**
 * Cherche le code-barres : livres (ISBN) puis bases ouvertes, puis catalogue général.
 * Nécessite Internet ; renvoie null si le produit est inconnu ou si on est hors ligne.
 */
export async function lookupBarcode(code: string, timeoutMs = 5000): Promise<SmartInfo | null> {
  const barcode = code.replace(/\D/g, "")
  if (barcode.length < 8 || barcode.length > 14) return null
  if (typeof navigator !== "undefined" && navigator.onLine === false) return null
  const deadline = Date.now() + 15000
  const ms = () => Math.max(1000, Math.min(timeoutMs, deadline - Date.now()))
  const tasks: (() => Promise<SmartInfo | null>)[] = []

  if (isIsbn(barcode)) {
    tasks.push(async () => parseOpenLibrary(barcode, await getJson(`https://openlibrary.org/api/books?bibkeys=ISBN:${barcode}&format=json&jscmd=data`, ms())))
    tasks.push(async () => parseGoogleBooks(barcode, await getJson(`https://www.googleapis.com/books/v1/volumes?q=isbn:${barcode}&maxResults=1`, ms())))
  }
  for (const [source, base, hint] of OFF_SOURCES) {
    tasks.push(async () => {
      const json = (await getJson(`${base}/api/v2/product/${barcode}.json?fields=product_name,product_name_fr,generic_name,generic_name_fr,brands,quantity,categories,image_front_small_url,image_front_url,image_url`, ms())) as { status?: number; product?: OffProduct } | null
      const info = json?.status === 1 && json.product ? parseOff(barcode, json.product, source) : null
      return info ? finalize(info, hint) : null
    })
  }
  tasks.push(async () => parseUpcItemDb(barcode, await getJson(`https://api.upcitemdb.com/prod/trial/lookup?upc=${barcode}`, ms())))

  for (const task of tasks) {
    if (Date.now() > deadline) break
    try {
      const info = await task()
      if (info) return info.source === "UPCitemdb" ? finalize(info, "general") : info
    } catch {
      // réseau indisponible, délai dépassé ou source bloquée : on essaie la suivante
    }
  }
  return null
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
