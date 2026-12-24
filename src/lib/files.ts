// Enregistrer / partager un fichier : téléchargement navigateur, ou partage natif sur Android/iOS (Capacitor).
type CapWindow = { Capacitor?: { isNativePlatform?: () => boolean } }

export function isNativeApp(): boolean {
  return typeof window !== "undefined" && !!(window as unknown as CapWindow).Capacitor?.isNativePlatform?.()
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buf = new Uint8Array(await blob.arrayBuffer())
  let bin = ""
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000))
  return btoa(bin)
}

export async function saveFile(blob: Blob, filename: string): Promise<void> {
  if (isNativeApp()) {
    // Android WebView ne gère pas les téléchargements : on écrit le fichier puis on ouvre le menu de partage
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([import("@capacitor/filesystem"), import("@capacitor/share")])
    const res = await Filesystem.writeFile({ path: filename, data: await blobToBase64(blob), directory: Directory.Cache })
    await Share.share({ title: filename, url: res.uri, dialogTitle: "Enregistrer ou partager" })
    return
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
