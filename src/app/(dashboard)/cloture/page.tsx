"use client"

import { useMemo, useState } from "react"
import { ClipboardCheck, Printer, Download, Lock, Unlock } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useAuth, useData, commitData } from "@/lib/store"
import { summarizeDay, dayKey, addDays } from "@/lib/jours"
import { exportBackup } from "@/lib/backup"
import { formatMoney } from "@/lib/money"

const pct = (a: number, b: number) => (b === 0 ? null : Math.round(((a - b) / Math.abs(b)) * 100))

export default function CloturePage() {
  const user = useAuth((s) => s.user)
  const data = useData()
  const [day, setDay] = useState(dayKey(new Date()))
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState("")

  const today = useMemo(() => summarizeDay(day, data), [day, data])
  const previous = useMemo(() => summarizeDay(addDays(day, -1), data), [day, data])
  const closings = useMemo(() => data.closings.filter((c) => c.day === day).sort((a, b) => a.closedAt.localeCompare(b.closedAt)), [data.closings, day])
  const last = closings[closings.length - 1]
  const isClosed = !!last && !last.reopenedAt
  const canReopen = !user?.role || user.role !== "vendeur"

  // Tâches restant à faire : rupture, stock faible, journal urgent, rappels de calendrier
  const openTasks = useMemo(() => {
    const tasks: string[] = []
    if (today.outOfStock.length) tasks.push(`Réapprovisionner ${today.outOfStock.length} produit(s) en rupture`)
    if (today.lowStock.length) tasks.push(`Vérifier ${today.lowStock.length} produit(s) en stock faible`)
    const urgent = data.journal.filter((e) => e.priority === "urgent" && e.category === "probleme")
    if (urgent.length) tasks.push(`${urgent.length} problème(s) urgent(s) signalé(s) dans le journal`)
    const soon = Date.parse(day + "T00:00:00")
    for (const e of data.calendarEvents) {
      const start = Date.parse(e.date + "T00:00:00")
      const days = (start - soon) / 86400000
      if (days >= 0 && days <= e.reminderDays && e.checklist.some((c) => !c.done)) tasks.push(`« ${e.title} » dans ${Math.round(days)} jour(s) : checklist incomplète`)
    }
    return tasks
  }, [today, data.journal, data.calendarEvents, day])

  const closeDay = async () => {
    if (!user) return
    setBusy(true); setMsg("")
    try {
      await commitData((d) => {
        d.closings.push({
          id: Date.now(), day, closedAt: new Date().toISOString(), closedBy: user.username, note: note.trim(),
          snapshot: {
            salesCount: today.salesCount, revenue: today.revenue, itemsSold: today.itemsSold,
            purchases: today.purchases, estimatedProfit: today.estimatedProfit, warnings: today.warnings,
          },
          _updatedAt: Date.now(),
        })
      })
      setNote(""); setMsg("Journée clôturée. Elle reste modifiable : vous pouvez la rouvrir à tout moment.")
    } catch { setMsg("Erreur pendant la clôture.") }
    setBusy(false)
  }

  const reopen = async () => {
    if (!last || !user || !canReopen) return
    if (!confirm("Rouvrir cette journée ? L'historique de clôture est conservé.")) return
    await commitData((d) => {
      const c = d.closings.find((x) => x.id === last.id)
      if (c) { c.reopenedAt = new Date().toISOString(); c.reopenedBy = user.username; c._updatedAt = Date.now() }
    })
    setMsg("Journée rouverte. Vous pouvez la clôturer à nouveau.")
  }

  const backup = async () => {
    if (!user) return
    try { setMsg(`Sauvegarde créée : ${await exportBackup(user.username)}`) } catch { setMsg("Sauvegarde impossible.") }
  }

  const diff = (a: number, b: number) => {
    const p = pct(a, b)
    if (p === null) return "pas de comparaison"
    return `${p >= 0 ? "+" : ""}${p} % par rapport à la veille`
  }

  const card = "bg-card/50"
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
              Limites du calcul : le bénéfice utilise le prix d&apos;achat actuel des produits (l&apos;historique des prix n&apos;est pas conservé).
              Les charges (dépenses, salaires) ne sont pas déduites. Les commandes en attente ne sont pas suivies dans cette version.
            </p>
          </CardContent>
        </Card>

        <Card className={card}>
          <CardHeader><CardTitle className="text-base">Tâches restant à faire</CardTitle></CardHeader>
          <CardContent className="text-sm">
            {openTasks.length === 0 ? <p className="text-green-700">Rien en attente.</p> : (
              <ul className="list-disc pl-5 space-y-1">{openTasks.map((t, i) => <li key={i}>{t}</li>)}</ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className={card}>
        <CardHeader><CardTitle className="text-base">Fin de journée</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {!isClosed && (
            <>
              <div>
                <label className="text-sm font-medium">Note de fin de journée</label>
                <textarea className="w-full rounded-md border bg-background px-3 py-2 text-sm min-h-20" value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
              <div className="flex gap-2 flex-wrap">
                <Button className="gap-2" disabled={busy || !user} onClick={closeDay}><Lock size={16} /> Marquer la journée comme clôturée</Button>
              </div>
            </>
          )}
          {isClosed && last && (
            <div className="text-sm space-y-2">
              <p>Clôturée par <b>{last.closedBy}</b> le {new Date(last.closedAt).toLocaleString("fr-FR")}.</p>
              {last.note && <p className="italic">« {last.note} »</p>}
              {canReopen && <Button variant="outline" className="gap-2" onClick={reopen}><Unlock size={16} /> Rouvrir la journée</Button>}
            </div>
          )}
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" className="gap-2" onClick={() => window.print()}><Printer size={16} /> Rapport imprimable (PDF)</Button>
            <Button variant="outline" className="gap-2" onClick={backup}><Download size={16} /> Sauvegarder les données</Button>
          </div>
          {msg && <p className="text-sm">{msg}</p>}
          <p className="text-xs text-muted-foreground">
            Pour un PDF : cliquez sur « Rapport imprimable », puis choisissez « Enregistrer au format PDF » dans la fenêtre d&apos;impression.
          </p>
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
