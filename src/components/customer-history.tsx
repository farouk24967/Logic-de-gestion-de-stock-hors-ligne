"use client"

import { useMemo, useState } from "react"
import { CreditCard, Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ExportMenu } from "@/components/export-menu"
import type { ExportSpec } from "@/lib/export-table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useData, type Customer } from "@/lib/store"
import { formatMoney } from "@/lib/money"
import { nextTier, tierOf, cardNumber, formatCardNo } from "@/lib/loyalty"

const fmtDate = (d: string) => { const x = new Date(d); return Number.isNaN(x.getTime()) ? d : x.toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) }

/** Fiche client : profil de fidélité, tous ses achats ligne par ligne, produits préférés et crédit. */
export function CustomerHistory({ customer, onClose, onCard }: { customer: Customer | null; onClose: () => void; onCard: (c: Customer) => void }) {
  const sales = useData((s) => s.sales)
  const [open, setOpen] = useState<number | null>(null)

  const d = useMemo(() => {
    if (!customer) return null
    const mine = sales.filter((s) => s.customerId === customer.id).sort((a, b) => b.date.localeCompare(a.date))
    const total = mine.reduce((t, s) => t + s.total, 0)
    const fav = new Map<string, { name: string; qty: number; total: number }>()
    for (const s of mine) for (const i of s.items) {
      const e = fav.get(String(i.productId)) ?? { name: i.name, qty: 0, total: 0 }
      e.qty += i.quantity; e.total += i.price * i.quantity; fav.set(String(i.productId), e)
    }
    return { mine, total, fav: [...fav.values()].sort((a, b) => b.qty - a.qty).slice(0, 5), avg: mine.length ? total / mine.length : 0 }
  }, [customer, sales])

  if (!customer || !d) return null
  const points = Number(customer.points) || 0
  const tier = tierOf(points)
  const nxt = nextTier(points)
  const ledger = [...(customer.ledger ?? [])].sort((a, b) => b.date.localeCompare(a.date))

  const spec = (): ExportSpec => ({
    title: `Achats de ${customer.name}`, subtitle: `Carte ${formatCardNo(cardNumber(customer))}`, filename: `achats-${customer.name}`,
    columns: [{ header: "Date", width: 20 }, { header: "Vente", width: 9 }, { header: "Produit", width: 34 }, { header: "Qté", width: 7 }, { header: "Prix", width: 13 }, { header: "Total", width: 14 }, { header: "Paiement", width: 12 }],
    rows: d.mine.flatMap((s) => s.items.map((i) => [fmtDate(s.date), s.id, i.name, i.quantity, i.price, i.price * i.quantity, s.paymentMethod])),
    totals: ["Total", "", "", "", "", d.total, ""],
  })

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Fiche client</DialogTitle></DialogHeader>
        <div className="flex flex-wrap items-center gap-4 rounded-xl p-4 text-white" style={{ background: `linear-gradient(135deg, ${tier.from}, ${tier.to})` }}>
          <div className="h-14 w-14 rounded-full bg-white/20 flex items-center justify-center text-xl font-bold">{customer.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}</div>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-bold truncate">{customer.name}</p>
            <p className="text-sm opacity-90">{[customer.phone, customer.email].filter(Boolean).join(" · ") || "Pas de contact"}</p>
            <p className="text-xs opacity-80 font-mono">Carte {formatCardNo(cardNumber(customer))}</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold">★ {tier.label}</p>
            <p className="text-2xl font-bold">{points.toLocaleString("fr-FR")} pts</p>
            {nxt && <p className="text-xs opacity-90">Encore {nxt.missing.toLocaleString("fr-FR")} pts pour {nxt.tier.label}</p>}
          </div>
        </div>
        <div className="flex gap-2"><Button size="sm" variant="outline" className="gap-1" onClick={() => onCard(customer)}><CreditCard size={14} />Carte de fidélité</Button>
          <ExportMenu build={spec} label="Exporter les achats" disabled={d.mine.length === 0} /></div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[["Total dépensé", formatMoney(d.total || customer.spent, 0)], ["Achats", String(d.mine.length || customer.orders)], ["Panier moyen", formatMoney(d.avg, 0)], ["Dernier achat", d.mine[0] ? fmtDate(d.mine[0].date).slice(0, 10) : customer.lastPurchase || "—"]]
            .map(([k, v]) => <div key={k} className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">{k}</p><p className="text-lg font-bold">{v}</p></div>)}
        </div>
        {(customer.balance ?? 0) !== 0 && <p className="text-sm rounded-lg border border-amber-500/40 bg-amber-500/10 p-3">Crédit en cours : ce client doit <strong>{formatMoney(customer.balance ?? 0, 0)}</strong>.</p>}

        {d.fav.length > 0 && (<>
          <p className="font-medium">Produits préférés</p>
          <div className="flex flex-wrap gap-2">{d.fav.map((f) => <span key={f.name} className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm"><Star size={12} className="text-amber-500" />{f.name} <span className="text-muted-foreground">×{f.qty}</span></span>)}</div>
        </>)}

        <p className="font-medium">Historique des achats ({d.mine.length})</p>
        {d.mine.length === 0 ? <p className="text-sm text-muted-foreground">Aucun achat enregistré pour ce client. Sélectionnez-le à la caisse pour que ses achats apparaissent ici.</p> : (
          <div className="rounded-lg border divide-y">
            {d.mine.map((s) => (
              <div key={s.id}>
                <button className="w-full grid grid-cols-[1fr_auto] gap-2 items-center p-3 text-left text-sm hover:bg-muted/40" onClick={() => setOpen(open === s.id ? null : s.id)}>
                  <span><span className="font-medium">{fmtDate(s.date)}</span><span className="text-muted-foreground"> · {s.items.reduce((n, i) => n + i.quantity, 0)} article(s) · {s.paymentMethod}</span></span>
                  <span className="font-semibold">{formatMoney(s.total, 0)}</span>
                </button>
                {open === s.id && (
                  <ul className="px-4 pb-3 text-sm text-muted-foreground space-y-0.5">
                    {s.items.map((i, k) => <li key={k} className="flex justify-between"><span>{i.quantity} × {i.name}</span><span>{formatMoney(i.price * i.quantity, 0)}</span></li>)}
                    {s.discount > 0 && <li className="flex justify-between"><span>Remise</span><span>−{formatMoney(s.discount, 0)}</span></li>}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}

        {ledger.length > 0 && (<>
          <p className="font-medium">Crédit et paiements ({ledger.length})</p>
          <div className="rounded-lg border divide-y text-sm">
            {ledger.map((l) => <div key={l.id} className="flex justify-between p-2.5"><span>{fmtDate(l.date)} <span className="text-muted-foreground">· {l.note}</span></span><span className={l.amount > 0 ? "text-red-600 font-medium" : "text-green-600 font-medium"}>{l.amount > 0 ? "+" : ""}{formatMoney(l.amount, 0)}</span></div>)}
          </div>
        </>)}
      </DialogContent>
    </Dialog>
  )
}
