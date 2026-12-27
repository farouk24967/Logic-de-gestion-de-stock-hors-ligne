"use client"

import { useEffect, useMemo, useState } from "react"
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2, Check, X } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/lib/store"
import { loadModule, saveModule, loadShop, type ShopSnapshot } from "@/lib/modules-data"
import { builtinEvents, lastYearRevenue } from "@/lib/calendrier"
import { dayKey, addDays } from "@/lib/jours"
import { formatMoney } from "@/lib/modules-data"

type Item = { id: number; label: string; done: boolean }
type CustomEvent = { id: number; title: string; date: string; endDate: string; notes: string; reminderDays: number; salesGoal: number; checklist: Item[] }
type Override = { key: string; date: string; notes: string; salesGoal: number; checklist: Item[] }
type CalData = { events: CustomEvent[]; overrides: Override[] }
type VM = { key: string; custom: boolean; id?: number; title: string; date: string; endDate: string; notes: string; salesGoal: number; reminderDays: number; checklist: Item[]; approximate: boolean }

const DEFAULT_CHECKLIST = [
  "Vérifier le stock disponible", "Identifier les produits à commander", "Contacter les fournisseurs",
  "Définir les prix et promotions", "Préparer les produits les plus demandés", "Prévoir les livraisons",
]
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
const WEEK = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]
const field = "h-10 w-full rounded-md border bg-background px-3 text-sm"

export default function CalendrierPage() {
  const user = useAuth((s) => s.user)
  const [data, setData] = useState<CalData>({ events: [], overrides: [] })
  const [shop, setShop] = useState<ShopSnapshot>({ sales: [], products: [], inventory: [], deletedItems: [] })
  const [cursor, setCursor] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [selKey, setSelKey] = useState<string | null>(null)
  const [newItem, setNewItem] = useState("")
  const [adding, setAdding] = useState(false)
  const [nf, setNf] = useState({ title: "", date: "", endDate: "", reminderDays: 3, salesGoal: 0, notes: "" })
  const today = dayKey(new Date())
  const year = cursor.getFullYear()

  useEffect(() => {
    if (!user) return
    loadModule<CalData>(user.id, "calendar", { events: [], overrides: [] }).then(setData)
    loadShop(user.id).then(setShop)
  }, [user])

  const vms = useMemo<VM[]>(() => {
    const list: VM[] = []
    for (const b of builtinEvents(year)) {
      const o = data.overrides.find((x) => x.key === b.key)
      list.push({
        key: b.key, custom: false, title: b.title, date: o?.date || b.date || "", endDate: "",
        notes: o?.notes || "", salesGoal: o?.salesGoal || 0, reminderDays: 7,
        checklist: o?.checklist ?? DEFAULT_CHECKLIST.map((label, i) => ({ id: i + 1, label, done: false })),
        approximate: b.approximate,
      })
    }
    for (const e of data.events) {
      list.push({ key: `c-${e.id}`, custom: true, id: e.id, title: e.title, date: e.date, endDate: e.endDate, notes: e.notes, salesGoal: e.salesGoal, reminderDays: e.reminderDays, checklist: e.checklist, approximate: false })
    }
    return list
  }, [data, year])

  const eventsOn = (day: string) => vms.filter((v) => v.date && day >= v.date && day <= (v.endDate || v.date))

  const monthCells = useMemo(() => {
    const y = cursor.getFullYear(), m = cursor.getMonth()
    const count = new Date(y, m + 1, 0).getDate()
    const offset = (new Date(y, m, 1).getDay() + 6) % 7
    const cells: (string | null)[] = Array(offset).fill(null)
    for (let d = 1; d <= count; d++) cells.push(dayKey(new Date(y, m, d)))
    return cells
  }, [cursor])

  const reminders = vms.filter((v) => {
    if (!v.date) return false
    const days = (Date.parse(v.date + "T00:00:00") - Date.parse(today + "T00:00:00")) / 86400000
    return days >= 0 && days <= v.reminderDays && v.checklist.some((c) => !c.done)
  })

  const sel = vms.find((v) => v.key === selKey) || null

  // Enregistre le calendrier complet (lecture puis écriture pour ne rien perdre)
  const write = async (mutate: (d: CalData) => CalData) => {
    if (!user) return
    const current = await loadModule<CalData>(user.id, "calendar", { events: [], overrides: [] })
    const next = mutate(current)
    await saveModule(user.id, "calendar", next)
    setData(next)
  }

  const persist = (vm: VM) => write((d) => {
    if (vm.custom && vm.id) {
      const rec: CustomEvent = { id: vm.id, title: vm.title, date: vm.date, endDate: vm.endDate, notes: vm.notes, reminderDays: vm.reminderDays, salesGoal: vm.salesGoal, checklist: vm.checklist }
      const exists = d.events.some((e) => e.id === vm.id)
      return { ...d, events: exists ? d.events.map((e) => (e.id === vm.id ? rec : e)) : [...d.events, rec] }
    }
    const rec: Override = { key: vm.key, date: vm.date, notes: vm.notes, salesGoal: vm.salesGoal, checklist: vm.checklist }
    const exists = d.overrides.some((o) => o.key === vm.key)
    return { ...d, overrides: exists ? d.overrides.map((o) => (o.key === vm.key ? rec : o)) : [...d.overrides, rec] }
  })

  const addCustom = async () => {
    if (!nf.title.trim() || !nf.date) return
    const end = nf.endDate && nf.endDate >= nf.date ? nf.endDate : ""
    await write((d) => ({
      ...d,
      events: [...d.events, {
        id: Date.now(), title: nf.title.trim(), date: nf.date, endDate: end, notes: nf.notes.trim(),
        reminderDays: nf.reminderDays, salesGoal: nf.salesGoal,
        checklist: DEFAULT_CHECKLIST.map((label, i) => ({ id: i + 1, label, done: false })),
      }],
    }))
    setNf({ title: "", date: "", endDate: "", reminderDays: 3, salesGoal: 0, notes: "" }); setAdding(false)
  }

  const removeCustom = async (id: number) => {
    if (!confirm("Supprimer cet événement ?")) return
    await write((d) => ({ ...d, events: d.events.filter((e) => e.id !== id) }))
    setSelKey(null)
  }

  // Suggestion fondée uniquement sur les ventes réellement enregistrées l'année précédente
  const suggestion = (vm: VM) => {
    if (!vm.date) return null
    const r = lastYearRevenue(shop.sales, addDays(vm.date, -3), addDays(vm.endDate || vm.date, 3))
    if (r.count === 0) return "Pas de ventes enregistrées l'année précédente sur cette période. Suggestion générale : vérifiez votre stock avant l'événement."
    return `L'année précédente, sur cette période (± 3 jours), ${r.count} vente(s) pour ${formatMoney(r.revenue)} ont été enregistrées. Pensez à vérifier votre stock.`
  }

  const updateSel = (patch: Partial<VM>) => sel && persist({ ...sel, ...patch })
  const toggleItem = (id: number) => sel && persist({ ...sel, checklist: sel.checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c)) })
  const addItem = () => {
    if (!sel || !newItem.trim()) return
    const nextId = Math.max(0, ...sel.checklist.map((c) => c.id)) + 1
    persist({ ...sel, checklist: [...sel.checklist, { id: nextId, label: newItem.trim(), done: false }] })
    setNewItem("")
  }
  const removeItem = (id: number) => sel && persist({ ...sel, checklist: sel.checklist.filter((c) => c.id !== id) })

  const monthEvents = vms.filter((v) => v.date && v.date.startsWith(`${year}-`)).sort((a, b) => a.date.localeCompare(b.date))

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2"><CalendarDays /> Calendrier commercial</h2>
        <p className="text-muted-foreground mt-1">Événements, objectifs et préparation de vos périodes commerciales.</p>
      </div>

      {reminders.length > 0 && (
        <Card className="border-amber-500/60">
          <CardContent className="pt-6 text-sm">
            <b>Rappels :</b> {reminders.map((r) => `« ${r.title} » le ${new Date(r.date + "T12:00:00").toLocaleDateString("fr-FR")}`).join(" · ")}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base capitalize">{MONTHS[cursor.getMonth()]} {year}</CardTitle>
            <div className="flex gap-1">
              <Button variant="outline" size="icon" onClick={() => setCursor(new Date(year, cursor.getMonth() - 1, 1))}><ChevronLeft size={16} /></Button>
              <Button variant="outline" onClick={() => setCursor(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>Aujourd&apos;hui</Button>
              <Button variant="outline" size="icon" onClick={() => setCursor(new Date(year, cursor.getMonth() + 1, 1))}><ChevronRight size={16} /></Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1 text-xs text-muted-foreground mb-1">{WEEK.map((w) => <div key={w} className="text-center">{w}</div>)}</div>
            <div className="grid grid-cols-7 gap-1">
              {monthCells.map((day, i) => day === null ? <div key={i} /> : (
                <div key={day} className={`min-h-16 rounded-md border p-1 text-xs ${day === today ? "border-primary" : ""}`}>
                  <div className="font-medium">{Number(day.slice(8))}</div>
                  {eventsOn(day).slice(0, 2).map((v) => (
                    <button key={v.key} onClick={() => setSelKey(v.key)} className="mt-0.5 block w-full truncate rounded bg-primary/15 px-1 text-left">{v.title}</button>
                  ))}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Événements {year}</CardTitle>
            <Button variant="outline" size="sm" className="gap-1" onClick={() => setAdding(!adding)}><Plus size={14} /> Ajouter</Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {adding && (
              <div className="space-y-2 rounded-lg border p-3">
                <input className={field} placeholder="Titre *" value={nf.title} onChange={(e) => setNf({ ...nf, title: e.target.value })} />
                <input type="date" className={field} value={nf.date} onChange={(e) => setNf({ ...nf, date: e.target.value })} />
                <input type="date" className={field} title="Date de fin (facultatif)" value={nf.endDate} onChange={(e) => setNf({ ...nf, endDate: e.target.value })} />
                <input type="number" min={0} className={field} title="Rappel (jours avant)" value={nf.reminderDays} onChange={(e) => setNf({ ...nf, reminderDays: Number(e.target.value) })} />
                <input type="number" min={0} className={field} title="Objectif de ventes" value={nf.salesGoal} onChange={(e) => setNf({ ...nf, salesGoal: Number(e.target.value) })} />
                <Button size="sm" onClick={addCustom}>Créer l&apos;événement</Button>
              </div>
            )}
            <ul className="space-y-1 text-sm max-h-96 overflow-auto">
              {monthEvents.map((v) => (
                <li key={v.key}>
                  <button className="w-full text-left rounded px-2 py-1 hover:bg-muted" onClick={() => setSelKey(v.key)}>
                    <span className="text-muted-foreground">{new Date(v.date + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span> · {v.title}
                    {v.approximate && <span className="text-xs text-amber-600"> (date approx.)</span>}
                  </button>
                </li>
              ))}
              {monthEvents.length === 0 && <li className="text-muted-foreground">Aucun événement.</li>}
            </ul>
            <p className="text-xs text-muted-foreground">Les dates religieuses dépendent de l&apos;observation lunaire : corrigez-les dans la fiche de l&apos;événement si besoin.</p>
          </CardContent>
        </Card>
      </div>

      {sel && (
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle className="text-base">{sel.title}</CardTitle>
              <p className="text-sm text-muted-foreground">{sel.custom ? "Événement personnalisé" : "Événement prédéfini"}</p>
            </div>
            <div className="flex gap-2">
              {sel.custom && sel.id && <Button variant="outline" size="icon" title="Supprimer" onClick={() => removeCustom(sel.id!)}><Trash2 size={16} /></Button>}
              <Button variant="outline" size="icon" title="Fermer" onClick={() => setSelKey(null)}><X size={16} /></Button>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium">Date {sel.custom ? "" : "(corrigeable)"}</label>
                <input type="date" className={field} value={sel.date} onChange={(e) => updateSel({ date: e.target.value })} />
              </div>
              {sel.custom && (
                <>
                  <div>
                    <label className="text-sm font-medium">Date de fin</label>
                    <input type="date" className={field} value={sel.endDate} onChange={(e) => updateSel({ endDate: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Rappel (jours avant)</label>
                    <input type="number" min={0} className={field} value={sel.reminderDays} onChange={(e) => updateSel({ reminderDays: Number(e.target.value) })} />
                  </div>
                </>
              )}
              <div>
                <label className="text-sm font-medium">Objectif de ventes (montant)</label>
                <input type="number" min={0} className={field} value={sel.salesGoal} onChange={(e) => updateSel({ salesGoal: Number(e.target.value) })} />
              </div>
              <div>
                <label className="text-sm font-medium">Notes</label>
                <textarea className="w-full rounded-md border bg-background px-3 py-2 text-sm min-h-20" value={sel.notes} onChange={(e) => updateSel({ notes: e.target.value })} />
              </div>
              <div className="rounded-lg bg-muted/50 p-3 text-sm">{suggestion(sel)}</div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Checklist de préparation ({sel.checklist.filter((c) => c.done).length}/{sel.checklist.length})</p>
              {sel.checklist.map((c) => (
                <div key={c.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={c.done} onChange={() => toggleItem(c.id)} />
                  <span className={`flex-1 ${c.done ? "line-through text-muted-foreground" : ""}`}>{c.label}</span>
                  <button className="text-muted-foreground hover:text-destructive" title="Retirer" onClick={() => removeItem(c.id)}><X size={14} /></button>
                </div>
              ))}
              <div className="flex gap-2">
                <input className={field} placeholder="Ajouter une tâche" value={newItem} onChange={(e) => setNewItem(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addItem()} />
                <Button size="icon" variant="outline" onClick={addItem}><Check size={16} /></Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
