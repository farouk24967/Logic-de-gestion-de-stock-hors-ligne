"use client"

import { useEffect, useRef, useState } from "react"
import { HardDrive, Download, Upload, ShieldCheck, TriangleAlert } from "lucide-react"
import { useAuth } from "@/lib/store"
import { exportBackup, importBackup, lastBackupAt } from "@/lib/backup"
import { isNativeApp } from "@/lib/files"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

const mo = (n: number) => (n / 1048576).toFixed(1) + " Mo"

export default function SauvegardePage() {
  const user = useAuth((s) => s.user)
  const fileRef = useRef<HTMLInputElement>(null)
  const [last, setLast] = useState<number | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [est, setEst] = useState<{ usage: number; quota: number } | null>(null)
  const [persisted, setPersisted] = useState<boolean | null>(null)
  const [installed, setInstalled] = useState(false) // application Windows ou Android (pas un navigateur)

  useEffect(() => {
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
    if (!confirm("Restaurer cette sauvegarde remplacera TOUTES les données actuelles. Continuer ?")) return
    run(async () => { await importBackup(f); setTimeout(() => window.location.reload(), 800); return "Sauvegarde restaurée. Rechargement…" })
  }

  const days = last ? Math.floor((Date.now() - last) / 86400000) : null

  return (
    <div className="space-y-6 max-w-2xl">
      <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2"><HardDrive /> Sauvegarde</h2>

      <Card className={days === null || days > 7 ? "border-orange-500/50" : ""}>
        <CardHeader><CardTitle className="text-base">Sauvegarde de vos données</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Vos données sont uniquement sur cet appareil. Si l&apos;appareil est perdu, réinitialisé ou en panne, elles sont perdues
            sauf si vous avez une sauvegarde. Faites-en une chaque semaine et copiez le fichier ailleurs (clé USB, Google Drive, WhatsApp).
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
    </div>
  )
}
