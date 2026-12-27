"use client"

import { useMemo, useState } from "react"
import { BookOpen, Pin, PinOff, Pencil, Trash2, Search, Plus } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useAuth, useData, commitData, tombstone, type JournalEntry, type JournalCategory, type JournalPriority } from "@/lib/store"
import { dayKey } from "@/lib/jours"

const CATS: { v: JournalCategory; l: string }[] = [
  { v: "evenement", l: "Événement" }, { v: "probleme", l: "Problème" }, { v: "idee", l: "Idée d'amélioration" },
  { v: "remarque", l: "Remarque" }, { v: "fournisseur", l: "Fournisseur" }, { v: "vente", l: "Vente" }, { v: "autre", l: "Autre" },
]
const PRIOS: { v: JournalPriority; l: string; cls: string }[] = [
  { v: "normal", l: "Normal", cls: "bg-muted text-muted-foreground" },
  { v: "important", l: "Important", cls: "bg-amber-100 text-amber-800" },
  { v: "urgent", l: "Urgent", cls: "bg-red-100 text-red-700" },
]

const toLocalInput = (iso: string) => {
  const d = new Date(iso)
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}
const emptyForm = () => ({
  id: 0, category: "remarque" as JournalCategory, priority: "normal" as JournalPriority,
  title: "", body: "", date: toLocalInput(new Date().toISOString()),
})

export default function JournalPage() {
  const user = useAuth((s) => s.user)
  const entries = useData((s) => s.journal)
  const [showForm, setShowForm] = useState(false)
  const [f, setF] = useState(emptyForm())
  const [error, setError] = useState("")
  const [fCat, setFCat] = useState<JournalCategory | "">("")
  const [fFrom, setFFrom] = useState("")
  const [fTo, setFTo] = useState("")
  const [q, setQ] = useState("")

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return entries
      .filter((e) => !fCat || e.category === fCat)
      .filter((e) => !fFrom || dayKey(e.date) >= fFrom)
      .filter((e) => !fTo || dayKey(e.date) <= fTo)
      .filter((e) => !needle || e.title.toLowerCase().includes(needle) || e.body.toLowerCase().includes(needle))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date))
  }, [entries, fCat, fFrom, fTo, q])

  const save = async () => {
    if (!f.title.trim()) { setError("Le titre est obligatoire."); return }
    if (Number.isNaN(new Date(f.date).getTime())) { setError("Date invalide."); return }
    setError("")
    const base = {
      date: new Date(f.date).toISOString(), category: f.category, priority: f.priority,
      title: f.title.trim(), body: f.body.trim(), _updatedAt: Date.now(),
    }
    await commitData((d) => {
      if (f.id) {
        const i = d.journal.findIndex((e) => e.id === f.id)
        if (i >= 0) d.journal[i] = { ...d.journal[i], ...base }
      } else {
        d.journal.push({ id: Date.now(), pinned: false, ...base })
      }
    })
    setF(emptyForm()); setShowForm(false)
  }

  const edit = (e: JournalEntry) => {
    setF({ id: e.id, category: e.category, priority: e.priority, title: e.title, body: e.body, date: toLocalInput(e.date) })
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const togglePin = (id: number) => commitData((d) => {
    const e = d.journal.find((x) => x.id === id)
    if (e) { e.pinned = !e.pinned; e._updatedAt = Date.now() }
  })

  const remove = (id: number) => {
    if (!confirm("Supprimer cette entrée du journal ?")) return
    commitData((d) => { tombstone(d, "journal", id); d.journal = d.journal.filter((e) => e.id !== id) })
  }

  // Regroupement par jour (historique chronologique)
  const groups = useMemo(() => {
    const m = new Map<string, JournalEntry[]>()
    for (const e of list) {
      const k = dayKey(e.date)
      m.set(k, [...(m.get(k) || []), e])
    }
    return [...m.entries()]
  }, [list])

  const field = "h-10 w-full rounded-md border bg-background px-3 text-sm"

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2"><BookOpen /> Journal du commerçant</h2>
          <p className="text-muted-foreground mt-1">Carnet de bord : événements, problèmes, idées et remarques. Enregistré automatiquement avec la date et l&apos;heure.</p>
        </div>
        <Button className="gap-2" onClick={() => { setF(emptyForm()); setShowForm(!showForm) }}><Plus size={16} /> Nouvelle entrée</Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle className="text-base">{f.id ? "Modifier l'entrée" : "Nouvelle entrée"}</CardTitle></CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-sm font-medium">Titre *</label>
              <input className={field} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium">Catégorie</label>
              <select className={field} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as JournalCategory })}>
                {CATS.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Priorité</label>
              <select className={field} value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as JournalPriority })}>
                {PRIOS.map((p) => <option key={p.v} value={p.v}>{p.l}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Date et heure</label>
              <input type="datetime-local" className={field} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-medium">Détails</label>
              <textarea className="w-full rounded-md border bg-background px-3 py-2 text-sm min-h-24" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
            </div>
            {error && <p className="sm:col-span-2 text-sm text-destructive">{error}</p>}
            <div className="sm:col-span-2 flex gap-2">
              <Button onClick={save}>{f.id ? "Enregistrer" : "Ajouter"}</Button>
              <Button variant="outline" onClick={() => { setShowForm(false); setF(emptyForm()) }}>Annuler</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-6 grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search size={16} className="absolute left-3 top-3 text-muted-foreground" />
            <input className={field + " pl-9"} placeholder="Rechercher…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className={field} value={fCat} onChange={(e) => setFCat(e.target.value as JournalCategory | "")}>
            <option value="">Toutes les catégories</option>
            {CATS.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input type="date" className={field} value={fFrom} onChange={(e) => setFFrom(e.target.value)} title="Du" />
            <input type="date" className={field} value={fTo} onChange={(e) => setFTo(e.target.value)} title="Au" />
          </div>
        </CardContent>
      </Card>

      {groups.length === 0 && <p className="text-sm text-muted-foreground">Aucune entrée pour ces critères.</p>}

      {groups.map(([day, items]) => (
        <div key={day} className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground">{new Date(day + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h3>
          {items.map((e) => {
            const prio = PRIOS.find((p) => p.v === e.priority)
            return (
              <Card key={e.id} className={e.pinned ? "border-primary/60" : ""}>
                <CardContent className="p-4 flex gap-3 items-start">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {e.pinned && <Pin size={14} className="text-primary" />}
                      <span className="font-medium">{e.title}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${prio?.cls}`}>{prio?.l}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-muted">{CATS.find((c) => c.v === e.category)?.l}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{new Date(e.date).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</p>
                    {e.body && <p className="text-sm mt-2 whitespace-pre-wrap">{e.body}</p>}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="icon" title={e.pinned ? "Désépingler" : "Épingler"} onClick={() => togglePin(e.id)}>{e.pinned ? <PinOff size={16} /> : <Pin size={16} />}</Button>
                    <Button variant="ghost" size="icon" title="Modifier" onClick={() => edit(e)}><Pencil size={16} /></Button>
                    <Button variant="ghost" size="icon" title="Supprimer" onClick={() => remove(e.id)}><Trash2 size={16} /></Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      ))}
      {user && <p className="text-xs text-muted-foreground">Entrées enregistrées sur cet appareil et sauvegardées avec vos données.</p>}
    </div>
  )
}
