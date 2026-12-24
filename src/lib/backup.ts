import { localdbGet, localdbSave } from "./localdb"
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

/** Restaure une sauvegarde : remplace toutes les données actuelles. */
export async function importBackup(file: File): Promise<void> {
  let json: { app?: string; data?: Record<string, unknown> }
  try { json = JSON.parse(await file.text()) } catch { throw new Error("Ce fichier n'est pas une sauvegarde valide.") }
  if (json.app !== "inventra" || !json.data || !Array.isArray(json.data.products)) {
    throw new Error("Ce fichier n'est pas une sauvegarde Inventra.")
  }
  await localdbSave(currentId(), json.data)
  localStorage.setItem(LAST_BACKUP_KEY, String(Date.now()))
}
