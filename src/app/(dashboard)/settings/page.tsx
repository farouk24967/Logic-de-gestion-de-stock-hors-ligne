"use client"

import Link from "next/link"
import { useState, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PresetPicker } from "@/components/preset-picker"
import { applyPresets } from "@/lib/apply-preset"
import { presetIds } from "@/lib/business-presets"
import { CategoryPicker } from "@/components/category-picker"
import { useAuth, useData, StoreSettings, FEATURES, featureOn } from "@/lib/store"
import { loadModule, saveModule } from "@/lib/modules-data"
import { usePrefs } from "@/lib/menu-prefs"
import { SEASONAL_PREVIEW_KEY } from "@/components/seasonal-ui"
import { MENU_ITEMS, WIDGETS, type UserPrefs } from "@/lib/prefs"
import { Package, User, Camera, Globe, Mail, ExternalLink, MessageCircle, Share2, Trash2, Save, Download, Upload, UtensilsCrossed, ShoppingBag, Truck, Factory, Check, Pill, LayoutGrid, Palette } from "lucide-react"

export default function SettingsPage() {
  const router = useRouter()
  const { user, deleteAccount } = useAuth()
  const { settings, updateSettings } = useData()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState<StoreSettings>({ ...settings })
  const [jobs, setJobs] = useState<string[]>(presetIds(settings))
  const [saved, setSaved] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [profilePic, setProfilePic] = useState("")
  const [menuPrefs, setMenuPrefs] = useState<UserPrefs>(usePrefs.getState().prefs)
  const [menuMsg, setMenuMsg] = useState("")
  const [seasonalPreview, setSeasonalPreview] = useState("auto")
  const [hijriOffset, setHijriOffset] = useState("0")
  useEffect(() => {
    setSeasonalPreview(localStorage.getItem(SEASONAL_PREVIEW_KEY) ?? "auto")
    setHijriOffset(localStorage.getItem("inventra:hijri-date-offset:v1") ?? "0")
  }, [])
  const updateSeasonalPreview = (value: string) => {
    setSeasonalPreview(value)
    if (value === "auto") localStorage.removeItem(SEASONAL_PREVIEW_KEY)
    else localStorage.setItem(SEASONAL_PREVIEW_KEY, value)
    window.dispatchEvent(new Event("inventra-seasonal-preview"))
  }
  const updateHijriOffset = (value: string) => {
    setHijriOffset(value)
    localStorage.setItem("inventra:hijri-date-offset:v1", value)
    window.dispatchEvent(new Event("inventra-seasonal-preview"))
  }

  const handleSave = () => {
    updateSettings(form)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  // Menus et blocs visibles : enregistrés pour ce compte, appliqués tout de suite
  const toggleMenu = (href: string) => {
    const hidden = menuPrefs.hiddenMenus
    setMenuPrefs({ ...menuPrefs, hiddenMenus: hidden.includes(href) ? hidden.filter((x) => x !== href) : [...hidden, href] })
  }
  const toggleWidget = (id: string) => {
    const hidden = menuPrefs.hiddenWidgets
    setMenuPrefs({ ...menuPrefs, hiddenWidgets: hidden.includes(id) ? hidden.filter((x) => x !== id) : [...hidden, id] })
  }
  const saveMenuPrefs = async () => {
    if (!user) return
    const current = await loadModule<UserPrefs>(user.id, "prefs", menuPrefs)
    const next = { ...current, ...menuPrefs }
    await saveModule(user.id, "prefs", next)
    usePrefs.getState().setPrefs(next)
    setMenuMsg("Enregistré. Le menu et le tableau de bord sont mis à jour.")
  }

  const handleProfilePic = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = (e.target as HTMLInputElement).files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setProfilePic(reader.result as string)
    reader.readAsDataURL(file)
  }

  const handleDeleteAccount = async () => {
    if (!user) return
    const ok = await deleteAccount()
    localStorage.removeItem(`app_data_${user.id}`)
    localStorage.removeItem(`backup_app_data_${user.id}`)
    localStorage.removeItem("app_current_user")
    if (ok) router.replace("/login/")
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Paramètres</h2>
          <p className="text-muted-foreground mt-1">Gérez votre magasin, profil et préférences.</p>
        </div>
        <Button onClick={handleSave} className="gap-2">
          <Save size={16} /> {saved ? "Enregistré !" : "Enregistrer"}
        </Button>
      </div>

      <nav aria-label="Sections des paramètres" className="sticky top-0 z-20 -mx-1 flex gap-2 overflow-x-auto bg-background/95 px-1 py-2">
        {[
          ["#settings-profile", "Profil"],
          ["#settings-store", "Magasin"],
          ["#settings-holidays", "Fêtes"],
          ["#settings-menus", "Menus"],
          ["#settings-features", "Fonctions"],
          ["#settings-business", "Activité"],
          ["#settings-backup", "Sauvegarde"],
        ].map(([href, label]) => <a key={href} href={href} className="shrink-0 rounded-full border bg-card px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary">{label}</a>)}
      </nav>

      <div className="grid gap-4">
        {/* Profile Section */}
        <Card id="settings-profile" className="scroll-mt-20 bg-card/70">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><User className="h-5 w-5 text-primary" />Profil Utilisateur</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-6">
              <div className="relative">
                <div className="h-20 w-20 rounded-full bg-primary/20 flex items-center justify-center text-2xl font-bold text-primary overflow-hidden">
                  {profilePic ? (
                    <img src={profilePic} alt="" className="h-full w-full object-cover" />
                  ) : (
                    user?.username.slice(0, 2).toUpperCase()
                  )}
                </div>
                <button onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 h-7 w-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                  <Camera size={12} />
                </button>
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleProfilePic} className="hidden" />
              </div>
              <div>
                <p className="font-medium text-lg">{user?.username}</p>
                <p className="text-sm text-muted-foreground">ID: {user?.id}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Store Info */}
        <Card id="settings-store" className="scroll-mt-20 bg-card/70">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Package className="h-5 w-5 text-primary" />Informations du Magasin</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-xl border bg-muted flex items-center justify-center overflow-hidden">
                {form.logo ? (
                  <img src={form.logo} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Package className="h-6 w-6 text-muted-foreground" />
                )}
              </div>
              <Button variant="outline" size="sm" onClick={() => {
                const input = document.createElement("input")
                input.type = "file"
                input.accept = "image/*"
                input.onchange = (e) => {
                  const file = (e.target as HTMLInputElement).files?.[0]
                  if (file) {
                    const reader = new FileReader()
                    reader.onload = () => setForm({ ...form, logo: reader.result as string })
                    reader.readAsDataURL(file)
                  }
                }
                input.click()
              }}>Changer le logo</Button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Nom du magasin</label>
                <Input value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Email</label>
                <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="contact@magasin.com" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Téléphone</label>
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+213 5X XX XX XX" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Adresse</label>
                <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Adresse du magasin" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Langue</label>
                <select value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}
                  className="w-full h-10 px-3 text-sm rounded-md border border-input bg-background text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <option value="fr">Français</option>
                  <option value="ar">العربية</option>
                  <option value="en">English</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Devise</label>
                <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}
                  className="w-full h-9 px-3 text-sm rounded-md border bg-background/50">
                  <option value="DZD">Dinar Algérien (DA)</option>
                  <option value="EUR">Euro (€)</option>
                  <option value="USD">Dollar ($)</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card id="settings-holidays" className="scroll-mt-20 bg-card/70">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Palette className="h-5 w-5 text-primary" />Thèmes des fêtes et occasions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">Le mode automatique suit les dates. Choisissez une fête pour prévisualiser immédiatement sa bannière et son habillage dans les menus. Ce réglage est enregistré sur cet appareil.</p>
              <label className="block space-y-2">
                <span className="text-sm font-medium">Occasion à afficher</span>
                <select value={seasonalPreview} onChange={(e) => updateSeasonalPreview(e.target.value)} className="h-11 w-full rounded-md border border-input bg-background text-foreground px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <option value="auto">Automatique (calendrier)</option>
                  <option value="off">Désactiver les décorations saisonnières</option>
                  <option value="ramadan">Ramadan</option>
                  <option value="ramadan-last-ten">Les dix dernières nuits du Ramadan</option>
                  <option value="eid-fitr">Aïd el-Fitr</option>
                  <option value="dhul-hijjah">Dhul Hijjah</option>
                  <option value="arafah">Jour de Arafat</option>
                  <option value="eid-adha">Aïd el-Adha</option>
                  <option value="hijri-new-year">Nouvel an hégirien</option>
                  <option value="ashura">Achoura</option>
                  <option value="mawlid">Mawlid Nabawi</option>
                  <option value="isra-miraj">Isra et Mi'raj</option>
                  <option value="mid-shaban">Mi-Chaabane</option>
                  <option value="new-year">Nouvel an grégorien</option>
                  <option value="yennayer">Yennayer — 12 janvier</option>
                  <option value="labour-day">Fête du Travail — 1er mai</option>
                  <option value="victory-day">Journée de la Victoire — 19 mars</option>
                  <option value="remembrance-day">Journée nationale de la Mémoire — 8 mai</option>
                  <option value="independence-day">Fête de l'Indépendance — 5 juillet</option>
                  <option value="national-mujahid-day">Journée du Moudjahid — 20 août</option>
                  <option value="revolution-day">Anniversaire de la Révolution — 1er novembre</option>
                </select>
              </label>
              <p className="text-xs text-muted-foreground">La sélection manuelle sert à tester le design. Revenez sur « Automatique » pour réactiver le calendrier.</p>
              <label className="block space-y-2">
                <span className="text-sm font-medium">Ajustement du calendrier hégirien</span>
                <select value={hijriOffset} onChange={(e) => updateHijriOffset(e.target.value)} className="h-11 w-full rounded-md border border-input bg-background text-foreground px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <option value="-2">-2 jours</option><option value="-1">-1 jour</option><option value="0">Aucun ajustement</option><option value="1">+1 jour</option><option value="2">+2 jours</option>
                </select>
              </label>
              <p className="text-xs text-muted-foreground">Ajustez la date calculée pour l'aligner avec l'annonce locale en Algérie. Ce réglage reste enregistré sur cet appareil.</p>
            </CardContent>
          </Card>

        {/* Menus et tableau de bord : ce que vous voulez voir */}
        <Card id="settings-menus" className="scroll-mt-20 bg-card/70">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><LayoutGrid className="h-5 w-5 text-primary" />Menus et tableau de bord</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <p className="text-sm text-muted-foreground">Cochez les menus et les blocs que vous voulez voir. Décochez ceux que vous ne voulez pas. Rien n&apos;est supprimé : vous pouvez les réafficher à tout moment.</p>

            <div>
              <p className="text-sm font-medium mb-2">Menus visibles</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {MENU_ITEMS.map((m) => (
                  <label key={m.href} className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50 text-sm">
                    <input type="checkbox" checked={!menuPrefs.hiddenMenus.includes(m.href)} onChange={() => toggleMenu(m.href)} />
                    {m.label}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-medium mb-2">Blocs du tableau de bord</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {WIDGETS.map((w) => (
                  <label key={w.id} className="flex items-start gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50 text-sm">
                    <input type="checkbox" className="mt-1" checked={!menuPrefs.hiddenWidgets.includes(w.id)} onChange={() => toggleWidget(w.id)} />
                    <span>
                      <span className="block font-medium">{w.label}</span>
                      <span className="block text-xs text-muted-foreground">{w.desc}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Button onClick={saveMenuPrefs} className="gap-2"><Save size={16} /> Enregistrer ces choix</Button>
              {menuMsg && <span className="text-sm">{menuMsg}</span>}
            </div>
          </CardContent>
        </Card>

        {/* Business Type */}
        <Card id="settings-features" className="scroll-mt-20 bg-card/70">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Check className="h-5 w-5 text-primary" />Options du logiciel</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm text-muted-foreground mb-2">Activez ou masquez des fonctions. Vos données ne sont jamais supprimées en désactivant une option.</p>
            {FEATURES.map((f) => {
              const on = featureOn(form, f.key)
              return (
                <button key={f.key} type="button" onClick={() => setForm({ ...form, features: { ...form.features, [f.key]: !on } })}
                  className="w-full flex items-center justify-between gap-3 p-3 rounded-lg border text-left hover:bg-muted/50">
                  <span>
                    <span className="block text-sm font-medium">{f.label}</span>
                    <span className="block text-xs text-muted-foreground">{f.desc}</span>
                  </span>
                  <span className={`shrink-0 h-6 w-11 rounded-full p-0.5 transition-colors ${on ? "bg-primary" : "bg-muted"}`}>
                    <span className={`block h-5 w-5 rounded-full bg-white transition-transform ${on ? "translate-x-5" : ""}`} />
                  </span>
                </button>
              )
            })}
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Check className="h-5 w-5 text-primary" />Programme de fidélité</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">Configurez les points gagnés à chaque achat et les réductions que le client peut utiliser à la caisse. Les réglages sont conservés avec les données locales de votre magasin.</p>
            {(() => {
              const loyalty = form.loyalty ?? { enabled: true, spendPerPoint: 100, rewardPoints: 100, rewards: [
                { id: "reward-5", label: "Réduction 5 %", type: "percentage" as const, value: 5 },
                { id: "reward-10", label: "Réduction 10 %", type: "percentage" as const, value: 10 },
                { id: "reward-500", label: "Réduction 500 DA", type: "fixed" as const, value: 500 },
              ] }
              const updateLoyalty = (patch: Partial<typeof loyalty>) => setForm((current) => ({ ...current, loyalty: { ...loyalty, ...patch } }))
              return <>
                <button type="button" onClick={() => updateLoyalty({ enabled: !loyalty.enabled })}
                  className="w-full flex items-center justify-between gap-3 rounded-lg border p-3 text-left hover:bg-muted/50">
                  <span><span className="block text-sm font-medium">Activer le programme</span><span className="block text-xs text-muted-foreground">Attribuer et utiliser des points de fidélité</span></span>
                  <span className={`h-6 w-11 rounded-full p-0.5 transition-colors ${loyalty.enabled ? "bg-primary" : "bg-muted"}`}><span className={`block h-5 w-5 rounded-full bg-white transition-transform ${loyalty.enabled ? "translate-x-5" : ""}`} /></span>
                </button>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1"><label className="text-sm font-medium">Montant dépensé pour 1 point (DA)</label><Input type="number" min="1" value={loyalty.spendPerPoint} onChange={(e) => updateLoyalty({ spendPerPoint: Math.max(1, Number(e.target.value) || 1) })} /></div>
                  <div className="space-y-1"><label className="text-sm font-medium">Points nécessaires pour une récompense</label><Input type="number" min="1" value={loyalty.rewardPoints} onChange={(e) => updateLoyalty({ rewardPoints: Math.max(1, Number(e.target.value) || 1) })} /></div>
                </div>
                <div className="space-y-3">
                  <p className="text-sm font-semibold">Réductions disponibles (2 à 3 choix)</p>
                  {loyalty.rewards.slice(0, 3).map((reward, index) => (
                    <div key={reward.id} className="grid grid-cols-1 sm:grid-cols-[1fr_150px_110px] gap-2 rounded-lg border p-3">
                      <div className="space-y-1"><label className="text-xs text-muted-foreground">Nom de la récompense</label><Input value={reward.label} onChange={(e) => updateLoyalty({ rewards: loyalty.rewards.map((item, i) => i === index ? { ...item, label: e.target.value } : item) })} /></div>
                      <div className="space-y-1"><label className="text-xs text-muted-foreground">Type de réduction</label><select value={reward.type} onChange={(e) => updateLoyalty({ rewards: loyalty.rewards.map((item, i) => i === index ? { ...item, type: e.target.value as "percentage" | "fixed" } : item) })} className="w-full h-9 rounded-md border bg-background px-3 text-sm"><option value="percentage">Pourcentage (%)</option><option value="fixed">Montant (DA)</option></select></div>
                      <div className="space-y-1"><label className="text-xs text-muted-foreground">Valeur</label><Input type="number" min="0" max={reward.type === "percentage" ? 100 : undefined} value={reward.value} onChange={(e) => updateLoyalty({ rewards: loyalty.rewards.map((item, i) => i === index ? { ...item, value: Math.max(0, Number(e.target.value) || 0) } : item) })} /></div>
                    </div>
                  ))}
                </div>
              </>
            })()}
            <p className="text-xs text-muted-foreground">Les clients conservent leurs points existants. Désactiver le programme ne supprime aucun historique.</p>
          </CardContent>
        </Card>

        <Card id="settings-business" className="scroll-mt-20 bg-card/70">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Package className="h-5 w-5 text-primary" />Mon commerce</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">Les métiers choisis décident des types de produits, des champs, des options et des modules affichés. Vos produits ne sont jamais supprimés.</p>
            <PresetPicker value={jobs} onChange={setJobs} />
            <Button type="button" onClick={() => { applyPresets(jobs); setForm((f) => ({ ...f, ...useData.getState().settings })) }} disabled={jobs.length === 0}>Appliquer ces métiers</Button>
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Package className="h-5 w-5 text-primary" />Mes catégories</CardTitle>
          </CardHeader>
          <CardContent>
            <CategoryPicker onApplied={() => setForm((f) => ({ ...f, categoriesChosen: true }))} />
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Package className="h-5 w-5 text-primary" />Type d&apos;activité</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">Activez un ou plusieurs métiers : leurs modules apparaissent dans tout le logiciel.</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { type: "retail" as const, label: "Commerce", icon: ShoppingBag, desc: "Stock classique, POS" },
                { type: "restaurant" as const, label: "Restaurant", icon: UtensilsCrossed, desc: "Menu, Tables" },
                { type: "ecommerce" as const, label: "E-commerce", icon: ShoppingBag, desc: "Canaux, Réappro" },
                { type: "logistics" as const, label: "Logistique", icon: Truck, desc: "Entrepôts, Expéditions" },
                { type: "industrial" as const, label: "Industriel", icon: Factory, desc: "BOM, Lots & Séries" },
                { type: "pharma" as const, label: "Pharmacie", icon: Pill, desc: "Médicaments, Lots" },
              ].map((bt) => {
                const Icon = bt.icon
                const active = form.modules?.length ? form.modules : [form.businessType]
                const selected = active.includes(bt.type)
                return (
                  <button key={bt.type} type="button" onClick={() => {
                    const next = selected ? active.filter((x) => x !== bt.type) : [...active, bt.type]
                    if (next.length === 0) return // au moins un métier
                    setForm({ ...form, modules: next, businessType: next[0] })
                  }}
                    className={`flex flex-col items-center gap-2 p-4 rounded-xl border text-center transition-all cursor-pointer ${
                      selected ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted/50"
                    }`}>
                    <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                      selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                    }`}>
                      <Icon size={20} />
                    </div>
                    <span className="text-sm font-medium">{bt.label}</span>
                    <span className="text-[11px] text-muted-foreground">{bt.desc}</span>
                    {selected && <Check size={14} className="text-primary" />}
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Social Media */}
        <Card className="bg-card/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Globe className="h-5 w-5 text-primary" />Réseaux Sociaux & Contact</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium flex items-center gap-2"><ExternalLink size={14} /> Facebook</label>
                    <Input value={form.facebook} onChange={(e) => setForm({ ...form, facebook: e.target.value })} placeholder="https://facebook.com/..." />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium flex items-center gap-2"><Share2 size={14} /> Instagram</label>
                    <Input value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} placeholder="https://instagram.com/..." />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium flex items-center gap-2"><ExternalLink size={14} /> Twitter / X</label>
                    <Input value={form.twitter} onChange={(e) => setForm({ ...form, twitter: e.target.value })} placeholder="https://twitter.com/..." />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium flex items-center gap-2"><Globe size={14} /> TikTok</label>
                    <Input value={form.tiktok} onChange={(e) => setForm({ ...form, tiktok: e.target.value })} placeholder="https://tiktok.com/..." />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium flex items-center gap-2"><MessageCircle size={14} /> WhatsApp</label>
                    <Input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder="+213 5X XX XX XX" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium flex items-center gap-2"><Mail size={14} /> Email contact</label>
                    <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@exemple.com" />
                  </div>
            </div>
          </CardContent>
        </Card>

        {/* Backup */}
        <Card id="settings-backup" className="scroll-mt-20 bg-card/70">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Download className="h-5 w-5 text-primary" />Sauvegarde & Restauration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">Créez un fichier de sauvegarde complet de vos données, ou restaurez-en un, depuis la page Sauvegarde.</p>
            <Link href="/sauvegarde"><Button variant="outline" className="gap-2"><Download size={16} /> Ouvrir la page Sauvegarde</Button></Link>
          </CardContent>
        </Card>

        {/* Danger Zone */}
        <Card className="bg-card/50 border-destructive/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive"><Trash2 className="h-5 w-5" />Zone de Danger</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">Efface toutes les données de ce compte sur cet appareil (produits, ventes, clients…). Votre identifiant reste valable. Action irréversible : faites d'abord une sauvegarde.</p>
            {!showDeleteConfirm ? (
              <Button variant="destructive" onClick={() => setShowDeleteConfirm(true)}>Effacer toutes mes données</Button>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-destructive">Êtes-vous sûr ?</span>
                <Button variant="destructive" onClick={handleDeleteAccount}>Confirmer</Button>
                <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>Annuler</Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
