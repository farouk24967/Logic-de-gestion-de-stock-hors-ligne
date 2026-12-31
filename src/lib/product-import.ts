// Import d'une fiche reconnue dans la base locale d'Inventra (même chemin que le formulaire produit).
import { normalizeBarcode, type NormalizedCode } from "./barcode"
import { allowedKinds } from "./kind-access"
import { kindDef } from "./product-kinds"
import { compressImage } from "./image"
import { PRESET_CATEGORIES, normCat } from "./smartsources"
import type { SmartInfo } from "./lookup-service"
import { withPurchase } from "./purchases"
import { useData, type Product } from "./store"

const norm = (s: string) => s.trim().toLowerCase()

/** Cherche d'abord dans la base locale (par code-barres sous toutes ses écritures, puis par SKU). */
export function findLocalProduct(products: Product[], code: NormalizedCode): Product | undefined {
  const set = new Set([code.raw, code.code, ...code.variants].map(norm))
  return products.find((p) => p.barcode && set.has(norm(p.barcode))) ?? products.find((p) => set.has(norm(p.sku)))
}

/** Catégorie à utiliser : celle choisie par le commerçant si elle existe, sinon (mode libre) elle est créée. */
export function resolveCategory(raw: string): string {
  const st = useData.getState()
  if (!raw) return ""
  if (st.settings.categoriesChosen) return st.categories.find((c) => normCat(c.name) === normCat(raw))?.name ?? ""
  if (!st.categories.some((c) => normCat(c.name) === normCat(raw))) {
    const preset = PRESET_CATEGORIES.find((c) => normCat(c.name) === normCat(raw))
    st.addCategory({ id: Date.now(), name: raw, description: "", color: preset?.color ?? "#6366f1" })
  }
  return raw
}

export type ImportValues = { name: string; cost: number; price: number; stock: number; supplierId?: number; image?: string }

export function productFromInfo(info: SmartInfo, v: ImportValues): Product {
  const st = useData.getState()
  const category = resolveCategory(info.category)
  const first = allowedKinds(st.settings)[0]?.kind
  const book = info.category === "Livres" && allowedKinds(st.settings).some((k) => k.kind === "livre")
  const kind = book ? "livre" : first && first !== "general" ? first : undefined
  const attrs: Record<string, string> = {}
  const keys = new Set(kind ? kindDef(kind)?.fields.map((f) => f.key) : [])
  const put = (k: string, val?: string) => { if (val && keys.has(k)) attrs[k] = val }
  put("marque", info.brand); put("poids", info.quantity); put("reference", info.reference); put("modele", info.reference)
  put("auteur", info.specs?.Auteur); put("editeur", info.specs?.["Éditeur"]); put("isbn", info.specs?.ISBN)
  put("langue", info.specs?.Langue)
  const specs = info.specs ? Object.entries(info.specs).map(([k, x]) => `${k} : ${x}`).join(" · ") : ""
  const notes = [info.brand && `Marque : ${info.brand}`, info.reference && `Référence : ${info.reference}`, info.subcategory && `Sous-catégorie : ${info.subcategory}`, info.description, specs, `Source : ${info.source}`]
    .filter(Boolean).join("\n")
  return withPurchase({
    id: st.getNextProductId(), name: v.name.trim(), sku: st.generateSku(category), barcode: info.barcode, category,
    cost_price: v.cost, selling_price: v.price, stock: v.stock, min_stock: 5,
    image: v.image ?? info.image, images: (v.image ?? info.image) ? [v.image ?? info.image] : [], notes, tags: [], status: "active",
    kind, attrs: Object.keys(attrs).length ? attrs : undefined, supplierId: v.supplierId, reference: info.reference,
  }, v.stock, `Stock initial (import code-barres, ${info.source})`)
}

/** Copie l'image en local (pour l'avoir hors ligne). Si le site l'interdit ou répond trop lentement, on garde le lien. */
export async function localizeImage(url: string): Promise<string> {
  if (!url || url.startsWith("data:")) return url
  try {
    const ctl = new AbortController()
    const t = setTimeout(() => ctl.abort(), 5000)
    const res = await fetch(url, { signal: ctl.signal })
    clearTimeout(t)
    if (!res.ok) return url
    const blob = await res.blob()
    return await compressImage(new File([blob], "produit.jpg", { type: blob.type || "image/jpeg" }))
  } catch {
    return url
  }
}

export const looksLikeBarcode = (s: string) => !!normalizeBarcode(s)
