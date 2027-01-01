"use client"

import { useMemo, useState } from "react"
import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ExportMenu } from "@/components/export-menu"
import type { ExportSpec } from "@/lib/export-table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useData } from "@/lib/store"
import { formatMoney } from "@/lib/money"

const fmtDate = (d: string) => { const x = new Date(d); return Number.isNaN(x.getTime()) ? d : x.toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) }
const nowMs = () => Date.now()
const PAGE = 100

/** Journal détaillé : une ligne par produit vendu, avec client, paiement, coût et marge. */
export function SalesLedger() {
  const { sales, products, customers } = useData()
  const [q, setQ] = useState("")
  const [days, setDays] = useState(0)
  const [limit, setLimit] = useState(PAGE)

  const all = useMemo(() => {
    const cost = new Map(products.map((p) => [p.id, p.cost_price]))
    const cust = new Map(customers.map((c) => [c.id, c.name]))
    return sales.flatMap((s) => s.items.map((i) => {
      const total = i.price * i.quantity
      return { key: `${s.id}-${i.productId}-${i.price}`, date: s.date, sale: s.id, name: i.name, qty: i.quantity, price: i.price, total, margin: total - (cost.get(i.productId) ?? 0) * i.quantity, client: s.customerId ? cust.get(s.customerId) ?? "—" : "Comptoir", pay: s.paymentMethod }
    })).sort((a, b) => b.date.localeCompare(a.date))
  }, [sales, products, customers])

  const rows = useMemo(() => {
    const since = days ? nowMs() - days * 86400000 : 0
    const t = q.trim().toLowerCase()
    return all.filter((r) => (!since || new Date(r.date).getTime() >= since) && (!t || r.name.toLowerCase().includes(t) || r.client.toLowerCase().includes(t) || String(r.sale).includes(t)))
  }, [all, q, days])

  const sum = useMemo(() => ({ qty: rows.reduce((t, r) => t + r.qty, 0), total: rows.reduce((t, r) => t + r.total, 0), margin: rows.reduce((t, r) => t + r.margin, 0) }), [rows])

  const spec = (): ExportSpec => ({
    title: "Journal des ventes", subtitle: `${rows.length} lignes`, filename: "journal-des-ventes",
    columns: [{ header: "Date", width: 20 }, { header: "N°", width: 9 }, { header: "Produit", width: 30 }, { header: "Qté", width: 7 }, { header: "Prix", width: 13 }, { header: "Total", width: 14 }, { header: "Marge", width: 13 }, { header: "Client", width: 20 }, { header: "Paiement", width: 12 }],
    rows: rows.map((r) => [fmtDate(r.date), r.sale, r.name, r.qty, r.price, r.total, r.margin, r.client, r.pay]),
    totals: ["Total", "", "", sum.qty, "", sum.total, sum.margin, "", ""],
  })

  return (
    <Card className="bg-card/50">
      <CardHeader className="pb-3 gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-base">Journal détaillé des ventes <span className="text-muted-foreground font-normal">({rows.length} lignes)</span></CardTitle>
          <ExportMenu build={spec} disabled={rows.length === 0} />
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-48 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE) }} placeholder="Produit, client ou n° de vente…" aria-label="Rechercher dans les ventes" className="w-full h-9 pl-9 pr-3 text-sm rounded-md border bg-background/50 focus:outline-none focus:ring-1 focus:ring-primary" />
          </div>
          <select value={days} onChange={(e) => { setDays(+e.target.value); setLimit(PAGE) }} aria-label="Période" className="h-9 px-3 text-sm rounded-md border bg-background/50">
            <option value={0}>Toutes les dates</option><option value={7}>7 derniers jours</option><option value={30}>30 derniers jours</option><option value={90}>90 derniers jours</option><option value={365}>12 derniers mois</option>
          </select>
        </div>
        <p className="text-sm text-muted-foreground">{sum.qty} unité(s) · {formatMoney(sum.total, 0)} de ventes · marge estimée {formatMoney(sum.margin, 0)}</p>
      </CardHeader>
      <CardContent className="p-0 max-h-[460px] overflow-auto">
        {rows.length === 0 ? <p className="text-sm text-muted-foreground p-4">Aucune vente pour ces critères.</p> : (
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/50 text-muted-foreground sticky top-0"><tr>
              <th className="px-3 py-2 font-medium">Date</th><th className="px-3 py-2 font-medium">N°</th><th className="px-3 py-2 font-medium">Produit</th>
              <th className="px-3 py-2 font-medium text-right">Qté</th><th className="px-3 py-2 font-medium text-right">Prix</th><th className="px-3 py-2 font-medium text-right">Total</th>
              <th className="px-3 py-2 font-medium text-right">Marge</th><th className="px-3 py-2 font-medium">Client</th><th className="px-3 py-2 font-medium">Paiement</th></tr></thead>
            <tbody className="divide-y divide-border/50">
              {rows.slice(0, limit).map((r) => (
                <tr key={r.key + r.date} className="hover:bg-muted/30">
                  <td className="px-3 py-2 whitespace-nowrap">{fmtDate(r.date)}</td><td className="px-3 py-2 tabular-nums">{r.sale}</td><td className="px-3 py-2 max-w-[220px] truncate">{r.name}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{r.qty}</td><td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.price, 0)}</td><td className="px-3 py-2 text-right font-semibold tabular-nums">{formatMoney(r.total, 0)}</td>
                  <td className={`px-3 py-2 text-right tabular-nums ${r.margin < 0 ? "text-red-600" : "text-green-600"}`}>{formatMoney(r.margin, 0)}</td><td className="px-3 py-2 truncate max-w-[140px]">{r.client}</td><td className="px-3 py-2">{r.pay}</td>
                </tr>
              ))}
              {rows.length > limit && <tr><td colSpan={9} className="p-2 text-center"><Button size="sm" variant="ghost" onClick={() => setLimit(limit + PAGE)}>Afficher {Math.min(PAGE, rows.length - limit)} lignes de plus</Button></td></tr>}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  )
}
