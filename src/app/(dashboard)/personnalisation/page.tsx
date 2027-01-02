"use client"

import { useEffect, useState } from "react"
import { Palette, RotateCcw, Save } from "lucide-react"
import { useTheme } from "next-themes"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/lib/store"
import { loadModule, saveModule } from "@/lib/modules-data"
import { DEFAULT_PREFS, WIDGETS, applyPrefs, type UserPrefs, type Theme } from "@/lib/prefs"
import { usePrefs } from "@/lib/menu-prefs"

const THEMES: { v: Theme; l: string; swatch: string }[] = [
  { v: "clair", l: "Clair", swatch: "#ffffff" },
  { v: "sombre", l: "Sombre", swatch: "#1f2937" },
  { v: "vert", l: "Vert élégant", swatch: "#15803d" },
  { v: "bleu", l: "Bleu professionnel", swatch: "#1d4ed8" },
  { v: "beige", l: "Beige minimaliste", swatch: "#f5efe3" },
]

export default function PersonnalisationPage() {
  const user = useAuth((s) => s.user)
  const { setTheme } = useTheme()
  const [saved, setSaved] = useState<UserPrefs>(DEFAULT_PREFS)
  const [draft, setDraft] = useState<UserPrefs>(DEFAULT_PREFS)
  const [msg, setMsg] = useState("")

  useEffect(() => {
    if (!user) return
    loadModule<UserPrefs>(user.id, "prefs", DEFAULT_PREFS).then((p) => {
      const full = { ...DEFAULT_PREFS, ...p }
      setSaved(full); setDraft(full)
    })
  }, [user])

  const save = async (p: UserPrefs) => {
    if (!user) return
    await saveModule(user.id, "prefs", p)
    setSaved(p); setDraft(p)
    usePrefs.getState().setPrefs(p)
    applyPrefs(p, setTheme)
    setMsg("Personnalisation enregistrée. Elle est conservée après redémarrage.")
  }

  const hidden = draft.hiddenWidgets
  const toggleWidget = (id: string) => setDraft({ ...draft, hiddenWidgets: hidden.includes(id) ? hidden.filter((x) => x !== id) : [...hidden, id] })
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved)

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2"><Palette /> Personnalisation</h2>
        <p className="text-muted-foreground mt-1">Ces réglages sont enregistrés pour votre compte et appliqués immédiatement.</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Thème</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-2">
            {THEMES.map((t) => (
              <button key={t.v} type="button" onClick={() => setDraft({ ...draft, theme: t.v })}
                className={`flex items-center gap-3 rounded-lg border p-3 text-left ${draft.theme === t.v ? "border-primary bg-primary/5" : "hover:bg-muted/50"}`}>
                <span className="h-6 w-6 rounded-full border" style={{ background: t.swatch }} />
                <span className="text-sm font-medium">{t.l}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium">Couleur principale personnalisée</label>
            <input type="color" value={draft.primaryColor || "#4f46e5"} onChange={(e) => setDraft({ ...draft, primaryColor: e.target.value })} />
            <Button variant="outline" size="sm" onClick={() => setDraft({ ...draft, primaryColor: "" })}>Utiliser la couleur du thème</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Affichage</CardTitle></CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex items-center gap-3">
            <label className="font-medium">Densité</label>
            <select className="h-9 rounded-md border bg-background px-2" value={draft.density} onChange={(e) => setDraft({ ...draft, density: e.target.value as UserPrefs["density"] })}>
              <option value="normal">Normale</option>
              <option value="compact">Compacte</option>
            </select>
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={draft.animations} onChange={(e) => setDraft({ ...draft, animations: e.target.checked })} />
            Animations activées
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={draft.neon !== false} onChange={(e) => setDraft({ ...draft, neon: e.target.checked })} />
            Style néon 3D (ambiance lumineuse, cartes animées)
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Tableau de bord : blocs affichés</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">Cochez les blocs à afficher. Le choix est enregistré pour votre compte. Il s&apos;applique immédiatement.</p>
          <div className="space-y-2">
            {WIDGETS.map((w) => (
              <label key={w.id} className="flex items-start gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50">
                <input type="checkbox" className="mt-1" checked={!hidden.includes(w.id)} onChange={() => toggleWidget(w.id)} />
                <span>
                  <span className="block font-medium">{w.label}</span>
                  <span className="block text-xs text-muted-foreground">{w.desc}</span>
                </span>
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-2 flex-wrap items-center">
        <Button className="gap-2" disabled={!dirty} onClick={() => save(draft)}><Save size={16} /> Enregistrer</Button>
        <Button variant="outline" className="gap-2" onClick={() => save({ ...DEFAULT_PREFS })}><RotateCcw size={16} /> Restaurer la personnalisation par défaut</Button>
        {msg && <span className="text-sm">{msg}</span>}
      </div>
    </div>
  )
}
