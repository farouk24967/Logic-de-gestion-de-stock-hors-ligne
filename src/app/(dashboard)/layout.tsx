"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import {
  Package, LayoutDashboard, Users, ShoppingCart, Settings, Truck,
  Briefcase, FileText, LogOut, Tag, Percent, Bell,
  TrendingDown, Sparkles, UtensilsCrossed, Sofa, Globe, Warehouse,
  Factory, Barcode, BarChart3, Pill, Activity, Receipt, Menu, Database,
  Languages, HardDrive, ChevronDown
  , Printer, Wallet, CalendarClock, ClipboardCheck, LifeBuoy, Wrench, CalendarRange, BookOpen, CalendarDays, Palette, Sunrise
} from "lucide-react"
import { useTheme } from "next-themes"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { useAuth, useData, initStorage, hasModule, featureOn } from "@/lib/store"
import { SyncStatusIndicator } from "@/components/sync-status"
import { PharmaAlertsBanner } from "@/components/pharma-alerts"
import { BackupReminder } from "@/components/backup-reminder"
import { useT, useLang, useInitLang } from "@/lib/i18n"
import { loadModule } from "@/lib/modules-data"
import { NeonFx } from "@/components/neon-fx"
import { DEFAULT_PREFS, applyPrefs, type UserPrefs } from "@/lib/prefs"
import { usePrefs } from "@/lib/menu-prefs"
import { ErrorBoundary } from "@/components/error-boundary"
import { useNavOpen } from "@/lib/nav-state"
import { repairStoredData } from "@/lib/repair"
import { SeasonalSidebarSkin, SeasonalUi } from "@/components/seasonal-ui"

// Pages interdites selon le rôle (la restriction porte sur l'interface ; les données du compte sont partagées par l'équipe)
const BLOCKED: Record<string, string[]> = {
  vendeur: ["/settings", "/database", "/equipe", "/admin", "/employees", "/expenses", "/analytics", "/suppliers"],
  gerant: ["/settings", "/database", "/equipe", "/admin"],
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  useInitLang()
  const t = useT()
  const { lang, setLang } = useLang()
  const { user, logout, restoreSession, loading } = useAuth()
  const data = useData()
  const { products, notifications, loadUserData, markNotificationRead, clearNotifications, settings } = data
  const [notifOpen, setNotifOpen] = useState(false)
  const notifRef = useRef<HTMLDivElement>(null)
  const { setTheme } = useTheme()

  const [storageReady, setStorageReady] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    initStorage().then(() => {
      setStorageReady(true)
      restoreSession()
    })
  }, [restoreSession])

  useEffect(() => {
    if (!storageReady || loading) return
    if (!user) {
      // Navigation interne (pas de rechargement) : l'application Android ne sait servir que la page d'accueil en accès direct
      router.replace("/login/")
    } else {
      // Répare les données anciennes avant l'affichage (évite les plantages des pages Produits, Clients, Point de vente)
      repairStoredData(user.id).then(() => loadUserData(user.id)).then(() => setLoaded(true))
    }
  }, [user, loading, loadUserData, storageReady, router])

  // Personnalisation de l'utilisateur : thème, couleur, densité, menus et blocs masqués
  useEffect(() => {
    if (!user) return
    loadModule<UserPrefs>(user.id, "prefs", DEFAULT_PREFS).then((p) => {
      const full = { ...DEFAULT_PREFS, ...p }
      usePrefs.getState().setPrefs(full)
      applyPrefs(full, setTheme)
    })
  }, [user, setTheme])

  // Coordonnées saisies sur la page de connexion : enregistrées dans les paramètres du commerce (une seule fois)
  useEffect(() => {
    if (!loaded || !user) return
    try {
      const raw = localStorage.getItem(`inventra_profile_${user.id}`)
      if (!raw) return
      const p = JSON.parse(raw) as { email?: string; whatsapp?: string; wilaya?: string; commune?: string }
      localStorage.removeItem(`inventra_profile_${user.id}`)
      const s = useData.getState().settings
      useData.getState().updateSettings({
        ...s, email: p.email || s.email, whatsapp: p.whatsapp || s.whatsapp, phone: s.phone || p.whatsapp || "",
        wilaya: p.wilaya || s.wilaya, commune: p.commune || s.commune,
        address: s.address || [p.commune, p.wilaya?.replace(/^\d+ - /, "")].filter(Boolean).join(", "),
      })
    } catch {}
  }, [loaded, user])

  // Première connexion de chaque compte propriétaire : page de bienvenue (une seule fois, le réglage est ensuite enregistré)
  useEffect(() => {
    if (!loaded || !user || (user.role ?? "proprietaire") !== "proprietaire") return
    if (data.settings && data.settings.welcomed !== true && pathname !== "/bienvenue" && pathname !== "/bienvenue/") router.replace("/bienvenue/")
  }, [loaded, user, data.settings, pathname, router])

  // Filet de sécurité : si le chargement dure trop, on propose d'aller à la connexion
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setSlow(true), 6000)
    return () => clearTimeout(id)
  }, [])

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false)
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  const role = user?.role ?? "proprietaire"
  const blockedPaths = BLOCKED[role] ?? []
  const forbidden = !!user && (
    blockedPaths.some((b) => pathname === b || pathname.startsWith(b + "/")) ||
    (pathname.startsWith("/admin") && !user.isAdmin) ||
    (pathname.startsWith("/equipe") && role !== "proprietaire")
  )
  useEffect(() => { if (forbidden) router.replace("/") }, [forbidden, router])

  if (!user || forbidden) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-sm text-muted-foreground">
        <span>Chargement…</span>
        {slow && <button className="rounded-md border px-4 py-2 text-foreground" onClick={() => router.replace("/login/")}>Aller à la connexion</button>}
      </div>
    )
  }

  const initials = user.username.slice(0, 2).toUpperCase()
  const customStoreName = settings.storeName?.trim()
  const brandName = customStoreName && customStoreName !== "Mon Magasin" ? customStoreName : "Inventra"
  const brandLogo = settings.logo?.trim()
  const unread = notifications.filter((n) => !n.read).length
  const lowStock = products.filter((p) => p.stock > 0 && p.stock <= p.min_stock)
  const outOfStock = products.filter((p) => p.stock <= 0)



  const renderNav = () => (
    <>
        <nav className="flex-1 px-4 space-y-1 overflow-y-auto pb-4">
          <NavGroup tone="violet" title={t("Vue d'ensemble")} open={["/", "/ai", "/scan", "/analytics", "/journal", "/cloture", "/calendrier", "/personnalisation", "/adhkar", "/database"].includes(pathname)}> 
          <NavItem href="/" icon={<LayoutDashboard size={20} />} label={t("Tableau de Bord")} active={pathname === "/"} />
          <NavItem href="/ai" icon={<Sparkles size={20} />} label={t("Assistant IA")} active={pathname === "/ai"} />
          <NavItem href="/scan" icon={<Barcode size={20} />} label={t("Scan")} active={pathname === "/scan"} />
          <NavItem href="/analytics" icon={<BarChart3 size={20} />} label={t("Analyses")} active={pathname === "/analytics"} />
          <NavItem href="/journal" icon={<BookOpen size={20} />} label={t("Journal")} active={pathname === "/journal"} />
          <NavItem href="/cloture" icon={<ClipboardCheck size={20} />} label={t("Clôture de journée")} active={pathname === "/cloture"} />
          <NavItem href="/calendrier" icon={<CalendarDays size={20} />} label={t("Calendrier commercial")} active={pathname === "/calendrier"} />
          <NavItem href="/personnalisation" icon={<Palette size={20} />} label={t("Personnalisation")} active={pathname === "/personnalisation"} />
          <NavItem href="/adhkar" icon={<Sunrise size={20} />} label={t("Adhkar")} active={pathname === "/adhkar"} />
          <NavItem href="/database" icon={<Database size={20} />} label={t("Base de données")} active={pathname === "/database"} />

          </NavGroup>
          <NavGroup tone="emerald" title={t("Catalogue")} open={["/products", "/categories", "/inventory", "/inventaire", "/peremption", "/etiquettes"].some((path) => pathname.startsWith(path))}>
          <NavItem href="/products" icon={<Package size={20} />} label={t("Produits")} active={pathname === "/products"} badge={outOfStock.length > 0 ? outOfStock.length.toString() : undefined} />
          <NavItem href="/categories" icon={<Tag size={20} />} label={t("Catégories")} active={pathname === "/categories"} />
          <NavItem href="/inventory" icon={<FileText size={20} />} label={t("Stock")} active={pathname === "/inventory"} badge={lowStock.length > 0 ? lowStock.length.toString() : undefined} />
          {featureOn(settings, "inventaire") && <NavItem href="/inventaire" icon={<ClipboardCheck size={20} />} label={t("Inventaire")} active={pathname === "/inventaire"} />}
          {featureOn(settings, "peremption") && <NavItem href="/peremption" icon={<CalendarClock size={20} />} label={t("Péremption")} active={pathname === "/peremption"} />}
          {featureOn(settings, "etiquettes") && <NavItem href="/etiquettes" icon={<Printer size={20} />} label={t("Étiquettes")} active={pathname === "/etiquettes"} />}
          </NavGroup>

          {hasModule(settings, "restaurant") && (
            <NavGroup tone="orange" title={t("Restaurant")} open={pathname.startsWith("/menu") || pathname.startsWith("/tables")}>
              <NavItem href="/menu" icon={<UtensilsCrossed size={20} />} label={t("Menu / Carte")} active={pathname === "/menu"} />
              <NavItem href="/tables" icon={<Sofa size={20} />} label={t("Tables")} active={pathname === "/tables"} />
            </NavGroup>
          )}

          {hasModule(settings, "ecommerce") && (
            <NavGroup tone="sky" title={t("E-commerce")} open={pathname.startsWith("/channels")}>
              <NavItem href="/channels" icon={<Globe size={20} />} label={t("Canaux de vente")} active={pathname === "/channels"} />
            </NavGroup>
          )}

          {hasModule(settings, "logistics") && (
            <NavGroup tone="teal" title={t("Logistique")} open={pathname.startsWith("/warehouses")}>
              <NavItem href="/warehouses" icon={<Warehouse size={20} />} label={t("Entrepôts")} active={pathname === "/warehouses"} />
            </NavGroup>
          )}

          {hasModule(settings, "industrial") && (
            <NavGroup tone="amber" title={t("Industriel")} open={pathname.startsWith("/industrial")}>
              <NavItem href="/industrial" icon={<Factory size={20} />} label={t("Production")} active={pathname === "/industrial"} />
            </NavGroup>
          )}

          {hasModule(settings, "pharma") && (
            <NavGroup tone="rose" title={t("Pharmacie")} open={pathname.startsWith("/pharma")}>
              <NavItem href="/pharma" icon={<Activity size={20} />} label={t("Tableau de Bord")} active={pathname === "/pharma"} />
              <NavItem href="/pharma/stock" icon={<Pill size={20} />} label={t("Stock Médicaments")} active={pathname === "/pharma/stock"} />
              <NavItem href="/pharma/ventes" icon={<Receipt size={20} />} label={t("Historique Ventes")} active={pathname === "/pharma/ventes"} />
            </NavGroup>
          )}

          <NavGroup tone="indigo" title={t("Ventes & Marketing")} open={pathname.startsWith("/pos") || pathname.startsWith("/coupons")}>
          <NavItem href="/pos" icon={<ShoppingCart size={20} />} label={t("Point de Vente")} active={pathname === "/pos"} />
          <NavItem href="/coupons" icon={<Percent size={20} />} label={t("Coupons")} active={pathname === "/coupons"} />
          </NavGroup>

          <NavGroup tone="amber" title={t("Finances")} open={["/expenses", "/interventions", "/location", "/credits"].some((path) => pathname.startsWith(path))}>
          <NavItem href="/expenses" icon={<TrendingDown size={20} />} label={t("Dépenses")} active={pathname === "/expenses"} />
          {settings.extras?.includes("interventions") && <NavItem href="/interventions" icon={<Wrench size={20} />} label={t("Devis & interventions")} active={pathname === "/interventions"} />}
          {settings.extras?.includes("location") && <NavItem href="/location" icon={<CalendarRange size={20} />} label={t("Location")} active={pathname === "/location"} />}
          {featureOn(settings, "credits") && <NavItem href="/credits" icon={<Wallet size={20} />} label={t("Crédits & dettes")} active={pathname === "/credits"} />}
          </NavGroup>

          <NavGroup tone="sky" title={t("CRM")} open={["/customers", "/suppliers", "/employees", "/aide", "/sauvegarde"].some((path) => pathname.startsWith(path))}>
          <NavItem href="/customers" icon={<Users size={20} />} label={t("Clients")} active={pathname === "/customers"} />
          <NavItem href="/suppliers" icon={<Truck size={20} />} label={t("Fournisseurs")} active={pathname === "/suppliers"} />
          {!blockedPaths.includes("/employees") && <NavItem href="/employees" icon={<Briefcase size={20} />} label={t("Employés")} active={pathname === "/employees"} />}
          {role === "proprietaire" && <NavItem href="/equipe" icon={<Users size={20} />} label={t("Comptes utilisateurs")} active={pathname === "/equipe"} />}
          {featureOn(settings, "aide") && <NavItem href="/aide" icon={<LifeBuoy size={20} />} label={t("Aide & formation")} active={pathname === "/aide"} />}
          <NavItem href="/sauvegarde" icon={<HardDrive size={20} />} label={t("Sauvegarde")} active={pathname === "/sauvegarde"} />
          </NavGroup>
        </nav>

        <div className="p-4 mt-auto border-t">
          {!blockedPaths.includes("/settings") && <NavItem href="/settings" icon={<Settings size={20} />} label={t("Paramètres")} active={pathname === "/settings"} />}
        </div>
    </>
  )

  return (
    <div className="inventra-shell flex h-screen w-full bg-muted/20">
      <NeonFx />
      <aside className="inventra-sidebar w-64 flex-col hidden md:flex border-r overflow-hidden"><SeasonalSidebarSkin username={user.username}>
        <div className="p-6 flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 shrink-0 rounded-lg bg-primary/10 flex items-center justify-center overflow-hidden">
            {brandLogo ? (
              <img src={brandLogo} alt={brandName} className="h-full w-full object-contain" />
            ) : (
              <Package className="h-5 w-5 text-primary" />
            )}
          </div>
          <span className="min-w-0 truncate font-bold text-xl tracking-tight" title={brandName}>{brandName}</span>
        </div>
        {renderNav()}
      </SeasonalSidebarSkin></aside>

      <main className="inventra-main flex-1 flex flex-col overflow-hidden">
        <header className="inventra-topbar min-h-16 flex flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-6 border-b bg-background">
          <div className="flex items-center gap-2 sm:gap-4">
            <Sheet>
              <SheetTrigger render={<Button variant="ghost" size="icon" className="md:hidden" />}>
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle Menu</span>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 w-72 flex flex-col overflow-hidden"><SeasonalSidebarSkin username={user.username}>
                <div className="p-6 flex items-center gap-3 border-b min-w-0">
                  <div className="h-9 w-9 shrink-0 rounded-lg bg-primary/10 flex items-center justify-center overflow-hidden">
                    {brandLogo ? (
                      <img src={brandLogo} alt={brandName} className="h-full w-full object-contain" />
                    ) : (
                      <Package className="h-5 w-5 text-primary" />
                    )}
                  </div>
                  <span className="min-w-0 truncate font-bold text-xl tracking-tight" title={brandName}>{brandName}</span>
                </div>
                {renderNav()}
              </SeasonalSidebarSkin></SheetContent>
            </Sheet>
            <h1 className="text-xs sm:text-sm font-medium text-muted-foreground hidden md:block">
              {new Date().toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })}
            </h1>
          </div>
          <div className="flex items-center gap-1 sm:gap-3 min-w-0 flex-wrap justify-end">
            <button type="button" onClick={() => setLang(lang === "ar" ? "fr" : "ar")} title={t("Langue")}
              className="cursor-pointer h-9 px-2 rounded-lg flex items-center gap-1 text-xs text-muted-foreground hover:bg-muted transition-colors">
              <Languages size={16} /><span className="hidden sm:inline">{lang === "ar" ? "FR" : "عربي"}</span>
            </button>
            {/* Sync Status */}
            <SyncStatusIndicator />
            {/* Scan rapide */}
            <Link href="/scan" className="h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted transition-colors" title="Scan code-barres">
              <Barcode size={18} />
            </Link>
            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button type="button" onClick={() => setNotifOpen(!notifOpen)} className="cursor-pointer relative h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted transition-colors">
                <Bell size={18} />
                {unread > 0 && <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">{unread}</span>}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border bg-popover shadow-xl z-50">
                  <div className="flex items-center justify-between p-3 border-b">
                    <span className="text-sm font-medium">Notifications</span>
                    <button type="button" onClick={clearNotifications} className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">Tout effacer</button>
                  </div>
                  <div className="max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-sm text-muted-foreground">Aucune notification</div>
                    ) : (
                      notifications.slice(0, 10).map((n) => (
                        <button key={n.id} type="button" onClick={() => markNotificationRead(n.id)}
                          className={`cursor-pointer w-full text-left p-3 border-b last:border-0 hover:bg-muted/30 transition-colors ${!n.read ? "bg-primary/5" : ""}`}>
                          <p className="text-sm">{n.message}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{new Date(n.date).toLocaleDateString("fr-FR")}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <span className="text-sm text-muted-foreground hidden sm:block">{user.username}</span>
            <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-medium">{initials}</div>
            <button onClick={() => { logout(); router.replace("/login/") }}
              className="cursor-pointer h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors" title="Déconnexion">
              <LogOut size={18} />
            </button>
          </div>
        </header>
        <BackupReminder />
        <SeasonalUi slot="top" />
        {hasModule(settings, "pharma") && <PharmaAlertsBanner />}
        <div className="inventra-content flex-1 overflow-auto p-3 sm:p-6 min-w-0"><SeasonalUi slot="content" /><ErrorBoundary key={pathname}>{children}</ErrorBoundary></div>
      </main>
    </div>
  )
}

const TONES: Record<string, string> = { violet: "#7c3aed", emerald: "#059669", amber: "#d97706", rose: "#e11d48", sky: "#0284c7", teal: "#0d9488", orange: "#ea580c", indigo: "#4f46e5" }

/** Grand menu repliable. `open` = la page affichée est dans ce menu (il s'ouvre alors, mais ne se referme jamais tout seul). */
function NavGroup({ title, open: active = false, tone = "indigo", children }: { title: string; open?: boolean; tone?: string; children: React.ReactNode }) {
  const isOpen = useNavOpen((s) => !!s.open[title])
  const toggle = useNavOpen((s) => s.toggle)
  const reveal = useNavOpen((s) => s.reveal)
  useEffect(() => { useNavOpen.getState().load() }, [])
  useEffect(() => { if (active) reveal(title) }, [active, title, reveal])
  const c = TONES[tone] ?? TONES.indigo
  return (
    <div className="py-0.5">
      <button type="button" onClick={() => toggle(title)} aria-expanded={isOpen}
        className="flex w-full items-center gap-2 rounded-lg py-2 pl-3 pr-2 text-left text-[13px] font-extrabold uppercase tracking-wide transition-colors hover:brightness-95"
        style={{ backgroundColor: `${c}1f`, borderLeft: `4px solid ${c}` }}>
        <span className="flex-1">{title}</span>
        <ChevronDown size={16} style={{ color: c }} className={`transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {isOpen && <div className="mt-1 ml-3 space-y-0.5 border-l pl-2" style={{ borderColor: `${c}55` }}>{children}</div>}
    </div>
  )
}

function NavItem({ href, icon, label, active = false, badge }: { href: string; icon: React.ReactNode; label: string; active?: boolean; badge?: string }) {
  const hiddenMenus = usePrefs((s) => s.prefs.hiddenMenus)
  // Un menu masqué par le commerçant n'apparaît pas (sauf la page en cours, pour ne pas bloquer l'écran)
  if (hiddenMenus.includes(href) && !active) return null
  return (
    <Link href={href} className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
      active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
    }`}>
      {icon}
      <span className="flex-1">{label}</span>
      {badge && <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-destructive/10 text-destructive">{badge}</span>}
    </Link>
  )
}
