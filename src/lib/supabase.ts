// Version hors ligne : aucune base distante. Ce module garde les mêmes exports pour le reste du code,
// mais ne fait rien (toutes les données restent sur l'appareil).
export const isSupabaseConfigured = false
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const supabase: any = null
// eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
export async function fetchUserData(_userId: string): Promise<any | null> { return null }
// eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
export async function saveUserDataToSupabase(_userId: string, _data: any): Promise<boolean> { return false }
export function startTokenRefresh() {}
