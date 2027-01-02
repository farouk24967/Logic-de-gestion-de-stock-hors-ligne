"use client"

import { useEffect } from "react"
import { useLang, translateArabicText } from "@/lib/i18n"

/**
 * Couche de compatibilité pour les écrans existants qui contiennent encore
 * des libellés français en dur. Ne traduit que les expressions UI connues.
 * Les noms de produits, clients et données saisies ne sont pas traduits.
 */
export function ArabicUiTranslator() {
  const lang = useLang((s) => s.lang)

  useEffect(() => {
    if (lang !== "ar") return
    const translate = (root: ParentNode) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      let node: Node | null
      while ((node = walker.nextNode())) {
        const original = node.nodeValue
        if (!original || !original.trim()) continue
        const translated = translateArabicText(original)
        if (translated !== original) node.nodeValue = translated
      }
      const elements = root instanceof Element ? [root, ...Array.from(root.querySelectorAll("*"))] : Array.from((root as Document).querySelectorAll?.("*") ?? [])
      for (const element of elements) {
        for (const attr of ["placeholder", "title", "aria-label"]) {
          const value = element.getAttribute(attr)
          if (value) {
            const translated = translateArabicText(value)
            if (translated !== value) element.setAttribute(attr, translated)
          }
        }
      }
    }

    translate(document.body)
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "characterData" && record.target.parentElement) translate(record.target.parentElement)
        for (const node of Array.from(record.addedNodes)) {
          if (node.nodeType === Node.ELEMENT_NODE) translate(node as Element)
          else if (node.nodeType === Node.TEXT_NODE && node.parentElement) translate(node.parentElement)
        }
      }
    })
    observer.observe(document.body, { subtree: true, childList: true, characterData: true })
    return () => observer.disconnect()
  }, [lang])

  return null
}
