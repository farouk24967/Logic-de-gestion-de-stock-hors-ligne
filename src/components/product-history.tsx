"use client"

import { useMemo } from "react"
import { Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useData, type Product } from "@/lib/store"
import { kindDef } from "@/lib/product-kinds"
import { formatMoney } from "@/lib/money"

const fmtDate = (d: string) => new Date(d).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })

function Info({ k, v }: { k: string; v: React.ReactNode }) {
  return v === "" || v == null ? null : <div className="flex justify-between gap-3 text-sm py-1 border-b border-border/50"><span className="text-muted-foreground">{k}</span><span className="font-medium text-right">{v}</span></div>
}

const nowMs = () => Date.now()

/** Fiche complète d'un produit : toutes ses informations, ses statistiques et l'historique de ses ventes et mouvements de stock. */
export function ProductHistory({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { sales, customers, inventory, suppliers } = useData()

  const data = useMemo(() => {
    if (!product) return null
    const lines = sales
      .flatMap((s) => s.items.filter((i) => i.productId === product.id).map((i) => ({
        saleId: s.id, date: s.date, qty: i.quantity, price: i.price, total: i.price * i.quantity,
        client: customers.find((c) => c.id === s.customerId)?.name ?? "—", payment: s.paymentMethod,
      })))
      .sort((a, b) => b.date.localeCompare(a.date))
    const units = lines.reduce((t, l) => t + l.qty, 0)
    const revenue = lines.reduce((t, l) => t + l.total, 0)
    const profit = revenue - units * product.cost_price
    const moves = inventory.filter((m) => m.productId === product.id).sort((a, b) => b.date.localeCompare(a.date))
    const since = nowMs() - 30 * 86400000
    const units30 = lines.filter((l) => new Date(l.date).getTime() >= since).reduce((t, l) => t + l.qty, 0)
    const buys = [
      ...(product.purchases ?? []).map((b) => ({ key: `p${b.id}`, date: b.date, qty: b.qty, unitCost: b.unitCost as number | undefined, supplier: suppliers.find((s) => s.id === b.supplierId)?.name ?? "", note: b.note })),
      ...moves.filter((m) => m.type === "in").map((m) => ({ key: `m${m.id}`, date: m.date, qty: m.quantity, unitCost: undefined as number | undefined, supplier: "", note: m.reason })),
    ].sort((a, b) => b.date.localeCompare(a.date))
    const bought = buys.reduce((t, b) => t + b.qty, 0)
    const boughtCost = buys.reduce((t, b) => t + b.qty * (b.unitCost ?? 0), 0)
    return { lines, units, revenue, profit, moves, units30, avg: units ? revenue / units : 0, buys, bought, boughtCost }
  }, [product, sales, customers, inventory, suppliers])

  if (!product || !data) return null
  const def = kindDef(product.kind)
  const attrs = Object.entries(product.attrs ?? {}).filter(([, v]) => v)
  const labelOf = (key: string) => def.fields.find((f) => f.key === key)?.label ?? key
  const margin = product.selling_price - product.cost_price

  const exportCsv = () => {
    const rows = [["Date", "Vente", "Quantité", "Prix unitaire", "Total", "Client", "Paiement"], ...data.lines.map((l) => [fmtDate(l.date), l.saleId, l.qty, l.price, l.total, l.client, l.payment])]
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\n")
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }))
    a.download = `historique-${product.sku || product.id}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }


  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{product.name}</DialogTitle></DialogHeader>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            ["Unités vendues", String(data.units)],
            ["Chiffre d'affaires", formatMoney(data.revenue, 0)],
            ["Bénéfice estimé", formatMoney(data.profit, 0)],
            ["Ventes (30 j)", `${data.units30} unité(s)`],
          ].map(([k, v]) => <div key={k} className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">{k}</p><p className="text-lg font-bold">{v}</p></div>)}
        </div>

        <div className="grid sm:grid-cols-2 gap-x-6">
          <div>
            <p className="font-medium mt-2 mb-1">Informations</p>
            <Info k="Type" v={`${def.icon} ${def.label}`} />
            <Info k="Catégorie" v={product.category} />
            <Info k="SKU" v={product.sku} />
            <Info k="Code-barres" v={product.barcode} />
            <Info k="Prix d'achat" v={formatMoney(product.cost_price, 0)} />
            <Info k="Prix de vente" v={formatMoney(product.selling_price, 0)} />
            <Info k="Marge unitaire" v={`${formatMoney(margin, 0)}${product.selling_price ? ` (${Math.round((margin / product.selling_price) * 100)} %)` : ""}`} />
            <Info k="Stock actuel" v={`${product.stock} (minimum ${product.min_stock})`} />
            <Info k="Valeur du stock" v={formatMoney(product.stock * product.cost_price, 0)} />
            <Info k="Statut" v={product.status} />
            <Info k="Prix de vente moyen réel" v={data.units ? formatMoney(data.avg, 0) : ""} />
            <Info k="Première / dernière vente" v={data.lines.length ? `${fmtDate(data.lines[data.lines.length - 1].date)} / ${fmtDate(data.lines[0].date)}` : ""} />
          </div>
          <div>
            <p className="font-medium mt-2 mb-1">Détails du type</p>
            {attrs.length === 0 && !product.expiry && !product.lot && !product.notes && <p className="text-sm text-muted-foreground">Aucun détail renseigné.</p>}
            {attrs.map(([k, v]) => <Info key={k} k={labelOf(k)} v={v.split(",").join(", ")} />)}
            <Info k="Date de péremption" v={product.expiry} />
            <Info k="N° de lot" v={product.lot} />
            <Info k="Étiquettes" v={product.tags.join(", ")} />
            <Info k="Notes" v={product.notes} />
          </div>
        </div>

        <div className="flex items-center justify-between mt-4">
          <p className="font-medium">Historique des ventes ({data.lines.length})</p>
          <Button size="sm" variant="outline" className="gap-1" onClick={exportCsv} disabled={data.lines.length === 0}><Download size={14} />CSV</Button>
        </div>
        {data.lines.length === 0 ? <p className="text-sm text-muted-foreground">Ce produit n&apos;a pas encore été vendu.</p> : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-xs text-muted-foreground"><tr><th className="p-2 text-left">Date</th><th className="p-2 text-right">Qté</th><th className="p-2 text-right">Prix</th><th className="p-2 text-right">Total</th><th className="p-2 text-left">Client</th><th className="p-2 text-left">Paiement</th></tr></thead>
              <tbody>
                {data.lines.map((l, i) => (
                  <tr key={i} className="border-t"><td className="p-2">{fmtDate(l.date)}</td><td className="p-2 text-right">{l.qty}</td><td className="p-2 text-right">{formatMoney(l.price, 0)}</td><td className="p-2 text-right font-medium">{formatMoney(l.total, 0)}</td><td className="p-2">{l.client}</td><td className="p-2">{l.payment}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="font-medium mt-4">Historique des achats et entrées de stock ({data.buys.length})</p>
        {data.buys.length === 0 ? <p className="text-sm text-muted-foreground">Aucun achat enregistré pour ce produit.</p> : (
          <>
            <p className="text-xs text-muted-foreground">{data.bought} unité(s) entrée(s){data.boughtCost > 0 ? ` · ${formatMoney(data.boughtCost, 0)} d'achats` : ""}</p>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-xs text-muted-foreground"><tr><th className="p-2 text-left">Date</th><th className="p-2 text-right">Qté</th><th className="p-2 text-right">Coût unitaire</th><th className="p-2 text-left">Fournisseur</th><th className="p-2 text-left">Note</th></tr></thead>
                <tbody>
                  {data.buys.map((b) => (
                    <tr key={b.key} className="border-t"><td className="p-2">{fmtDate(b.date)}</td><td className="p-2 text-right font-medium text-green-600">+{b.qty}</td><td className="p-2 text-right">{b.unitCost ? formatMoney(b.unitCost, 0) : "—"}</td><td className="p-2">{b.supplier || "—"}</td><td className="p-2 text-muted-foreground">{b.note}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <p className="font-medium mt-4">Tous les mouvements de stock ({data.moves.length})</p>
        {data.moves.length === 0 ? <p className="text-sm text-muted-foreground">Aucun mouvement enregistré.</p> : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <tbody>
                {data.moves.map((m) => (
                  <tr key={m.id} className="border-t first:border-t-0"><td className="p-2">{fmtDate(m.date)}</td><td className={`p-2 font-medium ${m.type === "in" ? "text-green-600" : "text-red-600"}`}>{m.type === "in" ? "+" : "−"}{m.quantity}</td><td className="p-2 text-muted-foreground">{m.reason}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
