// Service de scan : normalisation et validation des codes-barres (EAN-13, EAN-8, UPC-A, UPC-E, ISBN).
// Fonctions pures, sans réseau.

export type BarcodeType = "EAN-13" | "EAN-8" | "UPC-A" | "UPC-E" | "ISBN-13" | "ISBN-10" | "GTIN-14" | "inconnu"

export type NormalizedCode = {
  /** Code tel que lu, nettoyé (chiffres, X final pour un ISBN-10). */
  raw: string
  /** Code canonique utilisé pour la recherche (UPC-E étendu en UPC-A, ISBN-10 converti en ISBN-13). */
  code: string
  type: BarcodeType
  /** Clé de contrôle correcte (un faux code est quand même cherché, mais signalé). */
  valid: boolean
  isbn: boolean
  /** Autres écritures du même article à essayer (ex. UPC-A 12 chiffres ⇒ EAN-13 avec un 0 devant). */
  variants: string[]
}

/** Clé de contrôle GS1 (EAN/UPC/GTIN) : le dernier chiffre complète la somme pondérée 3-1 à un multiple de 10. */
export function gs1Valid(digits: string): boolean {
  if (!/^\d{8,14}$/.test(digits)) return false
  const body = digits.slice(0, -1)
  let sum = 0
  for (let i = 0; i < body.length; i++) {
    const d = Number(body[body.length - 1 - i])
    sum += i % 2 === 0 ? d * 3 : d
  }
  return (10 - (sum % 10)) % 10 === Number(digits[digits.length - 1])
}

export function isbn10Valid(code: string): boolean {
  if (!/^\d{9}[\dX]$/.test(code)) return false
  let sum = 0
  for (let i = 0; i < 10; i++) sum += (code[i] === "X" ? 10 : Number(code[i])) * (10 - i)
  return sum % 11 === 0
}

export function gs1CheckDigit(body: string): string {
  let sum = 0
  for (let i = 0; i < body.length; i++) sum += Number(body[body.length - 1 - i]) * (i % 2 === 0 ? 3 : 1)
  return String((10 - (sum % 10)) % 10)
}

/** UPC-E (8 chiffres, commence par 0 ou 1) → UPC-A (12 chiffres). */
export function upcEToUpcA(upcE: string): string | null {
  if (!/^[01]\d{7}$/.test(upcE)) return null
  const ns = upcE[0]
  const m = upcE.slice(1, 7)
  const check = upcE[7]
  const last = m[5]
  let body: string
  if (last === "0" || last === "1" || last === "2") body = ns + m.slice(0, 2) + last + "0000" + m.slice(2, 5)
  else if (last === "3") body = ns + m.slice(0, 3) + "00000" + m.slice(3, 5)
  else if (last === "4") body = ns + m.slice(0, 4) + "00000" + m[4]
  else body = ns + m.slice(0, 5) + "0000" + last
  return body + check
}

export function isbn10To13(isbn10: string): string {
  const body = "978" + isbn10.slice(0, 9)
  return body + gs1CheckDigit(body)
}

/** Nettoie et classe un code lu par la caméra, un scanner USB/Bluetooth ou saisi à la main. Renvoie null si ce n'est pas un code-barres. */
export function normalizeBarcode(input: string): NormalizedCode | null {
  const cleaned = input.trim().toUpperCase().replace(/[\s-]/g, "")
  if (/^\d{9}[\dX]$/.test(cleaned) && isbn10Valid(cleaned)) {
    const code = isbn10To13(cleaned)
    return { raw: cleaned, code, type: "ISBN-10", valid: true, isbn: true, variants: [cleaned] }
  }
  if (!/^\d{8,14}$/.test(cleaned)) return null
  const valid = gs1Valid(cleaned)
  const isbn = /^97[89]\d{10}$/.test(cleaned)
  const variants: string[] = []
  let code = cleaned
  let type: BarcodeType = "inconnu"
  switch (cleaned.length) {
    case 13: type = isbn ? "ISBN-13" : "EAN-13"; if (cleaned.startsWith("0")) variants.push(cleaned.slice(1)); break
    case 12: type = "UPC-A"; variants.push("0" + cleaned); break
    case 14: type = "GTIN-14"; variants.push(cleaned.slice(1)); break
    case 8: {
      const a = upcEToUpcA(cleaned)
      const upcOk = !!a && gs1Valid(a)
      if (valid) {
        type = "EAN-8"
        if (upcOk) variants.push(a!, "0" + a!) // ambigu (rare) : on essaie aussi l'UPC-E étendu
      } else if (upcOk) {
        type = "UPC-E"
        code = a!
        variants.push("0" + a!, cleaned) // EAN-13 équivalent, puis le code court tel que lu
      } else type = "EAN-8"
      return { raw: cleaned, code, type, valid: valid || upcOk, isbn, variants: variants.filter((v) => v !== code) }
    }
    default: break
  }
  return { raw: cleaned, code, type, valid, isbn, variants: variants.filter((v) => v !== code) }
}
