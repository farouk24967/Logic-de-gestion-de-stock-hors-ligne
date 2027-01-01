"use client"

import { useEffect, useRef, useState } from "react"
import { HardDrive, Download, Upload, ShieldCheck, TriangleAlert, RotateCcw } from "lucide-react"
import { useAuth, useData, DATA_SECTIONS, applySectionChoices, resetUserData, type SectionChoice } from "@/lib/store"
import { repairStoredData } from "@/lib/repair"
import { exportBackup, lastBackupAt, parseBackupFile, applyModuleChoices, MODULE_KEYS, MODULE_LABELS, type ModuleKey } from "@/lib/backup"
import { isNativeApp } from "@/lib/files"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

const mo = (n: number) => (n / 1048576).toFixed(1) + " Mo"

const SECTION_LABELS: Record<string, string> = {
  products: "Produits", categories: "Catégories", customers: "Clients", suppliers: "Fournisseurs",
  employees: "Employés", sales: "Ventes", inventory: "Mouvements de stock", expenses: "Dépenses",
  coupons: "Coupons", notifications: "Notifications", menuItems: "Menu / Carte", tables: "Tables",
  ecomChannels: "Canaux de vente", reorderRules: "Règles de réappro.", warehouses: "Entrepôts",
  shipments: "Expéditions", serialBatches: "N° de série / lots", boms: "Nomenclatures",
  pharmaStock: "Stock pharmacie", pharmaVentes: "Ventes pharmacie", settings: "Paramètres",
}

const CHOICES: { value: SectionChoice; label: string }[] = [
  { value: "keep", label: "Garder mes données actuelles" },
  { value: "replace", label: "Remplacer par la sauvegarde" },
  { value: "clear", label: "Vider cette section" },
]

const sectionCount = (v: unknown) => (Array.isArray(v) ? String(v.length) : v ? "oui" : "—")

export default function SauvegardePage() {
  const user = useAuth((s) => s.user)
  const current = useData()
  const currentRecord = current as unknown as Record<string, unknown>
  const fileRef = useRef<HTMLInputElement>(null)
  const [last, setLast] = useState<number | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [est, setEst] = useState<{ usage: number; quota: number } | null>(null)
  const [persisted, setPersisted] = useState<boolean | null>(null)
  const [installed, setInstalled] = useState(false) // application Windows ou Android (pas un navigateur)
  const [now] = useState(() => Date.now()) // horodatage figé au montage (pas d'appel impur pendant le rendu)
  const [pending, setPending] = useState<{ name: string; data: Record<string, unknown> } | null>(null)
  const [choices, setChoices] = useState<Record<string, SectionChoice>>({})
  const [resetOpen, setResetOpen] = useState(false)
  const [resetText, setResetText] = useState("")

  useEffect(() => {
    // Lecture de localStorage (système externe) : synchronisation volontaire au montage
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLast(lastBackupAt())
    setInstalled(isNativeApp() || !!(window as unknown as { electronStorage?: unknown }).electronStorage)
    navigator.storage?.estimate?.().then((e) => setEst({ usage: e.usage ?? 0, quota: e.quota ?? 0 })).catch(() => {})
    navigator.storage?.persisted?.().then(setPersisted).catch(() => {})
  }, [])

  const run = async (fn: () => Promise<string | void>) => {
    setBusy(true); setMsg(null)
    try { const r = await fn(); setMsg({ ok: true, text: r || "Terminé." }); setLast(lastBackupAt()) }
    catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Erreur" }) }
    setBusy(false)
  }

  const onRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ""
    if (!f) return
    setMsg(null)
    parseBackupFile(f)
      .then((data) => { setPending({ name: f.name, data }); setChoices({}) })
      .catch((err) => setMsg({ ok: false, text: err instanceof Error ? err.message : "Erreur" }))
  }

  const applyPending = () => {
    if (!pending || !user) return
    const changed = [...DATA_SECTIONS, ...MODULE_KEYS].filter((k) => choices[k] && choices[k] !== "keep")
    if (changed.length === 0) { setMsg({ ok: false, text: "Aucune partie n'est modifiée : choisissez au moins une action." }); return }
    if (!confirm(`Appliquer vos choix à ${changed.length} partie(s) ? Une sauvegarde de vos données actuelles sera téléchargée avant.`)) return
    run(async () => {
      await exportBackup(user.username)
      await applySectionChoices(user.id, pending.data, choices)
      const modules = (pending.data.modules ?? {}) as Record<string, unknown>
      await applyModuleChoices(user.id, modules, choices as Partial<Record<ModuleKey, SectionChoice>>)
      await repairStoredData(user.id) // complète les champs absents des anciennes sauvegardes avant d'afficher les pages
      await useData.getState().loadUserData(user.id)
      setPending(null)
      return "Vos choix sont appliqués. Une sauvegarde de vos anciennes données a été téléchargée."
    })
  }

  const doReset = () => {
    if (!user || resetText !== "REINITIALISER") return
    run(async () => {
      await resetUserData(user.id)
      await useData.getState().loadUserData(user.id)
      setResetOpen(false); setResetText("")
      return "Compte réinitialisé : toutes les données de ce compte ont été effacées."
    })
  }

  const days = last ? Math.floor((now - last) / 86400000) : null
  const pendingModules = (pending?.data.modules ?? {}) as Record<string, unknown>

  return (
    <div className="space-y-6 max-w-2xl">
      <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2"><HardDrive /> Sauvegarde</h2>

      <Card className={days === null || days > 7 ? "border-orange-500/50" : ""}>
        <CardHeader><CardTitle className="text-base">Sauvegarde de vos données</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Vos données sont uniquement sur cet appareil. Si l&apos;appareil est perdu, réinitialisé ou en panne, elles sont perdues
            sauf si vous avez une sauvegarde. La sauvegarde contient aussi le journal, les clôtures, le calendrier, les adhkar et vos préférences.
            Faites-en une chaque semaine et copiez le fichier ailleurs (clé USB, Google Drive, WhatsApp).
          </p>
          <p className="text-sm">
            {last ? <>Dernière sauvegarde : <b>{new Date(last).toLocaleString("fr-FR")}</b>{days !== null && days > 7 && <span className="text-orange-600"> ({days} jours)</span>}</> : <span className="text-orange-600">Aucune sauvegarde faite pour l&apos;instant.</span>}
          </p>
          <div className="flex gap-2 flex-wrap">
            <Button className="gap-2" disabled={busy} onClick={() => run(async () => `Fichier créé : ${await exportBackup(user?.username || "")}`)}><Download size={16} /> Créer une sauvegarde</Button>
            <Button variant="outline" className="gap-2" disabled={busy} onClick={() => fileRef.current?.click()}><Upload size={16} /> Restaurer une sauvegarde</Button>
            <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={onRestore} />
          </div>
          {msg && <p className={`text-sm ${msg.ok ? "text-green-600" : "text-destructive"}`}>{msg.text}</p>}
        </CardContent>
      </Card>

      {pending && (
        <Card className="border-blue-500/50">
          <CardHeader><CardTitle className="text-base">Choisir ce que vous restaurez</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-muted-foreground">
              Fichier : <b>{pending.name}</b>. Pour chaque partie, choisissez l&apos;action. Par défaut, rien n&apos;est modifié.
            </p>
            <div className="space-y-2">
              {DATA_SECTIONS.map((k) => {
                const incoming = pending.data[k]
                if (incoming === undefined) return null
                return (
                  <div key={k} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border rounded-lg p-3">
                    <div>
                      <div className="font-medium">{SECTION_LABELS[k] ?? k}</div>
                      <div className="text-xs text-muted-foreground">
                        Sur cet appareil : {sectionCount(currentRecord[k])} · Dans la sauvegarde : {sectionCount(incoming)}
                      </div>
                    </div>
                    <select
                      className="h-9 rounded-md border bg-background px-2 text-sm"
                      value={choices[k] ?? "keep"}
                      onChange={(e) => setChoices({ ...choices, [k]: e.target.value as SectionChoice })}
                    >
                      {CHOICES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                    </select>
                  </div>
                )
              })}
              {MODULE_KEYS.map((m) => {
                if (pendingModules[m] === undefined) return null
                return (
                  <div key={m} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border rounded-lg p-3">
                    <div>
                      <div className="font-medium">{MODULE_LABELS[m]}</div>
                      <div className="text-xs text-muted-foreground">Présent dans la sauvegarde</div>
                    </div>
                    <select
                      className="h-9 rounded-md border bg-background px-2 text-sm"
                      value={choices[m] ?? "keep"}
                      onChange={(e) => setChoices({ ...choices, [m]: e.target.value as SectionChoice })}
                    >
                      {CHOICES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                    </select>
                  </div>
                )
              })}
            </div>
            <div className="flex gap-2 flex-wrap">
              <Button className="gap-2" disabled={busy} onClick={applyPending}>Appliquer mes choix</Button>
              <Button variant="outline" disabled={busy} onClick={() => setPending(null)}>Annuler</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><ShieldCheck size={18} /> Espace utilisé par vos données</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          {est ? (
            <>
              <p>Vos données occupent <b>{mo(est.usage)}</b> sur cet appareil.</p>
              {est.quota > 0 && <p className="text-muted-foreground">L&apos;application peut en stocker jusqu&apos;à environ {mo(est.quota)}, selon la place libre sur l&apos;appareil.</p>}
            </>
          ) : <p className="text-muted-foreground">Information non disponible sur cet appareil.</p>}
          {installed ? (
            <p className="text-muted-foreground">
              Vos données sont enregistrées dans l&apos;application. Elles sont supprimées si vous désinstallez l&apos;application ou si vous effacez ses données :
              faites une sauvegarde régulière.
            </p>
          ) : (
            <>
              {persisted === false && (
                <div className="flex items-start gap-2 text-orange-600">
                  <TriangleAlert size={16} className="mt-0.5 shrink-0" />
                  <span>Dans un navigateur, ces données peuvent être effacées si l&apos;appareil manque de place. Protégez-les ci-dessous.</span>
                </div>
              )}
              {persisted === false && <Button variant="outline" size="sm" onClick={async () => setPersisted(await navigator.storage.persist())}>Protéger mes données</Button>}
              {persisted === true && <p className="text-green-600">Données protégées contre l&apos;effacement automatique.</p>}
            </>
          )}
        </CardContent>
      </Card>

      <Card className="border-red-500/50">
        <CardHeader><CardTitle className="text-base text-red-600">Réinitialiser ce compte</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            Efface toutes les données de ce compte sur cet appareil (produits, ventes, clients…). Le compte reste utilisable.
            Cette action est définitive : créez d&apos;abord une sauvegarde.
          </p>
          {!resetOpen ? (
            <Button variant="destructive" className="gap-2" disabled={busy} onClick={() => setResetOpen(true)}><RotateCcw size={16} /> Réinitialiser…</Button>
          ) : (
            <div className="space-y-2">
              <p>Pour confirmer, tapez <b>REINITIALISER</b> ci-dessous :</p>
              <Input value={resetText} onChange={(e) => setResetText(e.target.value)} placeholder="REINITIALISER" />
              <div className="flex gap-2 flex-wrap">
                <Button variant="destructive" disabled={busy || resetText !== "REINITIALISER"} onClick={doReset}>Effacer toutes les données</Button>
                <Button variant="outline" disabled={busy} onClick={() => { setResetOpen(false); setResetText("") }}>Annuler</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
