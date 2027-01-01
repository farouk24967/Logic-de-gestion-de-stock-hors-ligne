"use client"

import { useMemo, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Users, Star, Search, Phone, Plus, Edit3, Trash2, CreditCard, Gift, History, Heart, UserRound, MapPin, Cake } from "lucide-react"
import { useData, type Customer } from "@/lib/store"
import { formatMoney } from "@/lib/money"
import { cardNumber, formatCardNo, newCardNo, tierOf } from "@/lib/loyalty"
import { ExportMenu } from "@/components/export-menu"
import type { ExportSpec } from "@/lib/export-table"
import { LoyaltyCardDialog } from "@/components/loyalty-card"
import { CustomerHistory } from "@/components/customer-history"

const WELCOME_POINTS = 20
const nowIso = () => new Date().toISOString()

const emptyCustomer = (id: number, cardNo: string): Customer => ({
  id, name: "", email: "", phone: "", address: "", notes: "", points: 0, orders: 0, lastPurchase: "", spent: 0, cardNo, birthday: "", since: nowIso(),
})

function Field({ label, hint, children, wide }: { label: string; hint?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`block space-y-1.5 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  )
}

export default function CustomersPage() {
  const customers = useData((s) => s.customers)
  const addCustomer = useData((s) => s.addCustomer)
  const updateCustomer = useData((s) => s.updateCustomer)
  const deleteCustomer = useData((s) => s.deleteCustomer)
  const [search, setSearch] = useState("")
  const [editing, setEditing] = useState<Customer | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [welcome, setWelcome] = useState(true)
  const [error, setError] = useState("")
  const [card, setCard] = useState<Customer | null>(null)
  const [history, setHistory] = useState<Customer | null>(null)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    const cardQuery = search.replace(/\s/g, "")
    return customers.filter((c) =>
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.includes(search) ||
      cardNumber(c).includes(cardQuery)
    )
  }, [customers, search])

  const stats = useMemo(() => {
    const now = new Date()
    const active = customers.filter((c) => { if (!c.lastPurchase) return false; const d = new Date(c.lastPurchase); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() }).length
    const gold = customers.filter((c) => ["or", "platine"].includes(tierOf(Number(c.points) || 0).id)).length
    return { active, gold, points: customers.reduce((s, c) => s + (Number(c.points) || 0), 0) }
  }, [customers])

  const openAdd = () => { setEditing(emptyCustomer(Date.now(), newCardNo(customers))); setIsNew(true); setWelcome(true); setError(""); }
  const openEdit = (c: Customer) => { setEditing({ ...c }); setIsNew(false); setError("") }

  const save = () => {
    if (!editing) return
    const name = editing.name.trim()
    if (!name) { setError("Le nom du client est obligatoire."); return }
    const phone = editing.phone.trim()
    if (phone && customers.some((c) => c.id !== editing.id && c.phone.replace(/\s/g, "") === phone.replace(/\s/g, ""))) { setError("Un client avec ce numéro de téléphone existe déjà."); return }
    const item: Customer = { ...editing, name, phone, points: editing.points + (isNew && welcome ? WELCOME_POINTS : 0) }
    if (isNew) { addCustomer(item); setCard(item) } else updateCustomer(item)
    setEditing(null)
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight">Clients</h2>
          <p className="text-muted-foreground mt-1">Vos clients fidèles, leurs achats et leurs cartes de fidélité.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ExportMenu size="default" disabled={customers.length === 0} build={(): ExportSpec => ({
            title: "Liste des clients", subtitle: `${customers.length} clients`, filename: "clients",
            columns: [{ header: "Nom", width: 26 }, { header: "Téléphone", width: 18 }, { header: "Email", width: 26 }, { header: "N° carte", width: 14 }, { header: "Niveau", width: 11 }, { header: "Points", width: 10 }, { header: "Achats", width: 9 }, { header: "Dépensé (DA)", width: 16 }],
            rows: customers.map((c) => [c.name, c.phone, c.email, formatCardNo(cardNumber(c)), tierOf(c.points ?? 0).label, c.points ?? 0, c.orders ?? 0, c.spent ?? 0]),
          })} />
          <Button onClick={openAdd} className="gap-2"><Plus size={16} />Nouveau client</Button>
        </div>
      </div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {[
          { t: "Clients", v: customers.length.toLocaleString("fr-FR"), s: `${stats.active} actifs ce mois`, i: <Users size={18} /> },
          { t: "Clients Or et Platine", v: String(stats.gold), s: "Vos meilleurs clients", i: <Heart size={18} /> },
          { t: "Points en circulation", v: stats.points.toLocaleString("fr-FR"), s: "1 point = 100 DA d'achats", i: <Star size={18} /> },
          { t: "Total encaissé", v: formatMoney(customers.reduce((s, c) => s + c.spent, 0), 0), s: "Achats des clients enregistrés", i: <Gift size={18} /> },
        ].map((m) => (
          <Card key={m.t} className="bg-card/60 border-border/50"><CardContent className="p-4">
            <div className="flex items-center justify-between text-muted-foreground"><span className="text-xs font-medium uppercase tracking-wide">{m.t}</span>{m.i}</div>
            <p className="text-2xl font-bold mt-2 truncate">{m.v}</p><p className="text-xs text-muted-foreground mt-1">{m.s}</p>
          </CardContent></Card>
        ))}
      </div>

      <Card className="bg-card/60 border-border/50">
        <div className="p-4 border-b border-border/50">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input type="text" placeholder="Nom, téléphone ou n° de carte…" value={search} onChange={(e) => setSearch(e.target.value)} className="w-full h-9 pl-9 pr-3 text-sm rounded-md border bg-background/50 focus:outline-none focus:ring-1 focus:ring-primary" />
          </div>
        </div>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <p className="px-6 py-10 text-center text-muted-foreground">{customers.length === 0 ? "Aucun client pour l'instant. Créez le premier : il recevra sa carte de fidélité." : "Aucun résultat."}</p>
          ) : (
            <div className="overflow-x-auto"><table className="w-full text-sm text-left">
              <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><tr>
                <th className="px-5 py-3 font-medium">Client</th><th className="px-5 py-3 font-medium hidden md:table-cell">Contact</th>
                <th className="px-5 py-3 font-medium">Niveau</th><th className="px-5 py-3 font-medium text-right">Points</th>
                <th className="px-5 py-3 font-medium text-right hidden sm:table-cell">Achats</th><th className="px-5 py-3 font-medium text-right hidden sm:table-cell">Dépensé</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th></tr></thead>
              <tbody className="divide-y divide-border/50">
                {filtered.map((c) => {
                  const points = Number(c.points) || 0
                  const t = tierOf(points)
                  return (
                    <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-3.5">
                        <button className="flex items-center gap-3 text-left" onClick={() => setHistory(c)}>
                          <span className="h-9 w-9 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0" style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }}>{c.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}</span>
                          <span className="min-w-0"><span className="block font-medium truncate">{c.name}</span><span className="block text-xs text-muted-foreground font-mono">{formatCardNo(cardNumber(c))}</span></span>
                        </button>
                      </td>
                      <td className="px-5 py-3.5 text-muted-foreground hidden md:table-cell">{c.phone ? <span className="inline-flex items-center gap-1.5"><Phone className="h-3 w-3" />{c.phone}</span> : "—"}</td>
                      <td className="px-5 py-3.5"><span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold text-white" style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }}>{t.label}</span></td>
                      <td className="px-5 py-3.5 text-right font-semibold tabular-nums">{points.toLocaleString("fr-FR")}</td>
                      <td className="px-5 py-3.5 text-right tabular-nums hidden sm:table-cell">{c.orders}</td>
                      <td className="px-5 py-3.5 text-right font-semibold tabular-nums hidden sm:table-cell">{formatMoney(c.spent, 0)}</td>
                      <td className="px-5 py-3.5"><div className="flex items-center justify-end gap-0.5">
                        <Button variant="ghost" size="icon-sm" title="Historique des achats" aria-label="Historique" onClick={() => setHistory(c)}><History size={15} /></Button>
                        <Button variant="ghost" size="icon-sm" title="Carte de fidélité" aria-label="Carte de fidélité" onClick={() => setCard(c)}><CreditCard size={15} /></Button>
                        <Button variant="ghost" size="icon-sm" title="Modifier" aria-label="Modifier" onClick={() => openEdit(c)}><Edit3 size={15} /></Button>
                        <Button variant="ghost" size="icon-sm" title="Supprimer" aria-label="Supprimer" onClick={() => { if (confirm(`Supprimer ${c.name} ?`)) deleteCustomer(c.id) }}><Trash2 size={15} /></Button>
                      </div></td>
                    </tr>
                  )
                })}
              </tbody>
            </table></div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!editing} onOpenChange={(o) => { if (!o) setEditing(null) }}>
        <DialogContent className="sm:max-w-xl max-h-[92vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{isNew ? "Accueillir un nouveau client" : "Modifier le client"}</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-5">
              {isNew && <p className="text-sm rounded-lg bg-primary/10 text-primary px-3 py-2.5">Chaque client mérite une belle attention : sa carte de fidélité sera créée tout de suite, prête à être remise ou envoyée.</p>}
              <section className="space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-semibold"><UserRound size={16} />Identité</h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  <Field label="Nom complet *" wide><Input autoFocus value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="Prénom et nom" /></Field>
                  <Field label="Téléphone" hint="Pour envoyer la carte par WhatsApp"><Input value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} placeholder="05 55 12 34 56" inputMode="tel" /></Field>
                  <Field label="Email"><Input value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} placeholder="nom@exemple.com" type="email" /></Field>
                  <Field label="Ville / adresse" wide><div className="relative"><MapPin className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-9" value={editing.address} onChange={(e) => setEditing({ ...editing, address: e.target.value })} /></div></Field>
                </div>
              </section>
              <section className="space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-semibold"><Heart size={16} />Pour mieux le connaître</h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  <Field label="Date de naissance" hint="Pour lui souhaiter son anniversaire"><div className="relative"><Cake className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-9" type="date" value={editing.birthday ?? ""} onChange={(e) => setEditing({ ...editing, birthday: e.target.value })} /></div></Field>
                  <Field label="Préférences et notes" wide><Input value={editing.notes} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} placeholder="Ses goûts, sa taille, ce qu'il aime…" /></Field>
                </div>
              </section>
              <section className="space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-semibold"><CreditCard size={16} />Carte de fidélité</h3>
                <div className="rounded-lg border p-3 text-sm flex flex-wrap items-center justify-between gap-2">
                  <span>N° de carte : <strong className="font-mono">{formatCardNo(cardNumber(editing))}</strong></span>
                  <span className="text-muted-foreground">Niveau : {tierOf(editing.points).label}</span>
                </div>
                {isNew ? (
                  <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={welcome} onChange={(e) => setWelcome(e.target.checked)} /><span>Offrir <strong>{WELCOME_POINTS} points de bienvenue</strong> pour son premier pas dans la famille.</span></label>
                ) : (
                  <Field label="Points de fidélité" hint="Ajustement manuel (geste commercial, correction)"><Input type="number" min={0} value={editing.points} onChange={(e) => setEditing({ ...editing, points: Math.max(0, +e.target.value) })} /></Field>
                )}
              </section>
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
          )}
          <DialogFooter showCloseButton><Button onClick={save}>{isNew ? "Créer le client et sa carte" : "Enregistrer"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <LoyaltyCardDialog customer={card} onClose={() => setCard(null)} />
      <CustomerHistory customer={history} onClose={() => setHistory(null)} onCard={(c) => { setHistory(null); setCard(c) }} />
    </div>
  )
}
