// Service de recherche externe : reconnaît un produit à partir de son code-barres.
// Séparé du scan (barcode.ts), de la base locale (store.ts) et de l'interface.
// Pour ajouter une source : écrire un objet LookupSource et l'ajouter à SOURCES (ou appeler registerSource).

import { normalizeBarcode, type NormalizedCode } from "./barcode"
import { consumeQuota, quotaStatus } from "./scan-quota"
import { classify, cleanCategory, cleanSpecs, parseGoogleBooks, parseOpenLibrary, parseUpcItemDb, type SmartInfoBase, type SourceHint } from "./smartsources"

export type SmartInfo = SmartInfoBase

export type LookupStatus = "found" | "notfound" | "timeout" | "ratelimited" | "error" | "skipped"
export type SourceReport = { id: string; name: string; status: LookupStatus; ms: number }

export type LookupResult = {
  /** found : produit reconnu · notfound : les bases répondent mais ne le connaissent pas · offline : pas d'Internet ·
   *  error : aucune base n'a pu répondre (réseau, délai, limite) · invalid : ce n'est pas un code-barres ·
   *  quota : limite hebdomadaire de recherches externes atteinte. */
  status: "found" | "notfound" | "offline" | "error" | "invalid" | "quota"
  barcode: NormalizedCode | null
  info?: SmartInfo
  reports: SourceReport[]
  fromCache?: boolean
  /** Au moins une source n'a pas répondu (le « non trouvé » peut être incomplet). */
  partial?: boolean
}

export type Http = (url: string) => Promise<unknown>

export type LookupSource = {
  id: string
  name: string
  /** Licence / conditions à respecter, affichées avec le résultat. */
  license: string
  hint: SourceHint
  /** Les sources du palier le plus bas sont interrogées d'abord, en parallèle ; le palier suivant seulement si rien n'est trouvé. */
  tier: (c: NormalizedCode) => number
  supports: (c: NormalizedCode) => boolean
  /** Renvoie la fiche, ou null si la source ne connaît pas ce code. Lance une erreur si elle ne répond pas. */
  fetch: (c: NormalizedCode, http: Http) => Promise<SmartInfo | null>
}

class HttpError extends Error {
  constructor(public kind: "timeout" | "ratelimited" | "error") { super(kind) }
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "")
const candidates = (c: NormalizedCode) => [c.code, ...c.variants].slice(0, 2)

/** Convertit la réponse Open Food Facts (et sœurs) en fiche produit. Rien n'est inventé : champ absent = vide. */
export function parseOff(barcode: string, p: Record<string, unknown>, source: string): SmartInfo | null {
  const name = str(p.product_name_fr) || str(p.product_name) || str(p.generic_name_fr) || str(p.generic_name)
  if (!name) return null
  const cats = str(p.categories).split(",").map((x) => x.trim()).filter(Boolean)
  const generic = str(p.generic_name_fr) || str(p.generic_name)
  return {
    barcode,
    name,
    brand: str(p.brands).split(",")[0]?.trim() ?? "",
    quantity: str(p.quantity),
    category: cats[0] ?? "",
    subcategory: cats[1] ?? "",
    image: str(p.image_front_small_url) || str(p.image_front_url) || str(p.image_url),
    source,
    description: generic && generic.toLowerCase() !== name.toLowerCase() ? generic : undefined,
    specs: cleanSpecs({ Conditionnement: str(p.packaging), Origine: str(p.origins), Fabricant: str(p.manufacturing_places), Labels: str(p.labels) }),
  }
}

const OFF_FIELDS = "product_name,product_name_fr,generic_name,generic_name_fr,brands,quantity,categories,packaging,origins,manufacturing_places,labels,image_front_small_url,image_front_url,image_url"

function finalize(info: SmartInfo, hint: SourceHint): SmartInfo {
  const auto = classify(`${info.name} ${info.category} ${info.brand}`, hint)
  return { ...info, category: auto || cleanCategory(info.category) }
}

function offSource(id: string, name: string, base: string, hint: SourceHint, license: string): LookupSource {
  return {
    id, name, license, hint,
    tier: (c) => (c.isbn ? 2 : 1),
    supports: () => true,
    fetch: async (c, http) => {
      for (const code of candidates(c)) {
        const json = (await http(`${base}/api/v2/product/${code}.json?fields=${OFF_FIELDS}`)) as { status?: number; product?: Record<string, unknown> } | null
        const info = json?.status === 1 && json.product ? parseOff(c.code, json.product, name) : null
        if (info) return finalize(info, hint)
      }
      return null
    },
  }
}

export const SOURCES: LookupSource[] = [
  {
    id: "openlibrary", name: "Open Library", license: "Données ouvertes Open Library (Internet Archive)", hint: "book",
    tier: () => 1, supports: (c) => c.isbn,
    fetch: async (c, http) => parseOpenLibrary(c.code, await http(`https://openlibrary.org/api/books?bibkeys=ISBN:${c.code}&format=json&jscmd=data`)),
  },
  {
    id: "googlebooks", name: "Google Books", license: "API Google Books (usage gratuit soumis aux conditions de Google)", hint: "book",
    tier: () => 1, supports: (c) => c.isbn,
    fetch: async (c, http) => parseGoogleBooks(c.code, await http(`https://www.googleapis.com/books/v1/volumes?q=isbn:${c.code}&maxResults=1`)),
  },
  offSource("off", "Open Food Facts", "https://world.openfoodfacts.org", "food", "Open Food Facts · licence ODbL, images CC-BY-SA"),
  offSource("obf", "Open Beauty Facts", "https://world.openbeautyfacts.org", "beauty", "Open Beauty Facts · licence ODbL, images CC-BY-SA"),
  offSource("opf", "Open Products Facts", "https://world.openproductsfacts.org", "general", "Open Products Facts · licence ODbL, images CC-BY-SA"),
  offSource("opff", "Open Pet Food Facts", "https://world.openpetfoodfacts.org", "pet", "Open Pet Food Facts · licence ODbL, images CC-BY-SA"),
  {
    // Complément commercial gratuit mais limité (≈100 requêtes/jour) : dernier recours, jamais obligatoire.
    id: "upcitemdb", name: "UPCitemdb", license: "UPCitemdb (offre d'essai gratuite, limitée)", hint: "general",
    tier: () => 3, supports: () => true,
    fetch: async (c, http) => {
      const info = parseUpcItemDb(c.code.length === 13 && c.code.startsWith("0") ? c.code.slice(1) : c.code, await http(`https://api.upcitemdb.com/prod/trial/lookup?upc=${c.code}`))
      return info ? finalize(info, "general") : null
    },
  },
]

export function registerSource(s: LookupSource) {
  const i = SOURCES.findIndex((x) => x.id === s.id)
  if (i >= 0) SOURCES[i] = s
  else SOURCES.push(s)
}

// ── Appels réseau ────────────────────────────────────────────────────────────

function makeHttp(timeoutMs: number, outer?: AbortSignal): Http {
  return async (url) => {
    const ctl = new AbortController()
    let timedOut = false
    const timer = setTimeout(() => { timedOut = true; ctl.abort() }, timeoutMs)
    const onAbort = () => ctl.abort()
    outer?.addEventListener("abort", onAbort)
    try {
      const res = await fetch(url, { signal: ctl.signal })
      if (res.status === 404) return null // OFF répond 404 quand le code est inconnu
      if (res.status === 429 || res.status === 403 || res.status === 503) throw new HttpError("ratelimited")
      if (!res.ok) throw new HttpError("error")
      return await res.json()
    } catch (e) {
      if (e instanceof HttpError) throw e
      throw new HttpError(timedOut ? "timeout" : "error")
    } finally {
      clearTimeout(timer)
      outer?.removeEventListener("abort", onAbort)
    }
  }
}

// ── Limites de requêtes : une source qui échoue est mise en pause un moment ───

const cooldown = new Map<string, number>()
const failures = new Map<string, number>()
const RATE_PAUSE_MS = 10 * 60_000
const FAIL_PAUSE_MS = 2 * 60_000
const nowMs = () => Date.now()

function noteResult(id: string, status: LookupStatus) {
  if (status === "found" || status === "notfound") { failures.delete(id); cooldown.delete(id); return }
  if (status === "ratelimited") { cooldown.set(id, nowMs() + RATE_PAUSE_MS); return }
  const n = (failures.get(id) ?? 0) + 1
  failures.set(id, n)
  if (n >= 3) { cooldown.set(id, nowMs() + FAIL_PAUSE_MS); failures.delete(id) }
}
export function resetSourceHealth() { cooldown.clear(); failures.clear() }

// ── Cache local (consultable hors ligne) ─────────────────────────────────────

const CACHE_KEY = "inventra_lookup_cache_v1"
const POS_TTL = 90 * 86_400_000
const NEG_TTL = 86_400_000
const CACHE_MAX = 300
type CacheEntry = { t: number; info: SmartInfo | null }

function readCache(): Record<string, CacheEntry> {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "{}") } catch { return {} }
}
function writeCache(c: Record<string, CacheEntry>) {
  try {
    const keys = Object.keys(c)
    if (keys.length > CACHE_MAX) for (const k of keys.sort((a, b) => c[a].t - c[b].t).slice(0, keys.length - CACHE_MAX)) delete c[k]
    localStorage.setItem(CACHE_KEY, JSON.stringify(c))
  } catch { /* stockage plein ou indisponible : on continue sans cache */ }
}
export function cacheGet(code: string): CacheEntry | null {
  const e = readCache()[code]
  if (!e) return null
  return nowMs() - e.t < (e.info ? POS_TTL : NEG_TTL) ? e : null
}
function cachePut(code: string, info: SmartInfo | null) {
  const c = readCache()
  c[code] = { t: nowMs(), info }
  writeCache(c)
}
export function clearLookupCache() { try { localStorage.removeItem(CACHE_KEY) } catch { /* ignoré */ } }

// ── Orchestrateur ────────────────────────────────────────────────────────────

export type LookupOptions = { /** Compte la recherche dans la limite hebdomadaire (scan intelligent). */ quota?: boolean; signal?: AbortSignal; perSourceMs?: number; totalMs?: number; sources?: LookupSource[]; useCache?: boolean }

/** Cherche un produit dans les bases externes. Ne lance jamais d'erreur : tout échec est décrit dans le résultat. */
export async function lookupProduct(input: string, opts: LookupOptions = {}): Promise<LookupResult> {
  const barcode = normalizeBarcode(input)
  if (!barcode) return { status: "invalid", barcode: null, reports: [] }
  const useCache = opts.useCache !== false
  const cached = useCache ? cacheGet(barcode.code) : null
  if (cached?.info) return { status: "found", barcode, info: cached.info, reports: [], fromCache: true }
  const online = typeof navigator === "undefined" || navigator.onLine !== false
  if (!online) return { status: "offline", barcode, reports: [] }
  if (cached && !cached.info) return { status: "notfound", barcode, reports: [], fromCache: true }
  if (opts.quota && quotaStatus().left <= 0) return { status: "quota", barcode, reports: [] }

  const all = (opts.sources ?? SOURCES).filter((s) => s.supports(barcode))
  const reports: SourceReport[] = []
  const http = makeHttp(opts.perSourceMs ?? 6000, opts.signal)
  const deadline = nowMs() + (opts.totalMs ?? 15_000)
  const tiers = [...new Set(all.map((s) => s.tier(barcode)))].sort((a, b) => a - b)

  for (const tier of tiers) {
    if (opts.signal?.aborted || nowMs() > deadline) break
    const group = all.filter((s) => s.tier(barcode) === tier)
    const outcomes = await Promise.all(group.map(async (s) => {
      const t0 = nowMs()
      if ((cooldown.get(s.id) ?? 0) > t0) { reports.push({ id: s.id, name: s.name, status: "skipped", ms: 0 }); return null }
      let status: LookupStatus = "notfound"
      let info: SmartInfo | null = null
      try {
        info = await s.fetch(barcode, http)
        status = info ? "found" : "notfound"
      } catch (e) {
        status = e instanceof HttpError ? e.kind : "error"
      }
      noteResult(s.id, status)
      reports.push({ id: s.id, name: s.name, status, ms: nowMs() - t0 })
      return info ? { s, info } : null
    }))
    const hit = outcomes.find((o) => o) // ordre d'enregistrement = ordre de priorité
    if (hit) {
      const info = { ...hit.info, barcode: barcode.code }
      if (useCache) cachePut(barcode.code, info)
      if (opts.quota) consumeQuota()
      return { status: "found", barcode, info, reports }
    }
  }

  const answeredAny = reports.some((r) => r.status === "found" || r.status === "notfound")
  if (opts.quota && answeredAny) consumeQuota()
  const answered = reports.filter((r) => r.status === "notfound").length
  const failed = reports.filter((r) => r.status !== "notfound" && r.status !== "skipped").length
  if (answered === 0) return { status: "error", barcode, reports, partial: true }
  if (failed === 0 && useCache && !opts.signal?.aborted) cachePut(barcode.code, null)
  return { status: "notfound", barcode, reports, partial: failed > 0 }
}

/** Licence de la source d'une fiche (pour l'afficher avec le résultat). */
export function sourceLicense(name: string): string {
  return SOURCES.find((s) => s.name === name)?.license ?? ""
}
