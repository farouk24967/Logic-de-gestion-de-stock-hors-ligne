// Export de tableaux cohérents en Excel (.xlsx), PDF ou CSV, sur PC et mobile.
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

const clean = (s: string) => s.replace(/[\u202f\u00a0]/g, " ").replace(/\u0000/g, "")
const fmt = (v: ExportCell) => (v == null ? "" : typeof v === "number" ? clean(v.toLocaleString("fr-DZ", { maximumFractionDigits: 2 })) : clean(String(v)))
const safe = (name: string) => name.replace(/[^\p{L}\p{N}._ -]+/gu, "").trim().replace(/\s+/g, "-") || "export"
const stamp = () => new Date().toLocaleDateString("sv-SE")
const normalizedRows = (spec: ExportSpec) => spec.rows.map((row) =>
  Array.from({ length: spec.columns.length }, (_, index) => row[index] ?? "")
)

export async function exportXlsx(spec: ExportSpec, shop: string) {
  const { default: writeXlsxFile } = await import("write-excel-file/browser")
  const metadata = [
    [{ value: shop, fontWeight: "bold" as const, fontSize: 12, color: "#312e81" }],
    [{ value: spec.title, fontWeight: "bold" as const, fontSize: 16, color: "#111827" }],
    [{ value: [new Date().toLocaleDateString("fr-DZ"), spec.subtitle].filter(Boolean).join(" · "), color: "#64748b", fontSize: 9 }],
    [{ value: "" }],
  ]
  const head = spec.columns.map((column) => ({
    value: column.header,
    fontWeight: "bold" as const,
    backgroundColor: "#312e81",
    color: "#ffffff",
    align: column.align ?? "left",
  }))
  const body = normalizedRows(spec).map((row, rowIndex) => row.map((value) => ({
    value: value == null ? "" : value,
    ...(rowIndex % 2 === 1 ? { backgroundColor: "#f1f5f9" } : {}),
    ...(typeof value === "number" ? { type: Number } : {}),
  })))
  const rows: Array<Array<Record<string, unknown>>> = [...metadata, head, ...body]
  if (spec.totals) {
    rows.push(spec.columns.map((_, index) => {
      const value = spec.totals?.[index] ?? ""
      return {
        value,
        fontWeight: "bold" as const,
        backgroundColor: "#e0e7ff",
        ...(typeof value === "number" ? { type: Number } : {}),
      }
    }))
  }
  const blob = await writeXlsxFile(rows as never, {
    columns: spec.columns.map((column) => ({ width: Math.max(10, Math.min(42, column.width ?? 18)) })),
    sheet: spec.title.slice(0, 30).replace(/[\\/?*\[\]:]/g, " ") || "Inventra",
  }).toBlob()
  await saveFile(blob, `${safe(spec.filename)}-${stamp()}.xlsx`)
}

export async function exportPdf(spec: ExportSpec, shop: string, logo?: string) {
  const { jsPDF } = await import("jspdf")
  const landscape = spec.columns.length > 5
  const doc = new jsPDF({ orientation: landscape ? "landscape" : "portrait", unit: "mm", format: "a4" })
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const M = 12
  const usable = W - 2 * M
  const weights = spec.columns.map((column) => Math.max(8, column.width ?? 16))
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0) || 1
  const widths = weights.map((weight) => (weight / totalWeight) * usable)
  const baseFont = spec.columns.length > 8 ? 6.8 : spec.columns.length > 5 ? 7.4 : 8.2
  const dateLabel = new Date().toLocaleDateString("fr-DZ")
  let y = M

  const tableHeader = () => {
    doc.setFillColor(49, 46, 129)
    doc.roundedRect(M, y, usable, 8, 1.5, 1.5, "F")
    doc.setFont("helvetica", "bold")
    doc.setFontSize(baseFont)
    doc.setTextColor(255, 255, 255)
    let x = M
    spec.columns.forEach((column, index) => {
      const text = doc.splitTextToSize(clean(column.header), Math.max(6, widths[index] - 3))[0] ?? ""
      const right = column.align === "right"
      doc.text(text, right ? x + widths[index] - 1.5 : x + 1.5, y + 5.2, { align: right ? "right" : "left" })
      x += widths[index]
    })
    y += 8
    doc.setTextColor(31, 41, 55)
    doc.setFont("helvetica", "normal")
  }

  const pageHeader = (first: boolean) => {
    y = M
    if (first) {
      let titleX = M
      if (logo?.startsWith("data:image/png;base64,") || logo?.startsWith("data:image/jpeg;base64,")) {
        try {
          doc.addImage(logo, logo.startsWith("data:image/png") ? "PNG" : "JPEG", M, y, 10, 10)
          titleX += 13
        } catch { /* Un logo non pris en charge ne doit pas bloquer l'export. */ }
      }
      doc.setFont("helvetica", "bold")
      doc.setFontSize(15)
      doc.setTextColor(30, 27, 75)
      doc.text(clean(shop), titleX, y + 4.5)
      doc.setFontSize(11)
      doc.setTextColor(55, 65, 81)
      doc.text(clean(spec.title), M, y + 16)
      doc.setFont("helvetica", "normal")
      doc.setFontSize(8)
      doc.setTextColor(100, 116, 139)
      doc.text(clean([dateLabel, spec.subtitle].filter(Boolean).join(" · ")), M, y + 21)
      y += 27
      doc.setDrawColor(203, 213, 225)
      doc.line(M, y, W - M, y)
      y += 4
    } else {
      doc.setFont("helvetica", "bold")
      doc.setFontSize(8)
      doc.setTextColor(100, 116, 139)
      doc.text(clean(spec.title), M, y + 3)
      y += 6
    }
    tableHeader()
  }

  const drawRow = (cells: ExportCell[], index: number, total = false) => {
    const wrapped = spec.columns.map((_, columnIndex) => {
      const text = fmt(cells[columnIndex])
      const lines = doc.splitTextToSize(text, Math.max(6, widths[columnIndex] - 3)) as string[]
      return lines.length > 4 ? [...lines.slice(0, 3), "…"] : lines
    })
    const lineCount = Math.max(1, ...wrapped.map((lines) => lines.length))
    const rowHeight = Math.max(7, lineCount * 3.6 + 3)
    if (y + rowHeight > H - M - 10) {
      doc.addPage()
      pageHeader(false)
    }
    if (total) doc.setFillColor(224, 231, 255)
    else if (index % 2) doc.setFillColor(245, 247, 251)
    else doc.setFillColor(255, 255, 255)
    doc.rect(M, y, usable, rowHeight, "F")
    doc.setDrawColor(226, 232, 240)
    doc.line(M, y + rowHeight, W - M, y + rowHeight)
    doc.setFont("helvetica", total ? "bold" : "normal")
    doc.setFontSize(baseFont)
    doc.setTextColor(31, 41, 55)
    let x = M
    wrapped.forEach((lines, columnIndex) => {
      const column = spec.columns[columnIndex]
      const isRight = column.align === "right" || typeof cells[columnIndex] === "number"
      const textX = isRight ? x + widths[columnIndex] - 1.5 : x + 1.5
      doc.text(lines, textX, y + 4.2, { align: isRight ? "right" : "left", lineHeightFactor: 1.05 })
      x += widths[columnIndex]
    })
    y += rowHeight
  }

  pageHeader(true)
  if (spec.rows.length === 0) {
    doc.setFontSize(9)
    doc.setTextColor(100, 116, 139)
    doc.text("Aucune donnée à afficher.", M, y + 7)
  } else {
    normalizedRows(spec).forEach((row, index) => drawRow(row, index))
  }
  if (spec.totals) drawRow(spec.totals, 0, true)

  const pageCount = doc.getNumberOfPages()
  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page)
    doc.setFont("helvetica", "normal")
    doc.setFontSize(7.5)
    doc.setTextColor(148, 163, 184)
    doc.line(M, H - 9, W - M, H - 9)
    doc.text(clean(shop), M, H - 5)
    doc.text(`Page ${page} / ${pageCount}`, W - M, H - 5, { align: "right" })
  }
  await saveFile(doc.output("blob"), `${safe(spec.filename)}-${stamp()}.pdf`)
}

export function exportCsvTable(spec: ExportSpec) {
  downloadCSV(`${safe(spec.filename)}-${stamp()}`, spec.columns.map((column) => column.header), [
    ...normalizedRows(spec),
    ...(spec.totals ? [spec.columns.map((_, index) => spec.totals?.[index] ?? "")] : []),
  ])
}

export async function exportTable(format: ExportFormat, spec: ExportSpec, shop: string, logo?: string) {
  if (format === "xlsx") return exportXlsx(spec, shop)
  if (format === "pdf") return exportPdf(spec, shop, logo)
  exportCsvTable(spec)
}
