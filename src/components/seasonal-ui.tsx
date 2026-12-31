"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { CalendarDays, Gift, Moon, Sparkles, Star, Sunrise, X } from "lucide-react"
import {
  DEFAULT_REMOTE_UI_CONFIG, getActiveSeasonalEvent, loadRemoteUiConfig,
  type RemoteUiComponent, type RemoteUiConfig, type SeasonalIcon, type SeasonalSlot, type SeasonalTheme,
} from "@/lib/remote-ui"

const themeClasses: Record<SeasonalTheme, string> = {
  emerald: "border-emerald-300/20 bg-gradient-to-br from-emerald-950 via-emerald-900 to-green-800 text-white",
  midnight: "border-indigo-300/20 bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-950 text-white",
  sand: "border-amber-700/15 bg-gradient-to-br from-amber-50 via-orange-50 to-stone-100 text-amber-950 dark:from-amber-950 dark:via-stone-900 dark:to-orange-950 dark:text-amber-50",
  blue: "border-sky-300/20 bg-gradient-to-br from-slate-950 via-blue-950 to-sky-900 text-white",
  rose: "border-rose-300/20 bg-gradient-to-br from-rose-950 via-fuchsia-950 to-slate-950 text-white",
  teal: "border-teal-300/20 bg-gradient-to-br from-teal-950 via-emerald-900 to-cyan-900 text-white",
  violet: "border-violet-300/20 bg-gradient-to-br from-violet-950 via-purple-900 to-fuchsia-950 text-white",
  gold: "border-amber-500/30 bg-gradient-to-br from-stone-950 via-amber-950 to-yellow-900 text-amber-50",
  terracotta: "border-orange-300/20 bg-gradient-to-br from-stone-950 via-orange-950 to-red-900 text-orange-50",
  sky: "border-sky-200/25 bg-gradient-to-br from-slate-950 via-sky-950 to-cyan-900 text-sky-50",
  burgundy: "border-rose-300/20 bg-gradient-to-br from-slate-950 via-rose-950 to-red-950 text-rose-50",
  neutral: "border-border bg-card text-card-foreground",
}
const accentClasses: Record<SeasonalTheme, string> = {
  emerald: "text-emerald-200", midnight: "text-indigo-200", sand: "text-amber-700 dark:text-amber-200",
  blue: "text-sky-200", rose: "text-rose-200", teal: "text-teal-200", violet: "text-violet-200",
  gold: "text-amber-200", terracotta: "text-orange-200", sky: "text-cyan-200",
  burgundy: "text-rose-200", neutral: "text-primary",
}
const iconMap = { moon: Moon, star: Star, sparkles: Sparkles, sunrise: Sunrise, calendar: CalendarDays, gift: Gift }
const SAFE_FALLBACK = DEFAULT_REMOTE_UI_CONFIG

function SeasonalIconView({ name, className }: { name?: SeasonalIcon; className?: string }) {
  const Icon = name ? iconMap[name] : Sparkles
  return <Icon className={className ?? "h-5 w-5"} aria-hidden="true" />
}

function ComponentView({ component, onDismiss }: { component: RemoteUiComponent; onDismiss: () => void }) {
  const theme = themeClasses[component.theme]
  if (component.type === "banner") {
    return (
      <section className={`group relative isolate overflow-hidden rounded-2xl border shadow-lg shadow-black/5 ${theme}`} aria-label={component.eyebrow ?? component.title}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.13] [background-image:radial-gradient(circle_at_1px_1px,currentColor_1px,transparent_0)] [background-size:18px_18px]" />
        <div aria-hidden="true" className={`pointer-events-none absolute -right-14 -top-24 h-64 w-64 rounded-full border ${accentClasses[component.theme]} opacity-25`} />
        <div aria-hidden="true" className={`pointer-events-none absolute -right-2 -top-16 h-44 w-44 rounded-full border ${accentClasses[component.theme]} opacity-20`} />
        <div aria-hidden="true" className={`pointer-events-none absolute right-10 top-8 hidden h-20 w-20 rotate-45 rounded-2xl border ${accentClasses[component.theme]} opacity-20 sm:block`} />
        <div className="relative flex min-h-[142px] items-center gap-3 px-4 py-5 sm:min-h-[166px] sm:gap-5 sm:px-7 sm:py-6">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-current/20 bg-white/10 shadow-inner backdrop-blur-sm sm:h-14 sm:w-14 ${accentClasses[component.theme]}`}>
            <SeasonalIconView name={component.icon} className="h-6 w-6 sm:h-7 sm:w-7" />
          </div>
          <div className="min-w-0 flex-1">
            {component.eyebrow && <p className={`text-[9px] font-bold uppercase tracking-[0.24em] opacity-80 sm:text-[10px] ${accentClasses[component.theme]}`}>{component.eyebrow}</p>}
            <h2 className="mt-1 max-w-3xl text-lg font-bold leading-tight tracking-tight sm:text-2xl">{component.title}</h2>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed opacity-85 sm:text-sm">{component.subtitle}</p>
            {component.ctaLabel && component.ctaHref && (
              <Link href={component.ctaHref} className="mt-3 inline-flex items-center rounded-lg border border-current/20 bg-white/10 px-3.5 py-2 text-xs font-semibold backdrop-blur-sm transition hover:-translate-y-0.5 hover:bg-white/20">
                {component.ctaLabel}
              </Link>
            )}
          </div>
          <div aria-hidden="true" className={`hidden shrink-0 pr-5 sm:block ${accentClasses[component.theme]} opacity-70`}>
            <SeasonalIconView name={component.icon} className="h-16 w-16 stroke-[0.8]" />
          </div>
          <button type="button" onClick={onDismiss} aria-label="Masquer ce message saisonnier" className="absolute right-2 top-2 rounded-lg p-1.5 opacity-65 transition hover:bg-white/10 hover:opacity-100 sm:right-3 sm:top-3">
            <X className="h-4 w-4" />
          </button>
        </div>
      </section>
    )
  }
  if (component.type === "card") {
    return (
      <article className={`rounded-xl border p-4 shadow-sm ${theme}`}>
        <div className="flex items-center gap-2"><SeasonalIconView name={component.icon} className="h-4 w-4" /><h3 className="font-semibold">{component.title}</h3></div>
        <p className="mt-2 text-sm opacity-85">{component.body}</p>
      </article>
    )
  }
  if (component.type === "carousel") {
    return (
      <section className="space-y-2">
        {component.title && <h3 className="text-sm font-semibold">{component.title}</h3>}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {component.items.map((item, index) => (
            <article key={index} className={`rounded-xl border p-3 ${theme}`}>
              <h4 className="text-sm font-semibold">{item.title}</h4>
              <p className="mt-1 text-xs opacity-85">{item.body}</p>
            </article>
          ))}
        </div>
      </section>
    )
  }
  return (
    <div><Link href={component.href} className={`inline-flex items-center rounded-lg border px-4 py-2 text-sm font-semibold shadow-sm transition hover:-translate-y-0.5 ${theme}`}>{component.label}</Link></div>
  )
}

export function SeasonalUi({ slot }: { slot: SeasonalSlot }) {
  const [config, setConfig] = useState<RemoteUiConfig>(SAFE_FALLBACK)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    let active = true
    loadRemoteUiConfig().then((next) => { if (active) setConfig(next) })
    return () => { active = false }
  }, [])

  const eventId = getActiveSeasonalEvent(new Date(), config.hijriDateOffsetDays)
  if (!config.enabled || !eventId) return null
  const campaign = config.campaigns[eventId]
  if (!campaign || !campaign.enabled) return null
  const components = campaign.components.filter((component) => component.slot === slot)
  if (!components.length) return null
  const visible = components.filter((component) => component.type !== "banner" || !dismissed)
  if (!visible.length) return null

  return (
    <div className={slot === "top" ? "px-3 pt-3 sm:px-6" : "space-y-3"}>
      {visible.map((component) => (
        <ComponentView key={component.id} component={component} onDismiss={() => setDismissed(true)} />
      ))}
    </div>
  )
}
