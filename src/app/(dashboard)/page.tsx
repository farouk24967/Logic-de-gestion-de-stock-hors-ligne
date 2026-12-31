"use client"

import Link from "next/link"
import { useMemo } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { buttonVariants } from "@/components/ui/button"
import { useData } from "@/lib/store"
import { usePrefs } from "@/lib/menu-prefs"
import { formatMoney } from "@/lib/money"
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from "recharts"
import { Wallet, Package, ShoppingCart, TrendingUp, TrendingDown, Users, Truck, AlertTriangle, ClipboardCheck, BookOpen, CalendarDays, Palette, Plus, ScanLine, CalendarRange, ArrowUpRight, ArrowDownRight } from "lucide-react"

const money = (n: number) => formatMoney(n, 0)
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
const PAY: Record<string, string> = { cash: "Espèces", card: "Carte", mobile: "Mobile" }

function Delta({ cur, prev, label }: { cur: number; prev: number; label: string }) {
  if (prev <= 0) return <span className="text-xs text-muted-foreground">{label}</span>
  const pct = Math.round(((cur - prev) / prev) * 100)
  const up = pct >= 0
  const Icon = up ? ArrowUpRight : ArrowDownRight
  return <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${up ? "text-emerald-600" : "text-red-600"}`}><Icon size={13} />{up ? "+" : ""}{pct} % <span className="font-normal text-muted-foreground">{label}</span></span>
}

function Kpi({ title, value, icon, foot, tone }: { title: string; value: string; icon: React.ReactNode; foot: React.ReactNode; tone: string }) {
  return (
    <Card className="bg-card/60 border-border/50">
      <CardContent className="p-4 sm:p-5 flex flex-col gap-3 h-full">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</span>
          <span className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${tone}`}>{icon}</span>
        </div>
        <p className="text-xl sm:text-2xl font-bold tabular-nums leading-tight break-words">{value}</p>
        <div className="mt-auto min-h-5">{foot}</div>
      </CardContent>
    </Card>
  )
}

function Stat({ label, value, sub, icon, href }: { label: string; value: string; sub: string; icon: React.ReactNode; href: string }) {
  return (
    <Link href={href} className="group rounded-xl border border-border/50 bg-card/60 p-4 flex items-center gap-3 hover:bg-card hover:border-primary/40 transition-colors">
      <span className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center text-muted-foreground group-hover:text-primary shrink-0">{icon}</span>
      <span className="min-w-0">
        <span className="block text-xs text-muted-foreground">{label}</span>
        <span className="block text-lg font-bold leading-tight tabular-nums">{value}</span>
        <span className="block text-xs text-muted-foreground truncate">{sub}</span>
      </span>
    </Link>
  )
}

function Panel({ title, action, children, className = "" }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <Card className={`bg-card/60 border-border/50 ${className}`}>
      <CardContent className="p-0">
        <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-border/50">
          <h3 className="font-semibold">{title}</h3>{action}
        </div>
        {children}
      </CardContent>
    </Card>
  )
}

export default function DashboardPage() {
  const { products, customers, sales, suppliers, expenses, settings } = useData()
  const hidden = usePrefs((s) => s.prefs.hiddenWidgets)
  const shown = (id: string) => !hidden.includes(id)
  const shop = settings.storeName && settings.storeName !== "Mon Magasin" ? settings.storeName : ""

  const d = useMemo(() => {
    const now = new Date()
    const yest = new Date(now); yest.setDate(now.getDate() - 1)
    const parsed = sales.map((s) => ({ s, t: new Date(s.date) }))
    const sum = (f: (t: Date) => boolean) => parsed.filter((x) => f(x.t))
    const today = sum((t) => dayKey(t) === dayKey(now))
    const yesterday = sum((t) => dayKey(t) === dayKey(yest))
    const month = sum((t) => t.getMonth() === now.getMonth() && t.getFullYear() === now.getFullYear())
    const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const lastMonth = sum((t) => t.getMonth() === lm.getMonth() && t.getFullYear() === lm.getFullYear())
    const tot = (a: typeof today) => a.reduce((n, x) => n + x.s.total, 0)
    const revenue = tot(parsed)
    const expensesTotal = expenses.reduce((n, e) => n + e.amount, 0)
    const week = Array.from({ length: 7 }, (_, i) => {
      const day = new Date(now); day.setDate(now.getDate() - (6 - i))
      return { day: day.toLocaleDateString("fr-FR", { weekday: "short" }), total: tot(sum((t) => dayKey(t) === dayKey(day))), today: i === 6 }
    })
    const map = new Map<number, { name: string; qty: number; revenue: number }>()
    sales.forEach((s) => s.items.forEach((i) => { const e = map.get(i.productId) ?? { name: i.name, qty: 0, revenue: 0 }; e.qty += i.quantity; e.revenue += i.price * i.quantity; map.set(i.productId, e) }))
    const best = [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 5)
    const low = products.filter((p) => p.stock > 0 && p.stock <= p.min_stock)
    const out = products.filter((p) => p.stock <= 0)
    return {
      todayRev: tot(today), todayN: today.length, yestRev: tot(yesterday), monthRev: tot(month), monthN: month.length, lastMonthRev: tot(lastMonth),
      profit: revenue - expensesTotal, expensesTotal, stockValue: products.reduce((n, p) => n + p.cost_price * p.stock, 0), units: products.reduce((n, p) => n + p.stock, 0),
      week, best, low, out, recent: [...parsed].sort((a, b) => b.t.getTime() - a.t.getTime()).slice(0, 8),
      activeClients: customers.filter((c) => { const t = new Date(c.lastPurchase); return c.lastPurchase && t.getMonth() === now.getMonth() && t.getFullYear() === now.getFullYear() }).length,
    }
  }, [sales, products, customers, expenses])

  const maxBest = Math.max(...d.best.map((b) => b.qty), 1)
  const shortcuts = [
    { href: "/cloture", label: "Clôture de journée", icon: ClipboardCheck }, { href: "/journal", label: "Journal", icon: BookOpen },
    { href: "/calendrier", label: "Calendrier", icon: CalendarDays }, { href: "/personnalisation", label: "Personnalisation", icon: Palette },
  ]

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{shop ? `Bonjour, ${shop}` : "Tableau de bord"}</h2>
          <p className="text-muted-foreground mt-1 capitalize">{new Date().toLocaleDateString("fr-FR", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/pos" className={`${buttonVariants()} gap-2`}><ShoppingCart size={16} />Nouvelle vente</Link>
          <Link href="/products" className={`${buttonVariants({ variant: "outline" })} gap-2`}><ScanLine size={16} />Scanner un produit</Link>
          <Link href="/products" className={`${buttonVariants({ variant: "outline" })} gap-2`}><Plus size={16} />Produit</Link>
        </div>
      </div>

      {(d.low.length > 0 || d.out.length > 0) && (
        <Link href="/products" className="flex items-center gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm hover:bg-amber-500/15 transition-colors">
          <AlertTriangle size={18} className="text-amber-600 shrink-0" />
          <span><strong>{d.out.length > 0 ? `${d.out.length} produit(s) en rupture` : ""}{d.out.length > 0 && d.low.length > 0 ? " et " : ""}{d.low.length > 0 ? `${d.low.length} produit(s) bientôt épuisé(s)` : ""}</strong> — pensez à réapprovisionner.</span>
        </Link>
      )}

      {shown("metrics") && (
        <>
          <div className="grid gap-4 grid-cols-2 xl:grid-cols-4">
            <Kpi title="Ventes du jour" value={money(d.todayRev)} icon={<Wallet size={18} />} tone="bg-emerald-500/15 text-emerald-600" foot={<span className="flex flex-wrap items-center gap-x-2"><span className="text-xs text-muted-foreground">{d.todayN} vente(s)</span><Delta cur={d.todayRev} prev={d.yestRev} label="vs hier" /></span>} />
            <Kpi title="Ventes du mois" value={money(d.monthRev)} icon={<CalendarRange size={18} />} tone="bg-blue-500/15 text-blue-600" foot={<span className="flex flex-wrap items-center gap-x-2"><span className="text-xs text-muted-foreground">{d.monthN} vente(s)</span><Delta cur={d.monthRev} prev={d.lastMonthRev} label="vs mois dernier" /></span>} />
            <Kpi title="Bénéfice net" value={money(d.profit)} icon={d.profit >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />} tone={d.profit >= 0 ? "bg-violet-500/15 text-violet-600" : "bg-red-500/15 text-red-600"} foot={<span className="text-xs text-muted-foreground">{d.expensesTotal > 0 ? `Après ${money(d.expensesTotal)} de dépenses` : "Aucune dépense saisie"}</span>} />
            <Kpi title="Valeur du stock" value={money(d.stockValue)} icon={<Package size={18} />} tone="bg-amber-500/15 text-amber-600" foot={<span className="text-xs text-muted-foreground">{d.units.toLocaleString("fr-FR")} unité(s) en rayon</span>} />
          </div>
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <Stat label="Produits" value={String(products.length)} sub={`${d.low.length} faible · ${d.out.length} rupture`} icon={<Package size={18} />} href="/products" />
            <Stat label="Ventes" value={String(sales.length)} sub={`${d.monthN} ce mois`} icon={<ShoppingCart size={18} />} href="/database" />
            <Stat label="Clients" value={String(customers.length)} sub={`${d.activeClients} actif(s) ce mois`} icon={<Users size={18} />} href="/customers" />
            <Stat label="Fournisseurs" value={String(suppliers.length)} sub="Partenaires" icon={<Truck size={18} />} href="/suppliers" />
          </div>
        </>
      )}

      {(shown("chart") || shown("bestsellers")) && (
        <div className="grid gap-4 lg:grid-cols-5">
          {shown("chart") && (
            <Panel title="Ventes des 7 derniers jours" className="lg:col-span-3">
              <div className="p-4 pt-5 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={d.week} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.1} />
                    <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis tickLine={false} axisLine={false} fontSize={11} width={48} tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
                    <Tooltip cursor={{ fill: "currentColor", fillOpacity: 0.06 }} formatter={(v) => [money(Number(v)), "Ventes"]} contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                    <Bar dataKey="total" radius={[6, 6, 0, 0]} maxBarSize={44}>{d.week.map((w, i) => <Cell key={i} fill="var(--primary)" fillOpacity={w.today ? 1 : 0.45} />)}</Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          )}
          {shown("bestsellers") && (
            <Panel title="Meilleures ventes" className="lg:col-span-2">
              {d.best.length === 0 ? <p className="p-6 text-sm text-muted-foreground">Aucune vente pour le moment.</p> : (
                <ol className="p-5 space-y-4">
                  {d.best.map((b, i) => (
                    <li key={i} className="space-y-1.5">
                      <div className="flex items-center gap-3">
                        <span className="h-6 w-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">{i + 1}</span>
                        <span className="text-sm font-medium truncate flex-1 min-w-0">{b.name}</span>
                        <span className="text-sm font-semibold tabular-nums shrink-0">{money(b.revenue)}</span>
                      </div>
                      <div className="flex items-center gap-3 pl-9">
                        <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden"><div className="h-full rounded-full bg-primary" style={{ width: `${(b.qty / maxBest) * 100}%` }} /></div>
                        <span className="text-xs text-muted-foreground tabular-nums w-16 text-right">{b.qty} vendu(s)</span>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </Panel>
          )}
        </div>
      )}

      {shown("recent") && (
        <Panel title="Ventes récentes" action={<Link href="/database" className="text-xs text-primary hover:underline">Journal détaillé</Link>}>
          {d.recent.length === 0 ? <p className="p-6 text-sm text-muted-foreground">Aucune vente enregistrée.</p> : (
            <ul className="divide-y divide-border/50">
              {d.recent.map(({ s, t }) => (
                <li key={s.id} className="grid grid-cols-[1fr_auto] items-center gap-3 px-5 py-3 hover:bg-muted/30">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">Vente n° {s.id}{s.customerId ? ` · ${customers.find((c) => c.id === s.customerId)?.name ?? ""}` : ""}</p>
                    <p className="text-xs text-muted-foreground">{t.toLocaleDateString("fr-FR")} à {t.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })} · {s.items.reduce((n, i) => n + i.quantity, 0)} article(s) · {PAY[s.paymentMethod] ?? s.paymentMethod}</p>
                  </div>
                  <span className="font-bold tabular-nums">{money(s.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}

      {shown("shortcuts") && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {shortcuts.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="rounded-xl border border-border/50 bg-card/60 px-4 py-3 text-sm font-medium flex items-center gap-2.5 hover:bg-card hover:border-primary/40 transition-colors"><Icon size={17} className="text-muted-foreground shrink-0" /><span className="truncate">{label}</span></Link>
          ))}
        </div>
      )}
    </div>
  )
}
