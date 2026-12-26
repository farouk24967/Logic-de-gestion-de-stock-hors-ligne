import type { StoreSettings } from "./store"
import { isNativeApp, saveFile } from "./files"

export type InvoiceItem = { name: string; price: number; quantity: number }
export type InvoiceData = {
  numero: string
  date: Date
  items: InvoiceItem[]
  total: number // total payé, après réduction
  paymentMethod?: string
}

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string))

const money = (n: number) => n.toLocaleString("fr-DZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " DA"

const PAY: Record<string, string> = { cash: "Espèces", card: "Carte", mobile: "Mobile" }

/** Ouvre une facture A4 prête à imprimer. Dans la fenêtre d'impression, choisir « Enregistrer au format PDF ». */
export function printInvoice(data: InvoiceData, settings: Partial<StoreSettings>, ar = false) {
  // Application téléphone : pas de fenêtre d'impression, on crée un PDF A4 à enregistrer ou partager
  if (isNativeApp()) { void downloadInvoicePDF(data, settings, ar); return }
  const w = window.open("", "_blank")
  if (!w) { alert("Autorisez les fenêtres pop-up pour imprimer la facture."); return }
  const sub = data.items.reduce((s, i) => s + i.price * i.quantity, 0)
  const remise = Math.max(0, sub - data.total)
  const L = ar
    ? { f: "فاتورة", d: "التاريخ", des: "البيان", q: "الكمية", pu: "سعر الوحدة", m: "المبلغ", st: "المجموع الفرعي", r: "التخفيض", t: "المجموع", p: "طريقة الدفع", th: "شكرًا لثقتكم." }
    : { f: "Facture", d: "Date", des: "Désignation", q: "Qté", pu: "Prix unitaire", m: "Montant", st: "Sous-total", r: "Réduction", t: "Total", p: "Mode de paiement", th: "Merci pour votre confiance." }
  const pay = data.paymentMethod ? PAY[data.paymentMethod] ?? data.paymentMethod : ""
  const logo = settings.logo && /^(data:image\/|https:\/\/)/.test(settings.logo) ? settings.logo : ""
  w.document.write(`<!DOCTYPE html><html lang="${ar ? "ar" : "fr"}" dir="${ar ? "rtl" : "ltr"}"><head><meta charset="utf-8"><title>${L.f} ${esc(data.numero)}</title>
<style>
@page { size: A4; margin: 15mm; }
* { box-sizing: border-box; }
body { font-family: Arial, Helvetica, sans-serif; color: #111; font-size: 13px; margin: 0; }
.top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111; padding-bottom: 12px; margin-bottom: 20px; }
.top img { max-height: 60px; max-width: 120px; margin-bottom: 6px; }
h1 { margin: 0; font-size: 26px; letter-spacing: 1px; text-transform: uppercase; }
.store { font-size: 18px; font-weight: bold; }
.muted { color: #555; font-size: 12px; line-height: 1.5; }
.meta { text-align: ${ar ? "left" : "right"}; }
table { width: 100%; border-collapse: collapse; margin-top: 8px; }
th { background: #f0f0f0; text-align: ${ar ? "right" : "left"}; padding: 8px; border-bottom: 1px solid #999; font-size: 12px; }
td { padding: 8px; border-bottom: 1px solid #e3e3e3; }
.n { text-align: ${ar ? "left" : "right"}; white-space: nowrap; }
.tot { margin-top: 16px; margin-${ar ? "right" : "left"}: auto; width: 260px; }
.tot div { display: flex; justify-content: space-between; padding: 4px 0; }
.tot .g { font-size: 16px; font-weight: bold; border-top: 2px solid #111; margin-top: 6px; padding-top: 8px; }
.foot { margin-top: 40px; text-align: center; color: #555; font-size: 12px; }
</style></head><body>
<div class="top">
  <div>
    ${logo ? `<img src="${esc(logo)}" alt="">` : ""}
    <div class="store">${esc(settings.storeName || "Mon Magasin")}</div>
    <div class="muted">${[settings.address, settings.phone, settings.email].filter(Boolean).map(esc).join("<br>")}</div>
  </div>
  <div class="meta">
    <h1>${L.f}</h1>
    <div class="muted">N° ${esc(data.numero)}<br>${L.d} : ${data.date.toLocaleDateString(ar ? "ar-DZ" : "fr-FR")}${pay ? `<br>${L.p} : ${esc(pay)}` : ""}</div>
  </div>
</div>
<table>
  <thead><tr><th>${L.des}</th><th class="n">${L.q}</th><th class="n">${L.pu}</th><th class="n">${L.m}</th></tr></thead>
  <tbody>
    ${data.items.map((i) => `<tr><td>${esc(i.name)}</td><td class="n">${esc(i.quantity)}</td><td class="n">${money(i.price)}</td><td class="n">${money(i.price * i.quantity)}</td></tr>`).join("")}
  </tbody>
</table>
<div class="tot">
  <div><span>${L.st}</span><span>${money(sub)}</span></div>
  ${remise > 0.004 ? `<div><span>${L.r}</span><span>-${money(remise)}</span></div>` : ""}
  <div class="g"><span>${L.t}</span><span>${money(data.total)}</span></div>
</div>
<div class="foot">${L.th}</div>
<script>window.onload=function(){window.print()}<\/script>
</body></html>`)
  w.document.close()
}

// ───────────────────────── Facture PDF (téléphone) ─────────────────────────
// La facture est dessinée sur un canvas : le navigateur gère l'arabe (lettres liées, sens de lecture), sans police à embarquer.

const W = 1240, H = 1754 // A4 à 150 dpi
const MARGIN = 90

type MakeCanvas = () => HTMLCanvasElement

export async function renderInvoiceCanvases(
  data: InvoiceData, settings: Partial<StoreSettings>, ar = false,
  make: MakeCanvas = () => document.createElement("canvas"),
  logo: CanvasImageSource | null = null,
): Promise<HTMLCanvasElement[]> {
  const L = ar
    ? { f: "فاتورة", d: "التاريخ", des: "البيان", q: "الكمية", pu: "سعر الوحدة", m: "المبلغ", st: "المجموع الفرعي", r: "التخفيض", t: "المجموع", p: "طريقة الدفع", th: "شكرًا لثقتكم." }
    : { f: "FACTURE", d: "Date", des: "Désignation", q: "Qté", pu: "Prix unitaire", m: "Montant", st: "Sous-total", r: "Réduction", t: "Total", p: "Mode de paiement", th: "Merci pour votre confiance." }
  const sub = data.items.reduce((s, i) => s + i.price * i.quantity, 0)
  const remise = Math.max(0, sub - data.total)
  const pay = data.paymentMethod ? PAY[data.paymentMethod] ?? data.paymentMethod : ""
  const FONT = "Arial, Helvetica, sans-serif"

  const pages: HTMLCanvasElement[] = []
  let ctx!: CanvasRenderingContext2D

  const newPage = () => {
    const c = make(); c.width = W; c.height = H
    ctx = c.getContext("2d")!
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H)
    ctx.direction = ar ? "rtl" : "ltr"
    ctx.textBaseline = "alphabetic"
    pages.push(c)
  }
  // x est donné pour une lecture de gauche à droite ; en arabe tout est inversé (miroir)
  const text = (t: string, x: number, y: number, o: { size?: number; bold?: boolean; color?: string; align?: "left" | "right" | "center"; max?: number } = {}) => {
    const size = o.size ?? 26
    ctx.font = `${o.bold ? "bold " : ""}${size}px ${FONT}`
    ctx.fillStyle = o.color ?? "#111"
    let a = o.align ?? "left"
    if (ar && a !== "center") a = a === "left" ? "right" : "left"
    ctx.textAlign = a
    let out = t
    if (o.max) {
      while (out.length > 1 && ctx.measureText(out).width > o.max) out = out.slice(0, -2)
      if (out !== t) out = out.trimEnd() + "…"
    }
    ctx.fillText(out, ar ? W - x : x, y)
  }
  const hline = (y: number, w = 2, color = "#111") => { ctx.fillStyle = color; ctx.fillRect(MARGIN, y, W - 2 * MARGIN, w) }

  const COL = { qty: 650, unit: 900, amount: W - MARGIN } // bords droits des colonnes chiffrées (en lecture gauche→droite)
  const header = () => {
    // Bloc magasin
    let y = 150
    if (logo) { try { ctx.drawImage(logo, ar ? W - MARGIN - 120 : MARGIN, 70, 120, 120) } catch {} ; y = 230 }
    text(settings.storeName || "Mon Magasin", MARGIN, y, { size: 42, bold: true })
    const lines = [settings.address, settings.phone, settings.email].filter(Boolean) as string[]
    lines.forEach((l, i) => text(l, MARGIN, y + 38 + i * 32, { size: 24, color: "#555", max: 620 }))
    // Bloc facture
    text(L.f, W - MARGIN, 140, { size: 56, bold: true, align: "right" })
    text(`N° ${data.numero}`, W - MARGIN, 190, { size: 26, color: "#555", align: "right" })
    text(`${L.d} : ${data.date.toLocaleDateString(ar ? "ar-DZ" : "fr-FR")}`, W - MARGIN, 228, { size: 26, color: "#555", align: "right" })
    if (pay) text(`${L.p} : ${pay}`, W - MARGIN, 266, { size: 26, color: "#555", align: "right" })
    hline(320)
  }
  const tableHead = (y: number) => {
    ctx.fillStyle = "#f0f0f0"; ctx.fillRect(MARGIN, y, W - 2 * MARGIN, 56)
    text(L.des, MARGIN + 16, y + 38, { size: 24, bold: true })
    text(L.q, COL.qty, y + 38, { size: 24, bold: true, align: "right" })
    text(L.pu, COL.unit, y + 38, { size: 24, bold: true, align: "right" })
    text(L.m, COL.amount - 16, y + 38, { size: 24, bold: true, align: "right" })
    ctx.fillStyle = "#999"; ctx.fillRect(MARGIN, y + 56, W - 2 * MARGIN, 2)
  }

  newPage(); header()
  let y = 350
  tableHead(y); y += 58
  const ROW = 58
  for (const it of data.items) {
    if (y + ROW > H - 150) { newPage(); y = 90; tableHead(y); y += 58 }
    text(it.name, MARGIN + 16, y + 38, { size: 26, max: 470 })
    text(String(it.quantity), COL.qty, y + 38, { size: 26, align: "right" })
    text(money(it.price), COL.unit, y + 38, { size: 26, align: "right" })
    text(money(it.price * it.quantity), COL.amount - 16, y + 38, { size: 26, align: "right" })
    ctx.fillStyle = "#e3e3e3"; ctx.fillRect(MARGIN, y + ROW - 2, W - 2 * MARGIN, 2)
    y += ROW
  }

  // Totaux (sur une nouvelle page si la place manque)
  if (y + 230 > H - 100) { newPage(); y = 90 }
  y += 40
  const X0 = W - MARGIN - 460, X1 = W - MARGIN - 16
  const row = (label: string, value: string, o: { bold?: boolean; size?: number } = {}) => {
    ctx.save()
    // zone des totaux : libellé d'un côté, montant de l'autre
    const sz = o.size ?? 28
    const lx = ar ? X1 : X0, vx = ar ? X0 : X1
    ctx.font = `${o.bold ? "bold " : ""}${sz}px ${FONT}`; ctx.fillStyle = "#111"
    ctx.direction = ar ? "rtl" : "ltr"
    ctx.textAlign = ar ? "right" : "left"; ctx.fillText(label, lx, y)
    ctx.textAlign = ar ? "left" : "right"; ctx.fillText(value, vx, y)
    ctx.restore()
  }
  row(L.st, money(sub)); y += 44
  if (remise > 0.004) { row(L.r, "-" + money(remise)); y += 44 }
  ctx.fillStyle = "#111"; ctx.fillRect(X0, y - 18, X1 - X0, 3); y += 22
  row(L.t, money(data.total), { bold: true, size: 36 })

  // Pied de page sur la dernière page
  text(L.th, W / 2, H - 70, { size: 24, color: "#555", align: "center" })
  return pages
}

async function loadLogo(src?: string): Promise<CanvasImageSource | null> {
  if (!src || !/^data:image\//.test(src)) return null
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
    setTimeout(() => resolve(null), 3000)
  })
}

/** Crée la facture A4 en PDF et l'enregistre (ordinateur) ou ouvre le menu de partage (téléphone). */
export async function downloadInvoicePDF(data: InvoiceData, settings: Partial<StoreSettings>, ar = false): Promise<void> {
  const [pages, { jsPDF }] = await Promise.all([
    loadLogo(settings.logo).then((logo) => renderInvoiceCanvases(data, settings, ar, undefined, logo)),
    import("jspdf"),
  ])
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true })
  pages.forEach((c, i) => {
    if (i > 0) pdf.addPage()
    pdf.addImage(c.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, 210, 297)
  })
  await saveFile(pdf.output("blob"), `facture-${data.numero}.pdf`)
}
