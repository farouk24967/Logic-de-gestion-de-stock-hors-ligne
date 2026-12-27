"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Store, UtensilsCrossed, ShoppingBag, Truck, Factory, Pill } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useData, type BusinessType } from "@/lib/store"
import { useLang, type Lang } from "@/lib/i18n"
import { CURRENCIES, type CurrencyCode } from "@/lib/money"

const TYPES: { type: BusinessType; label: string; desc: string; icon: LucideIcon }[] = [
  { type: "retail", label: "Commerce général", desc: "Stock, caisse, produits", icon: Store },
  { type: "restaurant", label: "Restaurant / Café", desc: "Menu, tables", icon: UtensilsCrossed },
  { type: "ecommerce", label: "E-commerce", desc: "Vente en ligne, canaux", icon: ShoppingBag },
  { type: "logistics", label: "Logistique", desc: "Entrepôts, expéditions", icon: Truck },
  { type: "industrial", label: "Industriel", desc: "Nomenclatures, lots", icon: Factory },
  { type: "pharma", label: "Pharmacie", desc: "Médicaments, lots", icon: Pill },
]

const LANGS: { code: Lang; label: string }[] = [
  { code: "fr", label: "Français" },
  { code: "ar", label: "العربية" },
]

const inputClass = "h-10 w-full rounded-md border bg-background px-3 text-sm"

export default function BienvenuePage() {
  const router = useRouter()
  const settings = useData((s) => s.settings)
  const updateSettings = useData((s) => s.updateSettings)
  const [form, setForm] = useState({
    storeName: settings.storeName === "Mon Magasin" ? "" : settings.storeName,
    email: settings.email,
    phone: settings.phone,
    address: settings.address,
    currency: (settings.currency || "DZD") as CurrencyCode,
    language: (settings.language === "ar" ? "ar" : "fr") as Lang,
    businessType: settings.businessType,
  })
  const [error, setError] = useState("")

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }))

  const save = () => {
    if (!form.storeName.trim()) { setError("Le nom de la boutique est obligatoire."); return }
    updateSettings({ ...settings, ...form, storeName: form.storeName.trim(), onboarded: true })
    useLang.getState().setLang(form.language)
    router.replace("/")
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Bienvenue !</h2>
        <p className="text-muted-foreground mt-1">Quelques informations pour configurer votre espace. Vous pourrez tout modifier dans les paramètres.</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Votre boutique</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div>
            <label className="text-sm font-medium">Nom de la boutique *</label>
            <input className={inputClass} value={form.storeName} onChange={(e) => set("storeName", e.target.value)} placeholder="Ex. Café du Centre" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium">Téléphone</label>
              <input className={inputClass} value={form.phone} onChange={(e) => set("phone", e.target.value)} />
            </div>
            <div>
              <label className="text-sm font-medium">Email</label>
              <input className={inputClass} type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">Adresse</label>
            <input className={inputClass} value={form.address} onChange={(e) => set("address", e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Langue et devise</CardTitle></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Langue</label>
            <select className={inputClass} value={form.language} onChange={(e) => set("language", e.target.value as Lang)}>
              {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Devise</label>
            <select className={inputClass} value={form.currency} onChange={(e) => set("currency", e.target.value as CurrencyCode)}>
              {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Type de commerce</CardTitle></CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          {TYPES.map((t) => {
            const selected = form.businessType === t.type
            return (
              <button key={t.type} type="button" onClick={() => set("businessType", t.type)}
                className={`flex items-center gap-3 rounded-lg border p-3 text-left transition ${selected ? "border-primary bg-primary/5" : "hover:bg-muted/50"}`}>
                <t.icon size={20} />
                <span>
                  <span className="block text-sm font-medium">{t.label}</span>
                  <span className="block text-xs text-muted-foreground">{t.desc}</span>
                </span>
              </button>
            )
          })}
        </CardContent>
      </Card>

      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button className="w-full" onClick={save}>Commencer</Button>
    </div>
  )
}
