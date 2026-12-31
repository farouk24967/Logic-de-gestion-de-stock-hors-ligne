"use client"

import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useData } from "@/lib/store"
import { usePrefs } from "@/lib/menu-prefs"
import {
  ArrowDownRight, ArrowUpRight, AlertTriangle, BarChart3, BookOpen,
  CalendarDays, CheckCircle2, ClipboardCheck, Clock3, Package,
  Palette, ShoppingBag, ShoppingCart, Sparkles, Users, Truck,
  Wallet, TrendingUp,
} from "lucide-react"
import { useMemo } from "react"

function fmtDZD(n: number) {
  return n.toLocaleString("fr-DZ", { style: "currency", currency: "DZD", minimumFractionDigits: 2 })
}

export default function DashboardPage() {
  const { products, customers, sales, suppliers, expenses } = useData()
  const hiddenWidgets = usePrefs((s) => s.prefs.hiddenWidgets)
  const shown = (id: string) => !hiddenWidgets.includes(id)

  const today = new Date().toISOString().split("T")[0]
  const thisMonth = new Date().getMonth()
  const thisYear = new Date().getFullYear()

  const todaySales = sales.filter((s) => s.date.startsWith(today))
  const monthSales = sales.filter((s) => {
    const d = new Date(s.date)
    return d.getMonth() === thisMonth && d.getFullYear() === thisYear
  })
  const yearSales = sales.filter((s) => new Date(s.date).getFullYear() === thisYear)

  const todayRevenue = todaySales.reduce((sum, sale) => sum + sale.total, 0)
  const monthRevenue = monthSales.reduce((sum, sale) => sum + sale.total, 0)
  const yearRevenue = yearSales.reduce((sum, sale) => sum + sale.total, 0)
  const totalRevenue = sales.reduce((sum, sale) => sum + sale.total, 0)
  const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0)
  const totalProfit = totalRevenue - totalExpenses

  const inventoryValue = products.reduce((sum, product) => sum + product.cost_price * product.stock, 0)
  const totalUnits = products.reduce((sum, product) => sum + product.stock, 0)
  const lowStock = products.filter((product) => product.stock > 0 && product.stock <= product.min_stock)
  const outOfStock = products.filter((product) => product.stock <= 0)
  const activeCustomers = customers.filter((customer) => {
    const date = new Date(customer.lastPurchase)
    const now = new Date()
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()
  }).length

  const bestSellers = useMemo(() => {
    const map = new Map<number, { name: string; qty: number; revenue: number }>()
    sales.forEach((sale) => sale.items.forEach((item) => {
      const existing = map.get(item.productId) || { name: item.name, qty: 0, revenue: 0 }
      existing.qty += item.quantity
      existing.revenue += item.price * item.quantity
      map.set(item.productId, existing)
    }))
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty).slice(0, 5)
  }, [sales])

  const weeklySales = useMemo(() => {
    const week: { day: string; total: number; date: string }[] = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const key = date.toISOString().split("T")[0]
      const total = sales.filter((sale) => sale.date.startsWith(key)).reduce((sum, sale) => sum + sale.total, 0)
      week.push({ day: date.toLocaleDateString("fr-FR", { weekday: "short" }), total, date: key })
    }
    return week
  }, [sales])

  const maxWeek = Math.max(...weeklySales.map((day) => day.total), 1)
  const dateLabel = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })

  return (
    <main className="space-y-6 pb-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">Inventra <span className="mx-1 text-primary">/</span> Vue d'ensemble</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-[2.15rem]">Tableau de bord</h1>
          <p className="mt-1.5 text-sm capitalize text-muted-foreground">{dateLabel}</p>
        </div>
        <Link href="/pos" className="group inline-flex w-fit items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-[0_5px_0_0_hsl(var(--primary)/0.22)] transition-all hover:-translate-y-0.5 hover:shadow-[0_7px_0_0_hsl(var(--primary)/0.18)] active:translate-y-0 active:shadow-none">
          <ShoppingCart size={16} /> Nouvelle vente <ArrowUpRight size={15} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </header>

      {shown("shortcuts") && (
        <nav aria-label="Accès rapides" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Shortcut href="/cloture" icon={<ClipboardCheck size={17} />} label="Clôture de journée" />
          <Shortcut href="/journal" icon={<BookOpen size={17} />} label="Journal" />
          <Shortcut href="/calendrier" icon={<CalendarDays size={17} />} label="Calendrier" />
          <Shortcut href="/personnalisation" icon={<Palette size={17} />} label="Personnalisation" />
        </nav>
      )}

      {shown("metrics") && (
        <>
          <section className="relative isolate overflow-hidden rounded-[1.65rem] bg-[#151d2b] px-5 py-6 text-white shadow-[0_18px_45px_-24px_rgba(15,23,42,0.75)] sm:px-8 sm:py-7">
            <div className="pointer-events-none absolute -right-12 -top-24 -z-10 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl" />
            <div className="pointer-events-none absolute bottom-[-8rem] right-[22%] -z-10 h-64 w-64 rounded-full bg-sky-400/10 blur-3xl" />
            <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
              <div>
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[11px] font-medium tracking-wide text-slate-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
                  ACTIVITÉ COMMERCIALE
                </div>
                <p className="text-sm text-slate-400">Chiffre d'affaires cumulé</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{fmtDZD(totalRevenue)}</p>
                <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm">
                  <div><span className="block text-xs text-slate-400">Aujourd'hui</span><span className="mt-1 block font-semibold">{fmtDZD(todayRevenue)}</span></div>
                  <div className="hidden h-9 w-px bg-white/10 sm:block" />
                  <div><span className="block text-xs text-slate-400">Ce mois</span><span className="mt-1 block font-semibold">{fmtDZD(monthRevenue)}</span></div>
                  <div className="hidden h-9 w-px bg-white/10 sm:block" />
                  <div><span className="block text-xs text-slate-400">Nombre de ventes</span><span className="mt-1 block font-semibold">{sales.length}</span></div>
                </div>
              </div>
              <div className="relative rounded-2xl border border-white/10 bg-white/[0.045] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] [transform:perspective(900px)_rotateY(-3deg)]">
                <div className="mb-4 flex items-center justify-between">
                  <div><p className="text-sm font-medium">Les 7 derniers jours</p><p className="mt-0.5 text-xs text-slate-400">Évolution du chiffre d'affaires</p></div>
                  <span className="rounded-lg bg-emerald-400/10 p-2 text-emerald-300"><TrendingUp size={17} /></span>
                </div>
                <div className="flex h-28 items-end gap-2 sm:gap-3">
                  {weeklySales.map((day, index) => {
                    const height = day.total > 0 ? Math.max(8, (day.total / maxWeek) * 100) : 3
                    const isToday = index === weeklySales.length - 1
                    return <div key={day.date} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                      <div className="flex h-full w-full items-end">
                        <div title={fmtDZD(day.total)} className={`w-full rounded-t-md transition-all duration-500 ${isToday ? "bg-emerald-300 shadow-[0_0_18px_rgba(110,231,183,0.24)]" : "bg-slate-500/55 hover:bg-slate-400/70"}`} style={{ height: `${height}%` }} />
                      </div>
                      <span className={`text-[10px] capitalize ${isToday ? "font-semibold text-emerald-200" : "text-slate-500"}`}>{day.day}</span>
                    </div>
                  })}
                </div>
              </div>
            </div>
            <div className="pointer-events-none absolute bottom-0 left-0 h-px w-full bg-gradient-to-r from-transparent via-emerald-300/40 to-transparent" />
          </section>

          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard title="Revenu du jour" value={fmtDZD(todayRevenue)} detail={`${todaySales.length} vente(s) aujourd'hui`} icon={<Wallet size={18} />} tone="green" />
            <MetricCard title="Revenu du mois" value={fmtDZD(monthRevenue)} detail={`${monthSales.length} vente(s) ce mois`} icon={<BarChart3 size={18} />} tone="blue" />
            <MetricCard title="Revenu annuel" value={fmtDZD(yearRevenue)} detail={`${yearSales.length} vente(s) cette année`} icon={<TrendingUp size={18} />} tone="violet" />
            <MetricCard title="Bénéfice net estimé" value={fmtDZD(totalProfit)} detail={totalExpenses > 0 ? `Dépenses : ${fmtDZD(totalExpenses)}` : "Aucune dépense enregistrée"} icon={<ArrowUpRight size={18} />} tone={totalProfit >= 0 ? "green" : "amber"} />
          </section>

          <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            <MiniMetric icon={<Package size={16} />} label="Produits" value={products.length.toString()} note={`${lowStock.length} stock faible`} />
            <MiniMetric icon={<ShoppingBag size={16} />} label="Ventes" value={sales.length.toString()} note={`${monthSales.length} ce mois`} />
            <MiniMetric icon={<Users size={16} />} label="Clients" value={customers.length.toString()} note={`${activeCustomers} actifs ce mois`} />
            <MiniMetric icon={<Truck size={16} />} label="Fournisseurs" value={suppliers.length.toString()} note="Référencés" />
            <MiniMetric icon={<Package size={16} />} label="Valeur du stock" value={fmtDZD(inventoryValue)} note={`${totalUnits} unités en stock`} className="col-span-2 md:col-span-1" />
          </section>
        </>
      )}

      {(shown("chart") || shown("bestsellers")) && (
        <section className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
          {shown("chart") && (
            <Card className="overflow-hidden rounded-2xl border-border/70 bg-card shadow-[0_8px_28px_-22px_rgba(15,23,42,0.5)]">
              <CardHeader className="flex flex-row items-start justify-between space-y-0 px-5 pb-2 pt-5">
                <div><CardTitle className="text-base font-semibold">Activité de la semaine</CardTitle><p className="mt-1 text-xs text-muted-foreground">Détail journalier des encaissements</p></div>
                <span className="rounded-xl border bg-muted/50 p-2 text-muted-foreground"><BarChart3 size={17} /></span>
              </CardHeader>
              <CardContent className="px-5 pb-5 pt-4">
                <div className="flex h-40 items-end gap-2 sm:gap-4">
                  {weeklySales.map((day, index) => {
                    const height = day.total > 0 ? Math.max(5, (day.total / maxWeek) * 100) : 2
                    const isToday = index === weeklySales.length - 1
                    return <div key={day.date} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
                      <span className="max-w-full truncate text-[10px] text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">{day.total > 0 ? fmtDZD(day.total).replace(",00 DA", " DA") : "—"}</span>
                      <div className="flex h-full w-full items-end rounded-t-lg bg-muted/45">
                        <div className={`w-full rounded-t-lg transition-all duration-500 ${isToday ? "bg-primary shadow-[0_4px_12px_-4px_hsl(var(--primary)/0.8)]" : "bg-primary/35 group-hover:bg-primary/65"}`} style={{ height: `${height}%` }} />
                      </div>
                      <span className={`text-[11px] capitalize ${isToday ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{day.day}</span>
                    </div>
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {shown("bestsellers") && (
            <Card className="overflow-hidden rounded-2xl border-border/70 bg-card shadow-[0_8px_28px_-22px_rgba(15,23,42,0.5)]">
              <CardHeader className="flex flex-row items-start justify-between space-y-0 px-5 pb-3 pt-5">
                <div><CardTitle className="text-base font-semibold">Produits les plus vendus</CardTitle><p className="mt-1 text-xs text-muted-foreground">Classement par quantité vendue</p></div>
                <span className="rounded-xl border bg-muted/50 p-2 text-muted-foreground"><ShoppingBag size={17} /></span>
              </CardHeader>
              <CardContent className="space-y-3 px-5 pb-5">
                {bestSellers.length === 0 ? (
                  <div className="rounded-xl border border-dashed py-8 text-center"><Package className="mx-auto mb-2 text-muted-foreground/60" size={22} /><p className="text-sm text-muted-foreground">Aucune vente pour le moment</p></div>
                ) : bestSellers.map((item, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${index === 0 ? "bg-amber-400/15 text-amber-600" : "bg-muted text-muted-foreground"}`}>{String(index + 1).padStart(2, "0")}</span>
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{item.name}</p><p className="text-xs text-muted-foreground">{item.qty} vendu(s)</p></div>
                    <span className="whitespace-nowrap text-xs font-semibold tabular-nums">{fmtDZD(item.revenue)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </section>
      )}

      {(lowStock.length > 0 || outOfStock.length > 0) && (
        <section className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.035] p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2"><span className="rounded-lg bg-amber-500/10 p-2 text-amber-600"><AlertTriangle size={17} /></span><div><h2 className="text-sm font-semibold">Vigilance sur les stocks</h2><p className="text-xs text-muted-foreground">Produits à réapprovisionner</p></div></div>
            <Link href="/products" className="text-xs font-semibold text-primary hover:underline">Voir les produits</Link>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {outOfStock.slice(0, 3).map((product) => <div key={product.id} className="flex items-center justify-between gap-3 rounded-xl border border-red-500/15 bg-background/70 px-3 py-2.5"><span className="truncate text-sm">{product.name}</span><span className="shrink-0 rounded-md bg-red-500/10 px-2 py-1 text-[10px] font-semibold text-red-600">Rupture</span></div>)}
            {lowStock.slice(0, 3).map((product) => <div key={product.id} className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/15 bg-background/70 px-3 py-2.5"><span className="truncate text-sm">{product.name}</span><span className="shrink-0 rounded-md bg-amber-500/10 px-2 py-1 text-[10px] font-semibold text-amber-700">{product.stock} restant(s)</span></div>)}
          </div>
        </section>
      )}

      {shown("recent") && (
        <Card className="overflow-hidden rounded-2xl border-border/70 bg-card shadow-[0_8px_28px_-22px_rgba(15,23,42,0.5)]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 px-5 pb-3 pt-5">
            <div><CardTitle className="text-base font-semibold">Dernières ventes</CardTitle><p className="mt-1 text-xs text-muted-foreground">Les huit dernières opérations enregistrées</p></div>
            <Link href="/journal" className="text-xs font-semibold text-primary hover:underline">Ouvrir le journal</Link>
          </CardHeader>
          <CardContent className="p-0">
            {sales.length === 0 ? <div className="px-5 py-10 text-center"><Clock3 className="mx-auto mb-2 text-muted-foreground/60" size={22} /><p className="text-sm text-muted-foreground">Aucune vente enregistrée</p></div> : (
              <div className="divide-y divide-border/70">
                {[...sales].reverse().slice(0, 8).map((sale) => (
                  <div key={sale.id} className="flex items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-muted/30">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground"><ShoppingCart size={16} /></span>
                      <div className="min-w-0"><p className="text-sm font-medium">Vente #{sale.id}</p><p className="truncate text-xs text-muted-foreground">{new Date(sale.date).toLocaleDateString("fr-FR")} · {sale.items.length} article(s) · {sale.paymentMethod === "cash" ? "Espèces" : sale.paymentMethod === "card" ? "Carte" : "Mobile"}</p></div>
                    </div>
                    <span className="whitespace-nowrap text-sm font-semibold tabular-nums">{fmtDZD(sale.total)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </main>
  )
}

function Shortcut({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return <Link href={href} className="group flex min-h-12 items-center gap-2.5 rounded-xl border border-border/70 bg-card px-3 py-3 text-xs font-medium shadow-[0_2px_0_hsl(var(--border)/0.55)] transition-all hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-[0_5px_14px_-8px_hsl(var(--primary)/0.35)] sm:text-sm"><span className="text-muted-foreground transition-colors group-hover:text-primary">{icon}</span><span>{label}</span><ArrowUpRight size={13} className="ml-auto shrink-0 text-muted-foreground/50 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" /></Link>
}

function MetricCard({ title, value, detail, icon, tone }: { title: string; value: string; detail: string; icon: React.ReactNode; tone: "green" | "blue" | "violet" | "amber" }) {
  const tones = {
    green: "bg-emerald-500/10 text-emerald-600 ring-emerald-500/15",
    blue: "bg-sky-500/10 text-sky-600 ring-sky-500/15",
    violet: "bg-violet-500/10 text-violet-600 ring-violet-500/15",
    amber: "bg-amber-500/10 text-amber-600 ring-amber-500/15",
  }
  return <Card className="group relative overflow-hidden rounded-2xl border-border/70 bg-card shadow-[0_7px_22px_-18px_rgba(15,23,42,0.55)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_28px_-18px_rgba(15,23,42,0.42)]">
    <div className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full bg-muted/70 blur-2xl transition-colors group-hover:bg-primary/10" />
    <CardContent className="relative p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3"><p className="text-xs font-medium text-muted-foreground">{title}</p><span className={`rounded-xl p-2 ring-1 ${tones[tone]}`}>{icon}</span></div>
      <p className="mt-4 break-words text-xl font-semibold tracking-tight tabular-nums sm:text-[1.45rem]">{value}</p>
      <p className="mt-1.5 line-clamp-1 text-[11px] text-muted-foreground">{detail}</p>
    </CardContent>
  </Card>
}

function MiniMetric({ icon, label, value, note, className = "" }: { icon: React.ReactNode; label: string; value: string; note: string; className?: string }) {
  return <div className={`rounded-xl border border-border/70 bg-card/80 p-3.5 shadow-[0_3px_12px_-10px_rgba(15,23,42,0.45)] sm:p-4 ${className}`}>
    <div className="mb-3 flex items-center gap-2 text-muted-foreground"><span className="rounded-lg bg-muted p-1.5">{icon}</span><span className="text-xs font-medium">{label}</span></div>
    <p className="truncate text-lg font-semibold tracking-tight tabular-nums">{value}</p>
    <p className="mt-1 truncate text-[10px] text-muted-foreground">{note}</p>
  </div>
}
