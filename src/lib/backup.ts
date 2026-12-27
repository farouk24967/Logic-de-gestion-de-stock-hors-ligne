import { localdbGet } from "./localdb"
import { saveFile } from "./files"
import { useAuth } from "./store"

function currentId(): string {
  const id = useAuth.getState().user?.id
  if (!id) throw new Error("Connectez-vous d'abord.")
  return id
}

export const LAST_BACKUP_KEY = "last_backup_at"
export const FIRST_USE_KEY = "first_use_at"

export function lastBackupAt(): number | null {
  try { const v = Number(localStorage.getItem(LAST_BACKUP_KEY)); return v > 0 ? v : null } catch { return null }
}

export function markFirstUse() {
  try { if (!localStorage.getItem(FIRST_USE_KEY)) localStorage.setItem(FIRST_USE_KEY, String(Date.now())) } catch {}
}

/** Crée un fichier de sauvegarde complet (.json) : à copier sur une clé USB, Drive, WhatsApp… */
export async function exportBackup(username: string): Promise<string> {
  const data = await localdbGet(currentId())
  if (!data) throw new Error("Aucune donnée à sauvegarder pour l'instant.")
  const payload = { app: "inventra", version: 1, exportedAt: new Date().toISOString(), username, data }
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
    return json.data as Record<string, unknown>
  }
  const own = json[`app_data_${currentId()}`]
  const first = Object.keys(json).find((k) => k.startsWith("app_data_"))
  const entry = own ?? (first ? json[first] : undefined)
  if (entry && typeof entry === "object" && Array.isArray((entry as Record<string, unknown>).products)) {
    return entry as Record<string, unknown>
  }
  throw new Error("Ce fichier n'est pas une sauvegarde Inventra.")
}
