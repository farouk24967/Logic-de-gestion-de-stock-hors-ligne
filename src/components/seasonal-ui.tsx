"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { CalendarDays, Gift, Moon, Sparkles, Star, Sunrise, X } from "lucide-react"
import {
  DEFAULT_REMOTE_UI_CONFIG, getActiveSeasonalEvent, loadRemoteUiConfig,
  type RemoteUiComponent, type RemoteUiConfig, type SeasonalIcon, type SeasonalSlot, type SeasonalTheme,
} from "@/lib/remote-ui"

const themeClasses: Record<SeasonalTheme, string> = {
  emerald: "border-emerald-500/20 bg-gradient-to-r from-emerald-950 to-emerald-800 text-white",
  midnight: "border-indigo-400/20 bg-gradient-to-r from-slate-950 to-indigo-950 text-white",
  sand: "border-amber-600/20 bg-gradient-to-r from-amber-50 to-orange-100 text-amber-950 dark:from-amber-950 dark:to-stone-900 dark:text-amber-50",
  blue: "border-sky-500/20 bg-gradient-to-r from-slate-900 to-sky-900 text-white",
  neutral: "border-border bg-card text-card-foreground",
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
      <section className={`relative overflow-hidden rounded-2xl border p-4 sm:p-5 shadow-sm ${theme}`} aria-label={component.eyebrow ?? component.title}>
        <div className="pointer-events-none absolute -right-8 -top-12 h-40 w-40 rounded-full border border-current/10" />
        <div className="pointer-events-none absolute -right-1 -top-5 h-28 w-28 rounded-full border border-current/10" />
        <div className="relative flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-current/15 bg-white/10">
            <SeasonalIconView name={component.icon} className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            {component.eyebrow && <p className="text-[10px] font-bold tracking-[0.2em] opacity-75">{component.eyebrow}</p>}
            <h2 className="mt-0.5 text-lg font-semibold tracking-tight sm:text-xl">{component.title}</h2>
            <p className="mt-1 max-w-3xl text-sm opacity-85">{component.subtitle}</p>
            {component.ctaLabel && component.ctaHref && (
              <Link href={component.ctaHref} className="mt-3 inline-flex rounded-lg border border-current/20 bg-white/10 px-3 py-2 text-xs font-semibold transition hover:bg-white/20">
                {component.ctaLabel}
              </Link>
            )}
          </div>
          <button type="button" onClick={onDismiss} aria-label="Masquer ce message saisonnier" className="rounded-lg p-1 opacity-70 transition hover:bg-white/10 hover:opacity-100">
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
