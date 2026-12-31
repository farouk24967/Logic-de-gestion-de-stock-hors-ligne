/**
 * Server-Driven UI d'Inventra.
 * Le serveur ne fournit que des données JSON : aucun code, HTML ou script distant n'est exécuté.
 */
export type SeasonalEventId =
  | "ramadan" | "ramadan-last-ten" | "eid-fitr" | "dhul-hijjah"
  | "arafah" | "eid-adha" | "hijri-new-year" | "ashura"
  | "mawlid" | "isra-miraj" | "mid-shaban" | "new-year"
  | "yennayer" | "labour-day" | "victory-day" | "remembrance-day"
  | "independence-day" | "national-mujahid-day" | "revolution-day"

export type SeasonalTheme = "emerald" | "midnight" | "sand" | "blue" | "rose" | "teal" | "violet" | "gold" | "terracotta" | "sky" | "burgundy" | "neutral"
export type SeasonalSlot = "top" | "content"
export type SeasonalIcon = "moon" | "star" | "sparkles" | "sunrise" | "calendar" | "gift"

type ComponentBase = { id: string; slot: SeasonalSlot; theme: SeasonalTheme }
export type RemoteUiComponent =
  | (ComponentBase & { type: "banner"; title: string; subtitle: string; eyebrow?: string; icon?: SeasonalIcon; ctaLabel?: string; ctaHref?: string; imageUrl?: string; imageCredit?: string; imageSourceUrl?: string })
  | (ComponentBase & { type: "card"; title: string; body: string; icon?: SeasonalIcon })
  | (ComponentBase & { type: "carousel"; title?: string; items: { title: string; body: string }[] })
  | (ComponentBase & { type: "button"; label: string; href: string })

export type SeasonalCampaign = { enabled: boolean; components: RemoteUiComponent[] }
export type RemoteUiConfig = {
  schemaVersion: 1
  configVersion: string
  updatedAt: string
  enabled: boolean
  hijriDateOffsetDays: number
  campaigns: Partial<Record<SeasonalEventId, SeasonalCampaign>>
}

const banner = (
  id: SeasonalEventId, title: string, subtitle: string, theme: SeasonalTheme,
  eyebrow: string, icon: SeasonalIcon, imageUrl?: string, imageCredit?: string,
): RemoteUiComponent => ({
  id, type: "banner", slot: "top", title, subtitle, theme, eyebrow, icon,
  imageUrl: imageUrl ?? "https://upload.wikimedia.org/wikipedia/commons/thumb/7/79/Fanous_Ramadan.jpg/1280px-Fanous_Ramadan.jpg",
  imageCredit: imageCredit ?? "Ibrahim.ID / Wikimedia Commons — CC BY-SA 3.0",
  imageSourceUrl: imageUrl?.includes("Le_M%C3%A9morial")
    ? "https://commons.wikimedia.org/wiki/File:Le_M%C3%A9morial_du_Martyr_(16464932931).jpg"
    : imageUrl?.includes("Algerian_flag_wavy")
      ? "https://commons.wikimedia.org/wiki/File:Algerian_flag_wavy.jpg"
      : "https://commons.wikimedia.org/wiki/File:Fanous_Ramadan.jpg",
})

export const DEFAULT_REMOTE_UI_CONFIG: RemoteUiConfig = {
  schemaVersion: 1,
  configVersion: "1.0.0",
  updatedAt: "2026-12-31",
  enabled: true,
  hijriDateOffsetDays: 0,
  campaigns: {
    ramadan: { enabled: true, components: [banner("ramadan", "Ramadan Moubarak", "Inventra vous souhaite un mois de sérénité, de partage et de réussite.", "emerald", "RAMADAN", "moon")] },
    "ramadan-last-ten": { enabled: true, components: [banner("ramadan-last-ten", "Les dix dernières nuits du Ramadan", "Un temps de recueillement et de générosité. Bonne fin de Ramadan.", "midnight", "RAMADAN", "star")] },
    "eid-fitr": { enabled: true, components: [banner("eid-fitr", "Aïd el-Fitr Moubarak", "Que cette fête soit remplie de paix, de joie et de partage.", "gold", "AÏD EL-FITR", "sparkles")] },
    "dhul-hijjah": { enabled: true, components: [banner("dhul-hijjah", "Les dix premiers jours de Dhul Hijjah", "Une période importante de spiritualité, de bonnes actions et de solidarité.", "teal", "DHUL HIJJAH", "star")] },
    arafah: { enabled: true, components: [banner("arafah", "Jour de Arafat", "Une journée de prière, de pardon et de solidarité.", "sky", "9 DHUL HIJJAH", "moon")] },
    "eid-adha": { enabled: true, components: [banner("eid-adha", "Aïd el-Adha Moubarak", "Que cette fête soit placée sous le signe du partage et de la générosité.", "terracotta", "AÏD EL-ADHA", "sparkles")] },
    "hijri-new-year": { enabled: true, components: [banner("hijri-new-year", "Bonne année hégirienne", "Que cette nouvelle année apporte paix, sagesse et réussite.", "rose", "NOUVEL AN HÉGIRIEN", "moon")] },
    ashura: { enabled: true, components: [banner("ashura", "Achoura", "Une journée de spiritualité et de réflexion.", "burgundy", "10 MOHARRAM", "star")] },
    mawlid: { enabled: true, components: [banner("mawlid", "Mawlid Nabawi", "À l'occasion de cette journée, place à la paix, au respect et à la bienveillance.", "violet", "MAWLID", "sparkles")] },
    "isra-miraj": { enabled: true, components: [banner("isra-miraj", "Isra et Mi'raj", "Une occasion de recueillement et de spiritualité.", "midnight", "27 RAJAB", "moon")] },
    "mid-shaban": { enabled: true, components: [banner("mid-shaban", "Nuit du milieu de Chaabane", "Un moment de recueillement et de préparation spirituelle.", "teal", "15 CHAABANE", "star")] },
    "new-year": { enabled: true, components: [banner("new-year", "Bonne année !", "Toute l'équipe Inventra vous souhaite une année pleine de réussite.", "blue", "1er JANVIER", "sparkles", "https://upload.wikimedia.org/wikipedia/commons/7/7d/Algerian_flag_wavy.jpg", "Robo / Wikimedia Commons — domaine public")] },
    yennayer: { enabled: true, components: [banner("yennayer", "Assegas Ameggaz !", "Inventra célèbre Yennayer et la richesse du patrimoine algérien.", "teal", "12 JANVIER · YENNAYER", "sparkles", "https://upload.wikimedia.org/wikipedia/commons/7/7d/Algerian_flag_wavy.jpg", "Robo / Wikimedia Commons — domaine public")] },
    "labour-day": { enabled: true, components: [banner("labour-day", "Bonne fête du Travail", "Hommage à celles et ceux qui font avancer les entreprises et les commerces.", "blue", "1er MAI", "star", "https://upload.wikimedia.org/wikipedia/commons/7/7d/Algerian_flag_wavy.jpg", "Robo / Wikimedia Commons — domaine public")] },
    "victory-day": { enabled: true, components: [banner("victory-day", "Journée de la Victoire", "19 mars 1962 — mémoire et hommage à l'histoire de l'Algérie.", "gold", "19 MARS", "star", "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/Le_M%C3%A9morial_du_Martyr_%2816464932931%29.jpg/960px-Le_M%C3%A9morial_du_Martyr_%2816464932931%29.jpg", "Henry_Marion / Wikimedia Commons — CC BY-SA 2.0")] },
    "remembrance-day": { enabled: true, components: [banner("remembrance-day", "Journée nationale de la Mémoire", "8 mai — se souvenir de l'histoire et transmettre la mémoire.", "burgundy", "8 MAI", "calendar", "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/Le_M%C3%A9morial_du_Martyr_%2816464932931%29.jpg/960px-Le_M%C3%A9morial_du_Martyr_%2816464932931%29.jpg", "Henry_Marion / Wikimedia Commons — CC BY-SA 2.0")] },
    "independence-day": { enabled: true, components: [banner("independence-day", "Bonne fête de l'Indépendance", "5 juillet 1962 — célébrons l'Algérie, son histoire et son avenir.", "emerald", "5 JUILLET", "sparkles", "https://upload.wikimedia.org/wikipedia/commons/7/7d/Algerian_flag_wavy.jpg", "Robo / Wikimedia Commons — domaine public")] },
    "national-mujahid-day": { enabled: true, components: [banner("national-mujahid-day", "Journée nationale du Moudjahid", "20 août — une journée de mémoire et de reconnaissance.", "terracotta", "20 AOÛT", "calendar", "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/Le_M%C3%A9morial_du_Martyr_%2816464932931%29.jpg/960px-Le_M%C3%A9morial_du_Martyr_%2816464932931%29.jpg", "Henry_Marion / Wikimedia Commons — CC BY-SA 2.0")] },
    "revolution-day": { enabled: true, components: [banner("revolution-day", "Anniversaire de la Révolution", "1er novembre 1954 — mémoire et hommage à celles et ceux qui ont marqué l'histoire.", "burgundy", "1er NOVEMBRE", "star", "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/Le_M%C3%A9morial_du_Martyr_%2816464932931%29.jpg/960px-Le_M%C3%A9morial_du_Martyr_%2816464932931%29.jpg", "Henry_Marion / Wikimedia Commons — CC BY-SA 2.0")] },
  },
}

const THEMES: SeasonalTheme[] = ["emerald", "midnight", "sand", "blue", "rose", "teal", "violet", "gold", "terracotta", "sky", "burgundy", "neutral"]
const ICONS: SeasonalIcon[] = ["moon", "star", "sparkles", "sunrise", "calendar", "gift"]
const SLOTS: SeasonalSlot[] = ["top", "content"]
const SAFE_HREFS = new Set(["/", "/pos/", "/products/", "/customers/", "/analytics/", "/calendrier/", "/sauvegarde/"])
const EVENT_IDS: SeasonalEventId[] = [
  "ramadan", "ramadan-last-ten", "eid-fitr", "dhul-hijjah", "arafah", "eid-adha",
  "hijri-new-year", "ashura", "mawlid", "isra-miraj", "mid-shaban", "new-year",
  "yennayer", "labour-day", "victory-day", "remembrance-day", "independence-day",
  "national-mujahid-day", "revolution-day",
]

function shortText(value: unknown, max = 180): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim().slice(0, max) : null
}

function parseComponent(value: unknown): RemoteUiComponent | null {
  if (!value || typeof value !== "object") return null
  const v = value as Record<string, unknown>
  const id = shortText(v.id, 48)
  const slot = SLOTS.includes(v.slot as SeasonalSlot) ? v.slot as SeasonalSlot : null
  const theme = THEMES.includes(v.theme as SeasonalTheme) ? v.theme as SeasonalTheme : null
  if (!id || !slot || !theme) return null
  const icon = ICONS.includes(v.icon as SeasonalIcon) ? v.icon as SeasonalIcon : undefined
  if (v.type === "banner") {
    const title = shortText(v.title, 100), subtitle = shortText(v.subtitle, 220)
    if (!title || !subtitle) return null
    const href = typeof v.ctaHref === "string" && SAFE_HREFS.has(v.ctaHref) ? v.ctaHref : undefined
    const rawImageUrl = typeof v.imageUrl === "string" ? v.imageUrl : ""
    let imageUrl: string | undefined
    try {
      const parsedImageUrl = new URL(rawImageUrl)
      if (parsedImageUrl.protocol === "https:" && ["upload.wikimedia.org", "thumb.wikimedia.org"].includes(parsedImageUrl.hostname)) imageUrl = parsedImageUrl.toString()
    } catch {}
    const rawSourceUrl = typeof v.imageSourceUrl === "string" ? v.imageSourceUrl : ""
    let imageSourceUrl: string | undefined
    try {
      const parsedSourceUrl = new URL(rawSourceUrl)
      if (parsedSourceUrl.protocol === "https:" && parsedSourceUrl.hostname === "commons.wikimedia.org") imageSourceUrl = parsedSourceUrl.toString()
    } catch {}
    return { id, type: "banner", slot, theme, title, subtitle, eyebrow: shortText(v.eyebrow, 40) ?? undefined, icon, ctaLabel: shortText(v.ctaLabel, 40) ?? undefined, ctaHref: href, imageUrl, imageCredit: shortText(v.imageCredit, 100) ?? undefined, imageSourceUrl }
  }
  if (v.type === "card") {
    const title = shortText(v.title, 100), body = shortText(v.body, 220)
    return title && body ? { id, type: "card", slot, theme, title, body, icon } : null
  }
  if (v.type === "carousel" && Array.isArray(v.items)) {
    const items = v.items.slice(0, 5).map((item) => {
      if (!item || typeof item !== "object") return null
      const entry = item as Record<string, unknown>
      const title = shortText(entry.title, 80), body = shortText(entry.body, 180)
      return title && body ? { title, body } : null
    }).filter((item): item is { title: string; body: string } => item !== null)
    return items.length ? { id, type: "carousel", slot, theme, title: shortText(v.title, 80) ?? undefined, items } : null
  }
  if (v.type === "button") {
    const label = shortText(v.label, 40)
    const href = typeof v.href === "string" && SAFE_HREFS.has(v.href) ? v.href : null
    return label && href ? { id, type: "button", slot, theme, label, href } : null
  }
  return null
}

/** Valide strictement le JSON distant et ne conserve que les composants connus. */
export function validateRemoteUiConfig(value: unknown): RemoteUiConfig | null {
  if (!value || typeof value !== "object") return null
  const v = value as Record<string, unknown>
  if (v.schemaVersion !== 1 || typeof v.campaigns !== "object" || !v.campaigns || Array.isArray(v.campaigns)) return null
  const configVersion = shortText(v.configVersion, 32)
  if (!configVersion) return null
  const campaigns: RemoteUiConfig["campaigns"] = { ...DEFAULT_REMOTE_UI_CONFIG.campaigns }
  const rawCampaigns = v.campaigns as Record<string, unknown>
  for (const eventId of EVENT_IDS) {
    const raw = rawCampaigns[eventId]
    if (!raw || typeof raw !== "object") continue
    const campaign = raw as Record<string, unknown>
    const components = Array.isArray(campaign.components)
      ? campaign.components.slice(0, 8).map(parseComponent).filter((c): c is RemoteUiComponent => c !== null)
      : []
    campaigns[eventId] = { enabled: campaign.enabled !== false, components }
  }
  const offset = typeof v.hijriDateOffsetDays === "number" && Number.isFinite(v.hijriDateOffsetDays)
    ? Math.max(-2, Math.min(2, Math.trunc(v.hijriDateOffsetDays))) : 0
  return {
    schemaVersion: 1,
    configVersion,
    updatedAt: shortText(v.updatedAt, 40) ?? new Date(0).toISOString(),
    enabled: v.enabled !== false,
    hijriDateOffsetDays: offset,
    campaigns,
  }
}

const CACHE_KEY = "inventra:remote-ui:cache:v1"

/** Cache local d'abord, puis mise à jour distante facultative (JSON uniquement). */
export async function loadRemoteUiConfig(): Promise<RemoteUiConfig> {
  if (typeof window === "undefined") return DEFAULT_REMOTE_UI_CONFIG
  let best = DEFAULT_REMOTE_UI_CONFIG
  try {
    const cached = localStorage.getItem(CACHE_KEY)
    if (cached) {
      const parsed = JSON.parse(cached) as { savedAt?: number; config?: unknown }
      const config = validateRemoteUiConfig(parsed.config)
      if (config) best = config
    }
  } catch {}

  const endpoint = process.env.NEXT_PUBLIC_INVENTRA_REMOTE_CONFIG_URL
  if (!endpoint || !navigator.onLine) return best
  try {
    const url = new URL(endpoint)
    if (url.protocol !== "https:") return best
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 4000)
    try {
      const response = await fetch(url.toString(), {
        method: "GET", headers: { Accept: "application/json" }, credentials: "omit",
        cache: "no-store", redirect: "error", signal: controller.signal,
      })
      if (!response.ok) return best
      const contentType = response.headers.get("content-type") ?? ""
      if (!contentType.toLowerCase().includes("application/json")) return best
      const text = await response.text()
      if (text.length > 128_000) return best
      const remote = validateRemoteUiConfig(JSON.parse(text))
      if (!remote) return best
      localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), config: remote }))
      return remote
    } finally {
      window.clearTimeout(timeout)
    }
  } catch {
    return best
  }
}

function getHijriParts(date: Date, offsetDays: number): { month: number; day: number } | null {
  try {
    const adjusted = new Date(date.getTime() + offsetDays * 86_400_000)
    const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
      timeZone: "Africa/Algiers", month: "numeric", day: "numeric",
    }).formatToParts(adjusted)
    const month = Number(parts.find((part) => part.type === "month")?.value)
    const day = Number(parts.find((part) => part.type === "day")?.value)
    return month >= 1 && month <= 12 && day >= 1 && day <= 30 ? { month, day } : null
  } catch {
    return null
  }
}

/** Événement courant. Le calendrier Umm al-Qura est indicatif : l'administrateur peut décaler de -2 à +2 jours via le JSON. */
export function getActiveSeasonalEvent(date: Date, offsetDays = 0): SeasonalEventId | null {
  const month = date.getMonth(), day = date.getDate()
  if (month === 0 && day === 12) return "yennayer"
  if (month === 4 && day === 1) return "labour-day"
  if (month === 2 && day === 19) return "victory-day"
  if (month === 4 && day === 8) return "remembrance-day"
  if (month === 6 && day === 5) return "independence-day"
  if (month === 7 && day === 20) return "national-mujahid-day"
  if (month === 10 && day === 1) return "revolution-day"
  const hijri = getHijriParts(date, offsetDays)
  if (hijri) {
    const { month, day } = hijri
    if (month === 10 && day <= 3) return "eid-fitr"
    if (month === 12 && day === 9) return "arafah"
    if (month === 12 && day >= 10 && day <= 13) return "eid-adha"
    if (month === 12 && day <= 8) return "dhul-hijjah"
    if (month === 9 && day >= 21) return "ramadan-last-ten"
    if (month === 9) return "ramadan"
    if (month === 1 && day <= 3) return "hijri-new-year"
    if (month === 1 && day === 10) return "ashura"
    if (month === 3 && day === 12) return "mawlid"
    if (month === 7 && day === 27) return "isra-miraj"
    if (month === 8 && day === 15) return "mid-shaban"
  }
  if (month === 0 && day <= 3) return "new-year"
  return null
}
