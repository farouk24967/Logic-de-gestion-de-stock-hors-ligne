"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useData, commitData } from "@/lib/store"
import { WIDGETS } from "@/lib/prefs"

/** Choix des blocs affichés sur le tableau de bord. Cochez ceux que vous voulez voir. */
export function WidgetChooser() {
  const prefs = useData((s) => s.prefs)
  const hidden = prefs.hiddenWidgets ?? []
  const [msg, setMsg] = useState("")

  const write = (next: string[]) =>
    commitData((d) => { d.prefs = { ...d.prefs, hiddenWidgets: next, _updatedAt: Date.now() } })
      .then(() => setMsg("Enregistré. Le tableau de bord est mis à jour."))

  const toggle = (id: string) => write(hidden.includes(id) ? hidden.filter((x) => x !== id) : [...hidden, id])

  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Tableau de bord : blocs affichés</CardTitle></CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="text-muted-foreground">Cochez les blocs à afficher. Décochez ceux que vous ne voulez pas voir. Le choix est enregistré pour votre compte.</p>
        <div className="space-y-2">
          {WIDGETS.map((w) => (
            <label key={w.id} className="flex items-start gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50">
              <input type="checkbox" className="mt-1" checked={!hidden.includes(w.id)} onChange={() => toggle(w.id)} />
              <span>
                <span className="block font-medium">{w.label}</span>
                <span className="block text-xs text-muted-foreground">{w.desc}</span>
              </span>
            </label>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" disabled={hidden.length === 0} onClick={() => write([])}>Tout afficher</Button>
          {msg && <span className="text-xs">{msg}</span>}
        </div>
      </CardContent>
    </Card>
  )
}
