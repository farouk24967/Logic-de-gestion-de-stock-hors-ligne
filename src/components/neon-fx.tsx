"use client"

import { useEffect } from "react"

/**
 * Effets néon 3D des cartes : un seul écouteur pour toute l'application.
 * Il place la lumière sous le pointeur (--mx/--my), incline légèrement les petites cartes
 * (--rx/--ry) et allume le faisceau de bordure (data-neon-live). Rien n'est fait sur écran tactile.
 */
export function NeonFx() {
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return
    let current: HTMLElement | null = null
    let frame = 0
    let last: PointerEvent | null = null

    const reset = (el: HTMLElement | null) => {
      if (!el) return
      el.removeAttribute("data-neon-live")
      el.style.removeProperty("--rx")
      el.style.removeProperty("--ry")
    }
    const run = () => {
      frame = 0
      const e = last
      if (!e || document.documentElement.dataset.neon !== "on" || document.documentElement.dataset.anim === "off") return
      const card = (e.target as Element | null)?.closest?.('[data-slot="card"]') as HTMLElement | null
      if (card !== current) { reset(current); current = card }
      if (!card) return
      const r = card.getBoundingClientRect()
      const x = e.clientX - r.left, y = e.clientY - r.top
      card.setAttribute("data-neon-live", "")
      card.style.setProperty("--mx", `${x}px`)
      card.style.setProperty("--my", `${y}px`)
      // Inclinaison seulement sur les petites cartes sans champs (évite de décaler les formulaires et les tableaux)
      if (r.width <= 460 && r.height <= 420 && !card.querySelector("input, select, textarea, table")) {
        card.style.setProperty("--ry", `${((x / r.width - 0.5) * 7).toFixed(2)}deg`)
        card.style.setProperty("--rx", `${((0.5 - y / r.height) * 7).toFixed(2)}deg`)
      }
    }
    const onMove = (e: PointerEvent) => { last = e; if (!frame) frame = requestAnimationFrame(run) }
    const onLeave = () => { reset(current); current = null }
    document.addEventListener("pointermove", onMove, { passive: true })
    document.documentElement.addEventListener("pointerleave", onLeave)
    return () => {
      document.removeEventListener("pointermove", onMove)
      document.documentElement.removeEventListener("pointerleave", onLeave)
      if (frame) cancelAnimationFrame(frame)
      reset(current)
    }
  }, [])
  return null
}
