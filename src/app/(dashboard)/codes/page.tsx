"use client"

import { useMemo, useState } from "react"
import { Eye, EyeOff, Trash2, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useAuth, useData, type DigitalCode } from "@/lib/store"
import { formatMoney } from "@/lib/money"

const nowMs = () => Date.now() // appelé dans des clics, jamais pendant le rendu
const today = () => new Date().toISOString().slice(0, 10)
const mask = (c: string) => (c.length <= 4 ? "••••" : "•".repeat(Math.min(10, c.length - 4)) + c.slice(-4))
const expired = (c: DigitalCode) => c.status !== "vendu" && !!c.expiry && c.expiry < today()

export default function CodesPage() {
  const { codes, products, addCode, updateCode, deleteCode, addSale, updateProductStock, addInventoryMovement } = useData()
  const { user } = useAuth()
  const isOwner = (user?.role ?? "proprietaire") === "proprietaire"
  const digital = products.filter((p) => p.kind === "numerique")
  const [productId, setProductId] = useState("")
  const [text, setText] = useState("")
  const [expiry, setExpiry] = useState("")
  const [client, setClient] = useState("")
  const [msg, setMsg] = useState("")
  const [filter, setFilter] = useState("")
  const [shown, setShown] = useState<Set<number>>(new Set())

  const stats = useMemo(() => digital.map((p) => {
    const mine = codes.filter((c) => c.productId === p.id)
    return { p, dispo: mine.filter((c) => c.status === "disponible" && !expired(c)).length, vendu: mine.filter((c) => c.status === "vendu").length, reserve: mine.filter((c) => c.status === "réservé").length, exp: mine.filter(expired).length }
  }), [digital, codes])

  const add = () => {
    const p = products.find((x) => String(x.id) === productId)
    if (!p) return setMsg("Choisissez d'abord le produit numérique.")
    const have = new Set(codes.filter((c) => c.productId === p.id).map((c) => c.code.trim().toLowerCase()))
    let added = 0, dup = 0
    const base = nowMs()
    for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
      const [code, exp] = line.split(";").map((x) => x.trim())
      if (!code) continue
      if (have.has(code.toLowerCase())) { dup++; continue }
      have.add(code.toLowerCase())
      addCode({ id: base + added, productId: p.id, productName: p.name, code, status: "disponible", expiry: exp || expiry || undefined, history: [{ date: new Date().toISOString(), action: "Ajouté au stock" }] })
      added++
    }
    if (added) updateProductStock(p.id, added)
    setText("")
    setMsg(`${added} code(s) ajouté(s)${dup ? `, ${dup} doublon(s) ignoré(s)` : ""}.`)
  }

  // Les actions relisent l'état courant : un code déjà vendu ne peut jamais être revendu
  const fresh = (id: number) => useData.getState().codes.find((c) => c.id === id)
  const log = (c: DigitalCode, status: DigitalCode["status"], action: string, extra: Partial<DigitalCode> = {}) =>
    updateCode({ ...c, ...extra, status, history: [...c.history, { date: new Date().toISOString(), action }] })

  const reserve = (id: number) => {
    const c = fresh(id)
    if (!c || c.status !== "disponible" || expired(c)) return setMsg("Ce code n'est plus disponible.")
    log(c, "réservé", `Réservé pour ${client || "un client"}`, { client })
  }
  const release = (id: number) => { const c = fresh(id); if (c && c.status === "réservé") log(c, "disponible", "Réservation annulée", { client: undefined }) }
  const sell = (id: number) => {
    const c = fresh(id)
    if (!c || c.status === "vendu" || expired(c)) return setMsg("Ce code est déjà vendu ou expiré : vente refusée.")
    const p = products.find((x) => x.id === c.productId)
    const price = p?.selling_price ?? 0
    const date = new Date().toISOString()
    addSale({ id: nowMs(), items: [{ productId: c.productId, name: c.productName, price, quantity: 1 }], total: price, discount: 0, paymentMethod: "Espèces", date })
    updateProductStock(c.productId, -1)
    addInventoryMovement({ id: nowMs() + 1, productId: c.productId, productName: c.productName, type: "out", quantity: 1, date, reason: "Vente d'un code numérique" })
    log(c, "vendu", `Vendu à ${client || c.client || "un client"} (${formatMoney(price, 0)})`, { client: client || c.client, soldAt: date })
    setMsg("Code vendu et livré. Affichez-le pour le communiquer au client.")
    setShown((s) => new Set(s).add(id))
  }
  const sellNext = (pid: number) => {
    const c = codes.find((x) => x.productId === pid && x.status === "disponible" && !expired(x))
    if (!c) return setMsg("Aucun code disponible pour ce produit.")
    sell(c.id)
  }

  const list = codes.filter((c) => !filter || (filter === "expiré" ? expired(c) : c.status === filter && !expired(c))).sort((a, b) => b.id - a.id)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Codes et licences</h2>
        <p className="text-muted-foreground mt-1">Chaque code est vendu une seule fois. Créez d&apos;abord le produit (type « Produit numérique »), puis ajoutez ses codes.</p>
      </div>

      {digital.length === 0 && <Card className="bg-card/50"><CardContent className="py-6 text-sm text-muted-foreground">Aucun produit numérique pour le moment : dans Produits, créez un produit de type « Produit numérique ».</CardContent></Card>}

      {stats.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {stats.map(({ p, dispo, vendu, reserve: r, exp }) => (
            <Card key={p.id} className="bg-card/50"><CardContent className="p-4 space-y-2">
              <p className="font-semibold truncate">{p.name}</p>
              <p className="text-xs text-muted-foreground">{dispo} disponible(s) · {r} réservé(s) · {vendu} vendu(s){exp ? ` · ${exp} expiré(s)` : ""}</p>
              <Button size="sm" className="w-full" onClick={() => sellNext(p.id)} disabled={dispo === 0}>Vendre le prochain code ({formatMoney(p.selling_price, 0)})</Button>
            </CardContent></Card>
          ))}
        </div>
      )}

      {isOwner && digital.length > 0 && (
        <Card className="bg-card/50"><CardContent className="p-4 space-y-3">
          <p className="font-medium">Ajouter des codes</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <select value={productId} onChange={(e) => setProductId(e.target.value)} className="h-9 px-3 text-sm rounded-md border bg-background/50">
              <option value="">Produit…</option>
              {digital.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <Input type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} title="Date de validité (facultatif)" />
          </div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder={"Un code par ligne\nCODE-1234\nCODE-5678;2027-12-31 (avec sa propre date de validité)"}
            className="w-full px-3 py-2 text-sm rounded-md border bg-background/50 font-mono" />
          <Button className="gap-2" onClick={add}><Plus size={16} />Ajouter</Button>
        </CardContent></Card>
      )}

      <div className="flex gap-2 flex-wrap items-center">
        {["", "disponible", "réservé", "vendu", "expiré"].map((s) => <Button key={s || "all"} size="sm" variant={filter === s ? "default" : "outline"} onClick={() => setFilter(s)}>{s || "Tous"}</Button>)}
        <Input className="w-48 ml-auto" placeholder="Client (pour réserver / vendre)" value={client} onChange={(e) => setClient(e.target.value)} />
      </div>
      {msg && <p className="text-sm text-primary">{msg}</p>}

      {list.length === 0 ? (
        <Card className="bg-card/50"><CardContent className="py-8 text-center text-muted-foreground">Aucun code.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {list.map((c) => {
            const st = expired(c) ? "expiré" : c.status
            const open = isOwner && shown.has(c.id)
            return (
              <Card key={c.id} className="bg-card/50"><CardContent className="p-3 flex items-center gap-3 flex-wrap">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{c.productName}</p>
                  <p className="font-mono text-sm">{open ? c.code : mask(c.code)}</p>
                  <p className="text-xs text-muted-foreground">{[c.expiry && `valide jusqu'au ${c.expiry}`, c.client && `client : ${c.client}`, c.history[c.history.length - 1]?.action].filter(Boolean).join(" · ")}</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${st === "disponible" ? "bg-green-100 text-green-700" : st === "vendu" ? "bg-slate-100 text-slate-600" : st === "réservé" ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"}`}>{st}</span>
                <div className="flex gap-1">
                  {isOwner && <Button variant="ghost" size="icon-sm" title="Afficher / masquer" onClick={() => setShown((s) => { const n = new Set(s); if (n.has(c.id)) n.delete(c.id); else n.add(c.id); return n })}>{open ? <EyeOff size={14} /> : <Eye size={14} />}</Button>}
                  {st === "disponible" && <Button size="sm" variant="outline" onClick={() => reserve(c.id)}>Réserver</Button>}
                  {st === "réservé" && <Button size="sm" variant="outline" onClick={() => release(c.id)}>Libérer</Button>}
                  {(st === "disponible" || st === "réservé") && <Button size="sm" onClick={() => sell(c.id)}>Vendre</Button>}
                  {isOwner && st !== "vendu" && <Button variant="ghost" size="icon-sm" onClick={() => { if (confirm("Supprimer ce code ?")) { deleteCode(c.id); if (c.status !== "vendu") updateProductStock(c.productId, -1) } }}><Trash2 size={14} /></Button>}
                </div>
              </CardContent></Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
