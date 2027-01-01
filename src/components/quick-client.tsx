"use client"

import { useState } from "react"
import { UserPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useData, type Customer } from "@/lib/store"
import { newCardNo } from "@/lib/loyalty"
import { LoyaltyCardDialog } from "@/components/loyalty-card"

const WELCOME_POINTS = 20

/** Ajout rapide d'un client depuis la caisse (nom + téléphone) : il reçoit sa carte de fidélité et est sélectionné pour la vente. */
export function QuickClient({ onSelect }: { onSelect: (id: number) => void }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [err, setErr] = useState("")
  const [card, setCard] = useState<Customer | null>(null)

  const save = () => {
    const st = useData.getState()
    const n = name.trim()
    if (!n) { setErr("Indiquez le nom du client."); return }
    const p = phone.trim()
    const same = p ? st.customers.find((c) => c.phone.replace(/\s/g, "") === p.replace(/\s/g, "")) : undefined
    if (same) { onSelect(same.id); setOpen(false); setName(""); setPhone(""); return } // déjà client : on le sélectionne
    const c: Customer = { id: Date.now(), name: n, email: "", phone: p, address: "", notes: "", points: WELCOME_POINTS, orders: 0, lastPurchase: "", spent: 0, cardNo: newCardNo(st.customers), birthday: "", since: new Date().toISOString() }
    st.addCustomer(c)
    onSelect(c.id)
    setOpen(false); setName(""); setPhone(""); setErr("")
    setCard(c)
  }

  return (
    <>
      <Button type="button" size="icon-sm" variant="outline" title="Nouveau client" aria-label="Nouveau client" onClick={() => { setErr(""); setOpen(true) }}><UserPlus size={15} /></Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Nouveau client fidèle</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input autoFocus placeholder="Prénom et nom" value={name} onChange={(e) => setName(e.target.value)} />
            <Input placeholder="Téléphone (pour la carte WhatsApp)" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") save() }} />
            <p className="text-xs text-muted-foreground">Sa carte de fidélité est créée tout de suite, avec {WELCOME_POINTS} points de bienvenue. Il est sélectionné pour cette vente.</p>
            {err && <p className="text-sm text-destructive">{err}</p>}
            <Button className="w-full" onClick={save}>Créer et sélectionner</Button>
          </div>
        </DialogContent>
      </Dialog>
      <LoyaltyCardDialog customer={card} onClose={() => setCard(null)} />
    </>
  )
}
