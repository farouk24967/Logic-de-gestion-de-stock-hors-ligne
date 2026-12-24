"use client"

// Douchette USB / Bluetooth (mode clavier) : elle « tape » le code très vite puis envoie Entrée ou Tab.
// On la reconnaît à sa vitesse, où que soit le curseur.
import { useEffect, useRef } from "react"

const MAX_GAP = 100 // ms maximum entre deux touches
const MAX_AVERAGE = 45 // ms en moyenne : un humain ne tape pas aussi vite de façon régulière
const IDLE = 150 // douchette sans Entrée : on valide après ce silence

// Rangée des chiffres d'un clavier français (AZERTY) sans Majuscule
const AZERTY_ROW = "&é\"'(-è_çà"

type Key = { key: string; code: string; shift: boolean; at: number }
type Field = HTMLInputElement | HTMLTextAreaElement
type Handler = (code: string) => void

const pageHandlers: Handler[] = []

/** La page affichée reçoit les codes de la douchette. */
export function useHardwareScanner(onScan: Handler) {
  const ref = useRef(onScan)
  useEffect(() => { ref.current = onScan })
  useEffect(() => {
    const handler: Handler = (code) => ref.current(code)
    pageHandlers.push(handler)
    return () => { pageHandlers.splice(pageHandlers.indexOf(handler), 1) }
  }, [])
}

/** Reconstruit le texte, y compris quand la douchette est réglée en QWERTY sur un PC en AZERTY. */
function decode(keys: Key[]): string {
  const digits = keys.map((k) => {
    const row = /^(?:Digit|Numpad)(\d)$/.exec(k.code)
    if (!row) return null
    if (/^\d$/.test(k.key)) return row[1]
    return !k.shift && AZERTY_ROW.includes(k.key) ? row[1] : null
  })
  if (digits.every((d) => d !== null)) return digits.join("")
  return keys.map((k) => k.key).join("").trim()
}

const isField = (el: EventTarget | null): el is Field =>
  el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !["checkbox", "radio", "button", "file"].includes(el.type))

/** Remet le champ tel qu'il était avant les caractères tapés par la douchette. */
function restore(field: Field, value: string) {
  const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(field, value)
  field.dispatchEvent(new Event("input", { bubbles: true }))
}

/** À appeler une seule fois (mise en page). `fallback` sert sur les pages sans traitement propre. */
export function useHardwareScannerListener(fallback: Handler) {
  const ref = useRef(fallback)
  useEffect(() => { ref.current = fallback })

  useEffect(() => {
    let keys: Key[] = []
    let field: Field | null = null
    let before = ""
    let timer: ReturnType<typeof setTimeout> | undefined

    const reset = () => { keys = []; field = null; clearTimeout(timer) }

    const isScan = (min: number) =>
      keys.length >= min && (keys[keys.length - 1].at - keys[0].at) / (keys.length - 1) <= MAX_AVERAGE

    const emit = () => {
      const code = decode(keys)
      const target = field
      const previous = before
      reset()
      if (!code) return false
      const page = pageHandlers[pageHandlers.length - 1]
      // Sur une page sans traitement propre, un champ sélectionné garde simplement le texte scanné.
      if (target && (!page || target.dataset.scanKeep !== undefined)) return false
      if (target) restore(target, previous)
      ;(page ?? ref.current)(code)
      return true
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Shift" || e.key === "CapsLock") return
      const at = e.timeStamp
      if (keys.length && at - keys[keys.length - 1].at > MAX_GAP) reset()

      if (e.key === "Enter" || e.key === "Tab") {
        if (isScan(4) && emit()) { e.preventDefault(); e.stopPropagation() }
        else reset()
        return
      }
      // AltGr (= Ctrl+Alt) sert à taper certains caractères en AZERTY
      if (e.key.length !== 1 || e.metaKey || (e.ctrlKey && !e.altKey)) { reset(); return }

      if (!keys.length) {
        field = isField(e.target) ? e.target : null
        before = field?.value ?? ""
      }
      keys.push({ key: e.key, code: e.code, shift: e.shiftKey, at })
      clearTimeout(timer)
      timer = setTimeout(() => { if (isScan(6)) emit(); else reset() }, IDLE)
    }

    window.addEventListener("keydown", onKeyDown, true)
    return () => { window.removeEventListener("keydown", onKeyDown, true); clearTimeout(timer) }
  }, [])
}
