"use client"
/* eslint-disable @next/next/no-img-element -- images externes ou locales (export statique) */

import { useCallback, useEffect, useRef, useState } from "react"
import { Camera, CheckCircle2, ImageIcon, Loader2, PackageSearch, ScanLine, Search, WifiOff, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { CameraScanner } from "@/components/camera-scanner"
import { useData, type Product } from "@/lib/store"
import { normalizeBarcode, type NormalizedCode } from "@/lib/barcode"
import { lookupProduct, sourceLicense, type LookupResult, type SmartInfo } from "@/lib/lookup-service"
import { decodeBarcodeFromPhoto, displayName } from "@/lib/smartscan"
import { findLocalProduct, localizeImage, productFromInfo } from "@/lib/product-import"
import { parseScan, playBeep } from "@/lib/scan"
import { quotaStatus } from "@/lib/scan-quota"
import { compressImage } from "@/lib/image"
import { withPurchase } from "@/lib/purchases"

export const NOT_FOUND_MESSAGE = "Produit non trouvé dans les bases externes. Vous pouvez créer sa fiche manuellement."

type Step = "scan" | "loading" | "local" | "found" | "notfound" | "offline" | "error" | "quota"
export type ManualDraft = { barcode?: string; image?: string }

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Code reçu d'un scanner USB / Bluetooth : lance tout de suite la recherche. `n` change à chaque scan. */
  request?: { code: string; n: number } | null
  /** « Modifier » : ouvre la fiche complète préremplie (rien n'est enregistré avant la validation du formulaire). */
  onEdit: (product: Product, note: string) => void
  /** « Créer manuellement » : fiche vide, code-barres prérempli. */
  onManual: (draft: ManualDraft, note: string) => void
}

const num = (s: string) => Number(s.replace(",", ".")) || 0

function QuotaLine() {
  const q = quotaStatus()
  return <p className="text-xs text-center text-muted-foreground" data-testid="quota-line">Reconnaissances restantes cette semaine : <strong>{q.left} / {q.limit}</strong> (remise à zéro lundi). Votre propre base reste illimitée.</p>
}

export function BarcodeRecognizer({ open, onOpenChange, request, onEdit, onManual }: Props) {
  const suppliers = useData((s) => s.suppliers)
  const updateProduct = useData((s) => s.updateProduct)
  const addProduct = useData((s) => s.addProduct)
  const [step, setStep] = useState<Step>("scan")
  const [camera, setCamera] = useState(false)
  const [typed, setTyped] = useState("")
  const [msg, setMsg] = useState("")
  const [done, setDone] = useState("")
  const [code, setCode] = useState<NormalizedCode | null>(null)
  const [res, setRes] = useState<LookupResult | null>(null)
  const [local, setLocal] = useState<Product | null>(null)
  const [addQty, setAddQty] = useState("1")
  const [f, setF] = useState({ name: "", cost: "", price: "", stock: "1", supplier: "" })
  const [busy, setBusy] = useState(false)
  const ctl = useRef<AbortController | null>(null)
  const photoRef = useRef<HTMLInputElement>(null)
  const info: SmartInfo | undefined = res?.info

  const reset = useCallback(() => {
    ctl.current?.abort()
    setStep("scan"); setCamera(false); setTyped(""); setMsg(""); setCode(null); setRes(null); setLocal(null); setBusy(false)
  }, [])

  const run = useCallback(async (input: string) => {
    const sc = parseScan(input)
    const st = useData.getState()
    const n = normalizeBarcode(sc.barcode || sc.raw)
    setCamera(false); setDone(""); setMsg("")
    if (!n) {
      // QR produit Inventra ou SKU : recherche locale seulement
      const existing = sc.raw ? st.products.find((p) => p.sku.toLowerCase() === (sc.sku || sc.raw).toLowerCase() || (!!sc.barcode && p.barcode === sc.barcode)) : undefined
      if (existing) { setCode(null); setLocal(existing); setStep("local"); playBeep("ok"); return }
      setMsg("Ce n'est pas un code-barres reconnu (EAN-13, EAN-8, UPC-A, UPC-E ou ISBN : 8 à 14 chiffres).")
      setStep("scan"); playBeep("error")
      return
    }
    setCode(n)
    const existing = findLocalProduct(st.products, n)
    if (existing) { setLocal(existing); setAddQty("1"); setStep("local"); playBeep("ok"); return }
    ctl.current?.abort()
    const c = new AbortController()
    ctl.current = c
    setStep("loading")
    const r = await lookupProduct(n.raw, { signal: c.signal, quota: true })
    if (c.signal.aborted) return
    setRes(r)
    if (r.status === "found" && r.info) {
      setF({ name: displayName(r.info), cost: "", price: "", stock: "1", supplier: "" })
      setStep("found"); playBeep("ok")
    } else {
      setStep(r.status === "notfound" ? "notfound" : r.status === "offline" ? "offline" : r.status === "quota" ? "quota" : "error")
      playBeep("error")
    }
  }, [])

  useEffect(() => {
    if (!open || !request) return
    const id = setTimeout(() => void run(request.code), 0) // scanner USB : lancement différé hors du rendu
    return () => clearTimeout(id)
  }, [open, request, run])
  const setOpen = (o: boolean) => { if (!o) { reset(); setDone('') } onOpenChange(o) }

  const importNow = async () => {
    if (!info || !f.name.trim()) { setMsg("Indiquez le nom du produit."); return }
    setBusy(true)
    const image = await localizeImage(info.image)
    const p = productFromInfo(info, { name: f.name, cost: num(f.cost), price: num(f.price), stock: Math.max(0, Math.floor(num(f.stock))), supplierId: f.supplier ? Number(f.supplier) : undefined, image })
    addProduct(p)
    setBusy(false)
    reset()
    setDone(`« ${p.name} » ajouté à Inventra (stock : ${p.stock}). Vous pouvez scanner le suivant.`)
  }

  const editNow = () => {
    if (!info) return
    const p = productFromInfo(info, { name: f.name || displayName(info), cost: num(f.cost), price: num(f.price), stock: Math.max(0, Math.floor(num(f.stock))), supplierId: f.supplier ? Number(f.supplier) : undefined })
    setOpen(false)
    onEdit(p, `Reconnu via ${info.source} : vérifiez les informations, puis enregistrez.`)
  }

  const manual = () => {
    setOpen(false)
    onManual({ barcode: code?.code ?? "" }, "Code-barres prérempli : complétez le nom, le prix et le stock.")
  }

  const addToStock = () => {
    if (!local) return
    const q = Math.floor(num(addQty))
    if (q <= 0) return
    const fresh = useData.getState().products.find((p) => p.id === local.id) ?? local
    updateProduct(withPurchase({ ...fresh, stock: fresh.stock + q }, q, "Entrée de stock (scan)"))
    const name = fresh.name
    reset()
    setDone(`+${q} en stock pour « ${name} ».`)
  }

  const onPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    setStep("loading")
    const c = await decodeBarcodeFromPhoto(file)
    if (c) { await run(c); return }
    let image = ""
    try { image = await compressImage(file) } catch { /* ignoré */ }
    setOpen(false)
    onManual({ image }, "Aucun code-barres lisible sur la photo : elle sert d'image du produit. Complétez la fiche.")
  }

  const failed = res?.reports.filter((r) => r.status !== "notfound" && r.status !== "found" && r.status !== "skipped") ?? []

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!busy) setOpen(o) }}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><ScanLine size={18} />Scanner et reconnaître le produit</DialogTitle></DialogHeader>
        <input ref={photoRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onPhoto} />

        {code && step !== "scan" && (
          <div className="rounded-md border bg-muted/40 px-3 py-2 text-sm flex items-center justify-between gap-2" data-testid="detected-code">
            <span className="text-muted-foreground">Code-barres détecté</span>
            <span className="font-mono font-semibold">{code.raw}<span className="ml-2 text-xs font-normal text-muted-foreground">{code.type}</span></span>
          </div>
        )}
        {code && !code.valid && step !== "scan" && step !== "local" && (
          <p className="text-xs text-amber-600 flex items-center gap-1"><AlertTriangle size={12} />La clé de contrôle de ce code est incorrecte : il est peut-être mal lu. Rescannez-le si le résultat semble faux.</p>
        )}

        {step === "scan" && (
          <div className="space-y-3">
            {done && <p className="text-sm text-green-600 flex items-start gap-2" data-testid="import-done"><CheckCircle2 size={16} className="mt-0.5 shrink-0" />{done}</p>}
            {msg && <p className="text-sm text-destructive">{msg}</p>}
            {camera ? (
              <CameraScanner onScan={(c) => run(c)} onClose={() => setCamera(false)} className="mx-auto" />
            ) : (
              <>
                <p className="text-sm text-muted-foreground">Scannez avec la caméra, avec un scanner USB / Bluetooth (le curseur est déjà dans le champ), ou tapez le code. Inventra cherche d&apos;abord dans votre base, puis dans les bases externes.</p>
                <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) void run(typed) }}>
                  <Input autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Code-barres ou ISBN" inputMode="numeric" aria-label="Code-barres" />
                  <Button type="submit" variant="outline" className="gap-1"><Search size={16} />Chercher</Button>
                </form>
                <Button className="w-full gap-2" onClick={() => setCamera(true)}><Camera size={16} />Scanner avec la caméra</Button>
                <Button variant="outline" className="w-full gap-2" onClick={() => photoRef.current?.click()}><ImageIcon size={16} />Photo du code-barres</Button>
                <QuotaLine />
              </>
            )}
          </div>
        )}

        {step === "loading" && (
          <div className="flex items-center gap-3 py-8 justify-center text-sm" data-testid="lookup-loading"><Loader2 className="animate-spin" size={18} />Recherche du produit dans Inventra puis dans les bases externes…</div>
        )}

        {step === "local" && local && (
          <div className="space-y-3" data-testid="result-local">
            <p className="text-sm flex items-center gap-2"><CheckCircle2 size={16} className="text-green-600" />Produit déjà dans Inventra</p>
            <div className="flex gap-3 items-center">
              {local.image && <img src={local.image} alt="" className="h-16 w-16 rounded-md object-cover border" />}
              <div className="text-sm"><div className="font-semibold">{local.name}</div><div className="text-muted-foreground">Stock : {local.stock} · Source : base locale</div></div>
            </div>
            <div className="flex gap-2 items-center">
              <Input value={addQty} onChange={(e) => setAddQty(e.target.value)} inputMode="numeric" className="w-20" aria-label="Quantité à ajouter" />
              <Button onClick={addToStock} className="flex-1">Ajouter au stock</Button>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => { setOpen(false); onEdit(local, `Produit déjà enregistré : « ${local.name} ».`) }}>Modifier</Button>
              <Button variant="ghost" className="flex-1" onClick={reset}>Scanner un autre</Button>
            </div>
          </div>
        )}

        {step === "found" && info && (
          <div className="space-y-3" data-testid="result-found">
            <p className="text-sm flex items-center gap-2"><CheckCircle2 size={16} className="text-green-600" />Produit trouvé{res?.fromCache ? " (mémorisé sur cet appareil)" : ""} · Source : <strong data-testid="result-source">{info.source}</strong></p>
            <div className="flex gap-3">
              {info.image && <img src={info.image} alt="" referrerPolicy="no-referrer" className="h-20 w-20 rounded-md object-contain border bg-white shrink-0" />}
              <div className="text-sm min-w-0">
                <div className="font-semibold break-words">{displayName(info)}</div>
                <div className="text-muted-foreground">{[info.brand, info.category, info.subcategory].filter(Boolean).join(" · ")}</div>
                {info.reference && <div className="text-xs text-muted-foreground">Réf. fabricant : {info.reference}</div>}
              </div>
            </div>
            {(info.description || info.specs) && (
              <details className="text-xs text-muted-foreground">
                <summary className="cursor-pointer">Informations récupérées</summary>
                {info.description && <p className="mt-1">{info.description}</p>}
                {info.specs && <ul className="mt-1 space-y-0.5">{Object.entries(info.specs).map(([k, v]) => <li key={k}><span className="font-medium">{k} :</span> {v}</li>)}</ul>}
              </details>
            )}
            <label className="block text-sm space-y-1"><span className="text-muted-foreground">Nom du produit</span>
              <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
            <div className="grid grid-cols-3 gap-2 text-sm">
              <label className="space-y-1"><span className="text-muted-foreground">Prix d&apos;achat</span><Input value={f.cost} onChange={(e) => setF({ ...f, cost: e.target.value })} inputMode="decimal" placeholder="0" aria-label="Prix d'achat" /></label>
              <label className="space-y-1"><span className="text-muted-foreground">Prix de vente</span><Input value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} inputMode="decimal" placeholder="0" aria-label="Prix de vente" /></label>
              <label className="space-y-1"><span className="text-muted-foreground">Stock</span><Input value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value })} inputMode="numeric" aria-label="Stock" /></label>
            </div>
            <label className="block text-sm space-y-1"><span className="text-muted-foreground">Fournisseur</span>
              <select value={f.supplier} onChange={(e) => setF({ ...f, supplier: e.target.value })} aria-label="Fournisseur"
                className="w-full h-9 px-3 text-sm rounded-md border bg-background/50 focus:outline-none focus:ring-1 focus:ring-primary">
                <option value="">— Aucun —</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select></label>
            {msg && <p className="text-sm text-destructive">{msg}</p>}
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={importNow} disabled={busy} className="col-span-2 gap-2">{busy && <Loader2 className="animate-spin" size={16} />}Importer dans Inventra</Button>
              <Button variant="outline" onClick={editNow}>Modifier</Button>
              <Button variant="outline" onClick={manual}>Créer manuellement</Button>
            </div>
            <p className="text-[11px] text-muted-foreground">{sourceLicense(info.source)}</p>
          </div>
        )}

        {step === "notfound" && (
          <div className="space-y-3" data-testid="result-notfound">
            <p className="text-sm flex items-start gap-2"><PackageSearch size={18} className="mt-0.5 shrink-0" />{NOT_FOUND_MESSAGE}</p>
            {res?.partial && <p className="text-xs text-muted-foreground">Certaines bases n&apos;ont pas répondu ({failed.map((r) => r.name).join(", ")}) : le produit existe peut-être ailleurs. Vous pouvez réessayer.</p>}
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={manual} className="col-span-2">Créer manuellement</Button>
              {res?.partial && <Button variant="outline" onClick={() => code && run(code.raw)}>Réessayer</Button>}
              <Button variant="ghost" onClick={reset} className={res?.partial ? "" : "col-span-2"}>Scanner un autre</Button>
            </div>
          </div>
        )}

        {step === "offline" && (
          <div className="space-y-3" data-testid="result-offline">
            <p className="text-sm flex items-start gap-2"><WifiOff size={18} className="mt-0.5 shrink-0" />Pas de connexion Internet : la recherche dans les bases externes est impossible pour l&apos;instant. Vous pouvez créer la fiche manuellement, le code-barres est conservé.</p>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={manual} className="col-span-2">Créer manuellement</Button>
              <Button variant="outline" onClick={() => code && run(code.raw)}>Réessayer</Button>
              <Button variant="ghost" onClick={reset}>Scanner un autre</Button>
            </div>
          </div>
        )}

        {step === "quota" && (
          <div className="space-y-3" data-testid="result-quota">
            <p className="text-sm flex items-start gap-2"><AlertTriangle size={18} className="mt-0.5 shrink-0" />Vous avez utilisé vos {quotaStatus().limit} reconnaissances de produits de la semaine. Elles reviennent {quotaStatus().resets}. La recherche dans votre base et la création manuelle restent disponibles.</p>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={manual} className="col-span-2">Créer manuellement</Button>
              <Button variant="ghost" onClick={reset} className="col-span-2">Scanner un autre</Button>
            </div>
          </div>
        )}

        {step === "error" && (
          <div className="space-y-3" data-testid="result-error">
            <p className="text-sm flex items-start gap-2"><AlertTriangle size={18} className="mt-0.5 shrink-0" />Les bases externes n&apos;ont pas répondu (réseau lent, délai dépassé ou limite de requêtes atteinte). Le scanner reste utilisable : réessayez, ou créez la fiche manuellement.</p>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={manual} className="col-span-2">Créer manuellement</Button>
              <Button variant="outline" onClick={() => code && run(code.raw)}>Réessayer</Button>
              <Button variant="ghost" onClick={reset}>Scanner un autre</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
