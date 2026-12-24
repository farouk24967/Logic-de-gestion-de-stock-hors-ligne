"use client"

import { useEffect } from "react"

/** Enregistre le service worker uniquement dans le navigateur (pas dans l'application Windows ni Android). */
export function SwRegister() {
  useEffect(() => {
    const w = window as unknown as { electronStorage?: unknown; Capacitor?: { isNativePlatform?: () => boolean } }
    if (w.electronStorage || w.Capacitor?.isNativePlatform?.()) return
    if (!("serviceWorker" in navigator)) return
    if (location.protocol !== "https:" && location.hostname !== "localhost") return
    navigator.serviceWorker.register("/sw.js").catch(() => {})
  }, [])
  return null
}
