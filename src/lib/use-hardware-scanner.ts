import { useEffect, useRef } from "react"

/**
 * Scanner USB / Bluetooth (mode clavier) : il « tape » le code très vite puis Entrée.
 * On n'écoute que hors des champs de saisie ; les touches lentes (frappe humaine) sont ignorées.
 */
export function useHardwareScanner(onCode: (code: string) => void, enabled = true) {
  const cb = useRef(onCode)
  useEffect(() => { cb.current = onCode })
  useEffect(() => {
    if (!enabled) return
    let buf = ""
    let last = 0
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const now = performance.now()
      if (e.key === "Enter") {
        if (buf.length >= 8) cb.current(buf)
        buf = ""
        return
      }
      if (e.key.length !== 1) return
      if (now - last > 80) buf = "" // trop lent : pas un scanner
      last = now
      buf += e.key
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [enabled])
}
