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

/**
 * Imprime la page affichée. Navigateur et PC : fenêtre d'impression.
 * Application téléphone (qui n'a pas d'impression intégrée) : la page est enregistrée en fichier HTML autonome,
 * à ouvrir dans Chrome (menu de partage) qui l'imprime ou l'enregistre en PDF.
 */
export async function printPage(filename = "impression.html"): Promise<void> {
  if (!isNativeApp()) { window.print(); return }
  const css = Array.from(document.styleSheets).map((sheet) => {
    try { return Array.from(sheet.cssRules).map((r) => r.cssText).join("\n") } catch { return "" }
  }).join("\n")
  const body = document.body.cloneNode(true) as HTMLElement
  body.querySelectorAll("script,iframe").forEach((n) => n.remove())
  const html = `<!DOCTYPE html><html lang="fr" class="${document.documentElement.className}"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width, initial-scale=1"><title>${document.title}</title><style>${css}</style></head>` +
    `<body class="${document.body.className}">${body.innerHTML}` +
    `<script>window.onload=function(){setTimeout(function(){window.print()},400)}</script></body></html>`
  await saveFile(new Blob([html], { type: "text/html" }), filename)
}
