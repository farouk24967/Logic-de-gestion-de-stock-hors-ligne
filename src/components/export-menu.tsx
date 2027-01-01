"use client"

import { useEffect, useRef, useState } from "react"
import { Download, FileSpreadsheet, FileText, Loader2, Table2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useData } from "@/lib/store"
import { exportTable, type ExportFormat, type ExportSpec } from "@/lib/export-table"

/** Bouton « Exporter » : Excel, PDF ou CSV. `build` est appelé au clic pour exporter les données du moment. */
export function ExportMenu({ build, label = "Exporter", size = "sm", disabled }: { build: () => ExportSpec; label?: string; size?: "sm" | "default"; disabled?: boolean }) {
  const settings = useData((s) => s.settings)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const ref = useRef<HTMLDivElement>(null)
  const shop = settings.storeName && settings.storeName !== "Mon Magasin" ? settings.storeName : "Inventra"

  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener("mousedown", h)
    return () => document.removeEventListener("mousedown", h)
  }, [open])

  const go = async (f: ExportFormat) => {
    setBusy(true); setErr("")
    try { await exportTable(f, build(), shop, settings.logo || undefined); setOpen(false) } catch (e) { setErr(e instanceof Error ? e.message : "Export impossible") }
    setBusy(false)
  }
  const item = "flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted text-left"
  return (
    <div ref={ref} className="relative inline-block">
      <Button type="button" size={size} variant="outline" className="gap-1.5" disabled={disabled || busy} onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}>
        {busy ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}{label}
      </Button>
      {open && (
        <div role="menu" className="absolute right-0 z-50 mt-1 w-48 rounded-lg border bg-popover p-1 shadow-lg">
          <button role="menuitem" className={item} onClick={() => go("xlsx")}><FileSpreadsheet size={16} className="text-emerald-600" />Excel (.xlsx)</button>
          <button role="menuitem" className={item} onClick={() => go("pdf")}><FileText size={16} className="text-red-600" />PDF</button>
          <button role="menuitem" className={item} onClick={() => go("csv")}><Table2 size={16} className="text-sky-600" />CSV</button>
          {err && <p className="px-3 py-1 text-xs text-destructive">{err}</p>}
        </div>
      )}
    </div>
  )
}
