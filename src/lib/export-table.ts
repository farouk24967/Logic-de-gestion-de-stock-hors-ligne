// Export d'un tableau en Excel (.xlsx), PDF ou CSV. Fonctionne sur PC et dans l'application téléphone (via saveFile).
import { saveFile } from "./files"
import { downloadCSV } from "./export"

export type ExportCell = string | number | null | undefined
export type ExportColumn = { header: string; width?: number; align?: "left" | "right" }
export type ExportSpec = {
  title: string
  subtitle?: string
  /** Nom du fichier sans extension */
  filename: string
  columns: ExportColumn[]
  rows: ExportCell[][]
  /** Ligne de total facultative (même nombre de colonnes) */
  totals?: ExportCell[]
}
export type ExportFormat = "xlsx" | "pdf" | "csv"

const clean = (s: string) => s.replace(/[\u202f\u00a0]/g, " ")
const fmt = (v: ExportCell) => (v == null ? "" : typeof v === "number" ? clean(v.toLocaleString("fr-FR", { maximumFractionDigits: 2 })) : clean(String(v)))
const safe = (name: string) => name.replace(/[^\p{L}\p{N}._ -]+/gu, "").trim().replace(/\s+/g, "-") || "export"
const stamp = () => new Date().toISOString().slice(0, 10)

export async function exportXlsx(spec: ExportSpec, shop: string) {
  const { default: writeXlsxFile } = await import("write-excel-file/browser")
  const head = spec.columns.map((c) => ({ value: c.header, fontWeight: "bold" as const, backgroundColor: "#4338ca", color: "#ffffff" }))
  const body = spec.rows.map((r) => r.map((v) => (typeof v === "number" ? { value: v, type: Number } : { value: v == null ? "" : String(v) })))
  const rows = [head, ...body]
  if (spec.totals) rows.push(spec.totals.map((v) => (typeof v === "number" ? { value: v, type: Number, fontWeight: "bold" as const } : { value: v == null ? "" : String(v), fontWeight: "bold" as const })) as typeof head)
  const blob = await writeXlsxFile(rows as never, { columns: spec.columns.map((c) => ({ width: c.width ?? 18 })), sheet: spec.title.slice(0, 30).replace(/[\\/?*[\]:]/g, " ") }).toBlob()
  void shop
  await saveFile(blob, `${safe(spec.filename)}-${stamp()}.xlsx`)
}

export async function exportPdf(spec: ExportSpec, shop: string) {
  const { jsPDF } = await import("jspdf")
  const landscape = spec.columns.length > 5
  const doc = new jsPDF({ orientation: landscape ? "landscape" : "portrait", unit: "mm", format: "a4" })
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const M = 12
  const usable = W - 2 * M
  const weights = spec.columns.map((c) => c.width ?? 16)
  const tot = weights.reduce((a, b) => a + b, 0)
  const cw = weights.map((w) => (w / tot) * usable)
  const rowH = 7
  const fit = (t: string, w: number) => {
    let s = t
    while (s.length > 1 && doc.getTextWidth(s) > w - 3) s = s.slice(0, -2)
    return s === t ? s : s.replace(/\s+$/, "") + "…"
  }
  let y = 0
  const pages: number[] = []
  const header = (first: boolean) => {
    y = M
    if (first) {
      doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.setTextColor(30, 27, 75); doc.text(clean(spec.title), M, y + 5)
      doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(100)
      doc.text(clean(`${shop} · ${new Date().toLocaleDateString("fr-FR")}${spec.subtitle ? " · " + spec.subtitle : ""}`), M, y + 11)
      y += 17
    }
    doc.setFillColor(67, 56, 202); doc.rect(M, y, usable, rowH, "F")
    doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor(255)
    let x = M
    spec.columns.forEach((c, i) => { const t = fit(clean(c.header), cw[i]); doc.text(t, c.align === "right" ? x + cw[i] - 1.5 : x + 1.5, y + 4.7, { align: c.align === "right" ? "right" : "left" }); x += cw[i] })
    y += rowH
    doc.setFont("helvetica", "normal"); doc.setTextColor(30)
  }
  const line = (cells: ExportCell[], i: number, bold = false) => {
    if (y + rowH > H - M - 6) { doc.addPage(); header(false) }
    if (bold) doc.setFillColor(224, 231, 255); else if (i % 2) doc.setFillColor(245, 246, 252); else doc.setFillColor(255, 255, 255)
    doc.rect(M, y, usable, rowH, "F")
    doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(8.5)
    let x = M
    cells.forEach((v, k) => { const c = spec.columns[k]; const right = c?.align === "right" || typeof v === "number"; doc.text(fit(fmt(v), cw[k]), right ? x + cw[k] - 1.5 : x + 1.5, y + 4.7, { align: right ? "right" : "left" }); x += cw[k] })
    y += rowH
  }
  header(true)
  if (spec.rows.length === 0) { doc.setFontSize(10); doc.text("Aucune donnée à afficher.", M, y + 8) }
  spec.rows.forEach((r, i) => line(r, i))
  if (spec.totals) line(spec.totals, 0, true)
  const n = doc.getNumberOfPages()
  for (let p = 1; p <= n; p++) { doc.setPage(p); doc.setFontSize(8); doc.setTextColor(140); doc.text(`Page ${p} / ${n}`, W - M, H - 6, { align: "right" }); doc.text(clean(shop), M, H - 6) }
  void pages
  await saveFile(doc.output("blob"), `${safe(spec.filename)}-${stamp()}.pdf`)
}

export function exportCsvTable(spec: ExportSpec) {
  downloadCSV(`${safe(spec.filename)}-${stamp()}`, spec.columns.map((c) => c.header), [...spec.rows, ...(spec.totals ? [spec.totals] : [])])
}

export async function exportTable(format: ExportFormat, spec: ExportSpec, shop: string) {
  if (format === "xlsx") return exportXlsx(spec, shop)
  if (format === "pdf") return exportPdf(spec, shop)
  exportCsvTable(spec)
}
