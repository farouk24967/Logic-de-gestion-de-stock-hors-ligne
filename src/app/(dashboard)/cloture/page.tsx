"use client"

import { useEffect, useMemo, useState } from "react"
import { ClipboardCheck, Printer, Lock, Unlock, Copy } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/lib/store"
import { loadShop, loadModule, saveModule, formatMoney, type ShopSnapshot } from "@/lib/modules-data"
import { summarizeDay, dayKey, addDays, resumeAutomatique } from "@/lib/jours"
import { loadJournal } from "@/lib/journal"


type Closing = {
  id: number; day: string; closedAt: string; closedBy: string; note: string
  reopenedAt?: string; reopenedBy?: string
}
type CalEvent = { id: number; title: string; date: string; reminderDays: number; checklist: { done: boolean }[] }

const pct = (a: number, b: number) => (b === 0 ? null : Math.round(((a - b) / Math.abs(b)) * 100))
const card = "bg-card/50"

export default function CloturePage() {
  const user = useAuth((s) => s.user)
  const [shop, setShop] = useState<ShopSnapshot>({ sales: [], products: [], inventory: [], deletedItems: [] })
  const [closings, setClosings] = useState<Closing[]>([])
  const [events, setEvents] = useState<CalEvent[]>([])
  const [urgentCount, setUrgentCount] = useState(0)
  const [day, setDay] = useState(dayKey(new Date()))
  const [note, setNote] = useState("")
  const [msg, setMsg] = useState("")

  useEffect(() => {
    if (!user) return
    loadShop(user.id).then(setShop)
    loadModule<Closing[]>(user.id, "closings", []).then(setClosings)
    loadModule<{ events: CalEvent[] }>(user.id, "calendar", { events: [] }).then((c) => setEvents(c.events))
    loadJournal(user.id).then((j) => setUrgentCount(j.filter((e) => e.priority === "urgent" && e.category === "probleme").length))
  }, [user])

  const today = useMemo(() => summarizeDay(day, shop), [day, shop])
  const previous = useMemo(() => summarizeDay(addDays(day, -1), shop), [day, shop])
  const dayClosings = closings.filter((c) => c.day === day).sort((a, b) => a.closedAt.localeCompare(b.closedAt))
  const last = dayClosings[dayClosings.length - 1]
  const isClosed = !!last && !last.reopenedAt
  const canReopen = !user?.role || user.role !== "vendeur"

  const tasks = useMemo(() => {
    const list: string[] = []
    if (today.outOfStock.length) list.push(`Réapprovisionner ${today.outOfStock.length} produit(s) en rupture`)
    if (today.lowStock.length) list.push(`Vérifier ${today.lowStock.length} produit(s) en stock faible`)
    if (urgentCount) list.push(`${urgentCount} problème(s) urgent(s) signalé(s) dans le journal`)
    const start = Date.parse(day + "T00:00:00")
    for (const e of events) {
      const days = (Date.parse(e.date + "T00:00:00") - start) / 86400000
      if (days >= 0 && days <= e.reminderDays && e.checklist.some((c) => !c.done)) {
        list.push(`« ${e.title} » dans ${Math.round(days)} jour(s) : checklist incomplète`)
      }
    }
    return list
  }, [today, urgentCount, events, day])

  const diff = (a: number, b: number) => {
    const p = pct(a, b)
    return p === null ? "pas de comparaison" : `${p >= 0 ? "+" : ""}${p} % par rapport à la veille`
  }

  const closeDay = async () => {
    if (!user) return
    const next: Closing = {
      id: Date.now(), day, closedAt: new Date().toISOString(), closedBy: user.username, note: note.trim(),
    }
    const updated = [...closings, next]
    await saveModule(user.id, "closings", updated)
    setClosings(updated); setNote("")
    setMsg("Journée clôturée. Elle reste modifiable : vous pouvez la rouvrir à tout moment.")
  }

  const reopen = async () => {
    if (!last || !user || !canReopen) return
    if (!confirm("Rouvrir cette journée ? L'historique de clôture est conservé.")) return
    const updated = closings.map((c) =>
      c.id === last.id ? { ...c, reopenedAt: new Date().toISOString(), reopenedBy: user.username } : c
    )
    await saveModule(user.id, "closings", updated)
    setClosings(updated)
    setMsg("Journée rouverte. Vous pouvez la clôturer à nouveau.")
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2"><ClipboardCheck /> Clôture de journée</h2>
          <p className="text-muted-foreground mt-1">Récapitulatif à partir des ventes, des produits et des mouvements de stock enregistrés.</p>
        </div>
        <div className="flex items-center gap-2">
          <input type="date" className="h-10 rounded-md border bg-background px-3 text-sm" value={day} onChange={(e) => e.target.value && setDay(e.target.value)} />
          {isClosed ? <span className="text-sm px-3 py-1 rounded-full bg-green-100 text-green-800">Journée clôturée</span> : <span className="text-sm px-3 py-1 rounded-full bg-muted">Journée ouverte</span>}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className={card}><CardContent className="pt-6"><p className="text-sm text-muted-foreground">Ventes</p><p className="text-2xl font-bold">{today.salesCount}</p><p className="text-xs text-muted-foreground">{diff(today.salesCount, previous.salesCount)}</p></CardContent></Card>
        <Card className={card}><CardContent className="pt-6"><p className="text-sm text-muted-foreground">Chiffre d&apos;affaires</p><p className="text-2xl font-bold">{formatMoney(today.revenue)}</p><p className="text-xs text-muted-foreground">{diff(today.revenue, previous.revenue)}</p></CardContent></Card>
        <Card className={card}><CardContent className="pt-6"><p className="text-sm text-muted-foreground">Bénéfice estimé</p><p className="text-2xl font-bold">{formatMoney(today.estimatedProfit)}</p><p className="text-xs text-muted-foreground">CA − coût d&apos;achat des articles vendus</p></CardContent></Card>
        <Card className={card}><CardContent className="pt-6"><p className="text-sm text-muted-foreground">Articles vendus</p><p className="text-2xl font-bold">{today.itemsSold}</p><p className="text-xs text-muted-foreground">Achats du jour : {formatMoney(today.purchases)}</p></CardContent></Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className={card}>
          <CardHeader><CardTitle className="text-base">Contrôle et anomalies</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>Ruptures de stock : <b>{today.outOfStock.length}</b> · Stock faible : <b>{today.lowStock.length}</b></p>
            <p>Ventes supprimées ce jour : <b>{today.deletedSales}</b></p>
            {today.warnings.length === 0 ? <p className="text-green-700">Aucune anomalie détectée.</p> : (
              <ul className="list-disc pl-5 space-y-1 text-amber-700">{today.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
            )}
            <p className="text-xs text-muted-foreground pt-2">
              Limites : le bénéfice utilise le prix d&apos;achat actuel des produits. Les charges (dépenses, salaires) ne sont pas déduites.
              Les commandes en attente ne sont pas suivies dans cette version.
            </p>
          </CardContent>
        </Card>

        <Card className={card}>
          <CardHeader><CardTitle className="text-base">Tâches restant à faire</CardTitle></CardHeader>
          <CardContent className="text-sm">
            {tasks.length === 0 ? <p className="text-green-700">Rien en attente.</p> : (
              <ul className="list-disc pl-5 space-y-1">{tasks.map((t, i) => <li key={i}>{t}</li>)}</ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className={card}>
        <CardHeader><CardTitle className="text-base">Récapitulatif de la journée (automatique)</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <textarea readOnly className="w-full rounded-md border bg-background px-3 py-2 text-sm min-h-40" value={resumeAutomatique(today, tasks)} />
          <Button variant="outline" className="gap-2" onClick={() => navigator.clipboard?.writeText(resumeAutomatique(today, tasks))}><Copy size={16} /> Copier le récapitulatif</Button>
          <p className="text-xs text-muted-foreground">Ce texte est calculé à partir de vos données, sans Internet ni IA.</p>
        </CardContent>
      </Card>

      <Card className={card}>
        <CardHeader><CardTitle className="text-base">Fin de journée</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {!isClosed && (
            <>
              <div>
                <label className="text-sm font-medium">Note de fin de journée</label>
                <textarea className="w-full rounded-md border bg-background px-3 py-2 text-sm min-h-20" value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
              <Button className="gap-2" disabled={!user} onClick={closeDay}><Lock size={16} /> Marquer la journée comme clôturée</Button>
            </>
          )}
          {isClosed && last && (
            <div className="text-sm space-y-2">
              <p>Clôturée par <b>{last.closedBy}</b> le {new Date(last.closedAt).toLocaleString("fr-FR")}.</p>
              {last.note && <p className="italic">« {last.note} »</p>}
              {canReopen && <Button variant="outline" className="gap-2" onClick={reopen}><Unlock size={16} /> Rouvrir la journée</Button>}
            </div>
          )}
          <Button variant="outline" className="gap-2" onClick={() => window.print()}><Printer size={16} /> Rapport imprimable (PDF)</Button>
          {msg && <p className="text-sm">{msg}</p>}
          <p className="text-xs text-muted-foreground">Pour un PDF : cliquez sur « Rapport imprimable », puis choisissez « Enregistrer au format PDF ».</p>
        </CardContent>
      </Card>

      <div className="hidden print:block text-black">
        <h1 className="text-xl font-bold">Rapport de fin de journée — {new Date(day + "T12:00:00").toLocaleDateString("fr-FR")}</h1>
        <p>Ventes : {today.salesCount} · Chiffre d&apos;affaires : {formatMoney(today.revenue)} · Bénéfice estimé : {formatMoney(today.estimatedProfit)} · Articles vendus : {today.itemsSold}</p>
        <p>Ruptures : {today.outOfStock.length} · Stock faible : {today.lowStock.length}</p>
        {today.warnings.map((w, i) => <p key={i}>- {w}</p>)}
        {last?.note && <p>Note : {last.note}</p>}
      </div>
    </div>
  )
}
