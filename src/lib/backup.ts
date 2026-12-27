import { localdbGet, localdbSave, localdbDelete } from "./localdb"
import { saveFile } from "./files"
import { useAuth } from "./store"

function currentId(): string {
  const id = useAuth.getState().user?.id
  if (!id) throw new Error("Connectez-vous d'abord.")
  return id
}

export const LAST_BACKUP_KEY = "last_backup_at"
export const FIRST_USE_KEY = "first_use_at"

/** Données des modules (stockées à part des données de la boutique) incluses dans la sauvegarde. */
export const MODULE_KEYS = ["journal", "closings", "calendar", "prefs", "adhkar"] as const
export type ModuleKey = (typeof MODULE_KEYS)[number]
export const MODULE_LABELS: Record<ModuleKey, string> = {
  journal: "Journal du commerçant",
  closings: "Clôtures de journée",
  calendar: "Calendrier commercial",
  prefs: "Personnalisation et menus",
  adhkar: "Adhkar",
}

export function lastBackupAt(): number | null {
  try { const v = Number(localStorage.getItem(LAST_BACKUP_KEY)); return v > 0 ? v : null } catch { return null }
}

export function markFirstUse() {
  try { if (!localStorage.getItem(FIRST_USE_KEY)) localStorage.setItem(FIRST_USE_KEY, String(Date.now())) } catch {}
}

/** Crée un fichier de sauvegarde complet (.json) : à copier sur une clé USB, Drive, WhatsApp… */
export async function exportBackup(username: string): Promise<string> {
  const id = currentId()
  const data = await localdbGet(id)
  if (!data) throw new Error("Aucune donnée à sauvegarder pour l'instant.")
  const modules: Record<string, unknown> = {}
  for (const m of MODULE_KEYS) {
    const v = await localdbGet(`${id}::${m}`)
    if (v) modules[m] = v
  }
  const payload = { app: "inventra", version: 2, exportedAt: new Date().toISOString(), username, data, modules }
  const name = `inventra-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`
  await saveFile(new Blob([JSON.stringify(payload)], { type: "application/json" }), name)
  localStorage.setItem(LAST_BACKUP_KEY, String(Date.now()))
  return name
}

/** Lit un fichier de sauvegarde (format Inventra ou ancien format de la page Base de données) sans rien modifier. */
export async function parseBackupFile(file: File): Promise<Record<string, unknown>> {
  let json: Record<string, unknown>
  try { json = JSON.parse(await file.text()) } catch { throw new Error("Ce fichier n'est pas une sauvegarde valide.") }
  if (json.app === "inventra" && json.data && typeof json.data === "object") {
    const modules = (json.modules && typeof json.modules === "object") ? json.modules as Record<string, unknown> : {}
    return { ...(json.data as Record<string, unknown>), modules }
  }
  const own = json[`app_data_${currentId()}`]
  const first = Object.keys(json).find((k) => k.startsWith("app_data_"))
  const entry = own ?? (first ? json[first] : undefined)
  if (entry && typeof entry === "object" && Array.isArray((entry as Record<string, unknown>).products)) {
    return { ...(entry as Record<string, unknown>), modules: {} }
  }
  throw new Error("Ce fichier n'est pas une sauvegarde Inventra.")
}

/** Applique le choix de l'utilisateur pour chaque module : garder, remplacer par la sauvegarde, ou vider. */
export async function applyModuleChoices(
  userId: string,
  modules: Record<string, unknown>,
  choices: Partial<Record<ModuleKey, "keep" | "replace" | "clear">>,
): Promise<void> {
  for (const m of MODULE_KEYS) {
    const c = choices[m] ?? "keep"
    const key = `${userId}::${m}`
    if (c === "replace" && modules[m] !== undefined) await localdbSave(key, modules[m])
    else if (c === "clear") await localdbDelete(key)
  }
}
