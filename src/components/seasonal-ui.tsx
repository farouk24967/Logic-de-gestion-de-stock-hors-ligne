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
export const SEASONAL_PREVIEW_KEY = "inventra:seasonal-preview:v1"
function useSeasonalSelection(config: RemoteUiConfig) {
  const [override, setOverride] = useState<string>("auto")
  const [localOffset, setLocalOffset] = useState(0)
  useEffect(() => {
    const read = () => {
      setOverride(localStorage.getItem(SEASONAL_PREVIEW_KEY) ?? "auto")
      const rawOffset = Number(localStorage.getItem("inventra:hijri-date-offset:v1") ?? "0")
      setLocalOffset(Number.isFinite(rawOffset) ? Math.max(-2, Math.min(2, Math.trunc(rawOffset))) : 0)
    }
    read()
    window.addEventListener("storage", read)
    window.addEventListener("inventra-seasonal-preview", read)
    return () => { window.removeEventListener("storage", read); window.removeEventListener("inventra-seasonal-preview", read) }
  }, [])
  const automatic = getActiveSeasonalEvent(new Date(), config.hijriDateOffsetDays + localOffset)
  return override === "auto" ? automatic : override === "off" ? null : override as keyof typeof sidebarThemes
}

function SeasonalIconView({ name, className }: { name?: SeasonalIcon; className?: string }) {
  const Icon = name ? iconMap[name] : Sparkles
  return <Icon className={className ?? "h-5 w-5"} aria-hidden="true" />
}

function ComponentView({ component, onDismiss }: { component: RemoteUiComponent; onDismiss: () => void }) {
  const theme = themeClasses[component.theme]
  if (component.type === "banner") {
    return (
      <section className={`seasonal-banner seasonal-banner-${component.id} group relative isolate overflow-hidden rounded-2xl border shadow-lg shadow-black/5 ${theme}`} aria-label={component.eyebrow ?? component.title}>
        {component.imageUrl && <img src={component.imageUrl} alt="" aria-hidden="true" loading="lazy" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35" />}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/55 via-black/30 to-black/10" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.10] [background-image:radial-gradient(circle_at_1px_1px,currentColor_1px,transparent_0)] [background-size:18px_18px]" />
        <div aria-hidden="true" className={`pointer-events-none absolute -right-14 -top-24 h-64 w-64 rounded-full border ${accentClasses[component.theme]} opacity-25`} />
        <div aria-hidden="true" className={`pointer-events-none absolute -right-2 -top-16 h-44 w-44 rounded-full border ${accentClasses[component.theme]} opacity-20`} />
        <div aria-hidden="true" className={`pointer-events-none absolute right-10 top-8 hidden h-20 w-20 rotate-45 rounded-2xl border ${accentClasses[component.theme]} opacity-20 sm:block`} />
        <div className="relative flex min-h-[142px] items-center gap-3 px-4 py-5 sm:min-h-[166px] sm:gap-5 sm:px-7 sm:py-6">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-current/20 bg-white/10 shadow-inner  sm:h-14 sm:w-14 ${accentClasses[component.theme]}`}>
            <SeasonalIconView name={component.icon} className="h-6 w-6 sm:h-7 sm:w-7" />
          </div>
          <div className="min-w-0 flex-1">
            {component.eyebrow && <p className={`text-[9px] font-bold uppercase tracking-[0.24em] opacity-80 sm:text-[10px] ${accentClasses[component.theme]}`}>{component.eyebrow}</p>}
            <h2 className="mt-1 max-w-3xl text-lg font-bold leading-tight tracking-tight sm:text-2xl">{component.title}</h2>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed opacity-90 sm:text-sm">{component.subtitle}</p>
            {component.imageCredit && <p className="mt-2 text-[9px] opacity-65">{component.imageSourceUrl ? <a href={component.imageSourceUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:opacity-100">{component.imageCredit}</a> : component.imageCredit}</p>}
            {component.ctaLabel && component.ctaHref && (
              <Link href={component.ctaHref} className="mt-3 inline-flex items-center rounded-lg border border-current/20 bg-white/10 px-3.5 py-2 text-xs font-semibold  transition hover:-translate-y-0.5 hover:bg-white/20">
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

  const selectedEvent = useSeasonalSelection(config)
  const eventId = selectedEvent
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


const sidebarThemes = {
  ramadan: { label: "Ramadan Moubarak", motif: "moon", className: "seasonal-ramadan", glow: "from-emerald-300/20 via-teal-300/5 to-transparent" },
  "ramadan-last-ten": { label: "Les dix dernières nuits", motif: "star", className: "seasonal-last-ten", glow: "from-indigo-300/20 via-violet-300/5 to-transparent" },
  "eid-fitr": { label: "Aïd el-Fitr", motif: "gift", className: "seasonal-eid-fitr", glow: "from-amber-200/25 via-yellow-100/5 to-transparent" },
  "dhul-hijjah": { label: "Dhul Hijjah", motif: "calendar", className: "seasonal-dhul-hijjah", glow: "from-teal-300/20 via-cyan-200/5 to-transparent" },
  arafah: { label: "Jour de Arafat", motif: "sunrise", className: "seasonal-arafah", glow: "from-sky-200/25 via-blue-300/5 to-transparent" },
  "eid-adha": { label: "Aïd el-Adha", motif: "sparkles", className: "seasonal-eid-adha", glow: "from-orange-200/20 via-amber-200/5 to-transparent" },
  "hijri-new-year": { label: "Nouvel an hégirien", motif: "moon", className: "seasonal-hijri", glow: "from-rose-200/20 via-fuchsia-200/5 to-transparent" },
  ashura: { label: "Achoura", motif: "star", className: "seasonal-ashura", glow: "from-rose-300/15 via-red-300/5 to-transparent" },
  mawlid: { label: "Mawlid Nabawi", motif: "sparkles", className: "seasonal-mawlid", glow: "from-violet-200/20 via-fuchsia-200/5 to-transparent" },
  "isra-miraj": { label: "Isra et Mi'raj", motif: "moon", className: "seasonal-isra", glow: "from-indigo-200/20 via-sky-200/5 to-transparent" },
  "mid-shaban": { label: "Nuit de Chaabane", motif: "star", className: "seasonal-shaban", glow: "from-cyan-200/20 via-teal-200/5 to-transparent" },
  "new-year": { label: "Bonne année", motif: "sparkles", className: "seasonal-new-year", glow: "from-blue-200/20 via-cyan-200/5 to-transparent" },
  yennayer: { label: "Yennayer", motif: "sparkles", className: "seasonal-yennayer", glow: "from-emerald-200/25 via-amber-200/5 to-transparent" },
  "labour-day": { label: "Fête du Travail", motif: "star", className: "seasonal-labour", glow: "from-sky-200/20 via-blue-200/5 to-transparent" },
  "victory-day": { label: "Journée de la Victoire", motif: "calendar", className: "seasonal-victory", glow: "from-amber-200/20 via-stone-200/5 to-transparent" },
  "remembrance-day": { label: "Journée de la Mémoire", motif: "calendar", className: "seasonal-remembrance", glow: "from-rose-200/20 via-stone-200/5 to-transparent" },
  "independence-day": { label: "Fête de l'Indépendance", motif: "star", className: "seasonal-independence", glow: "from-emerald-200/25 via-red-200/5 to-transparent" },
  "national-mujahid-day": { label: "Journée du Moudjahid", motif: "calendar", className: "seasonal-mujahid", glow: "from-orange-200/20 via-amber-200/5 to-transparent" },
  "revolution-day": { label: "Anniversaire de la Révolution", motif: "star", className: "seasonal-revolution", glow: "from-red-200/20 via-emerald-200/5 to-transparent" },
} as const

/** Habillage plein hauteur du menu : la navigation et ses permissions restent inchangées. */
export function SeasonalSidebarSkin({ children, username }: { children: React.ReactNode; username?: string }) {
  const [config, setConfig] = useState<RemoteUiConfig>(SAFE_FALLBACK)
  useEffect(() => {
    let active = true
    loadRemoteUiConfig().then((next) => { if (active) setConfig(next) })
    return () => { active = false }
  }, [])

  const selectedEvent = useSeasonalSelection(config)
  const eventId = config.enabled ? selectedEvent : null
  const campaign = eventId ? config.campaigns[eventId] : null
  const enabled = !!campaign?.enabled
  const theme = enabled && eventId ? sidebarThemes[eventId] : null
  const Icon = theme ? ({ moon: Moon, star: Star, gift: Gift, calendar: CalendarDays, sunrise: Sunrise, sparkles: Sparkles } as const)[theme.motif] : Sparkles

  return (
    <div className={`seasonal-sidebar relative isolate flex h-full min-h-0 flex-col overflow-hidden ${theme?.className ?? "seasonal-default"}`}>
      <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b ${theme?.glow ?? "from-primary/10 to-transparent"}`} />
      <div aria-hidden="true" className="seasonal-sidebar-pattern pointer-events-none absolute inset-0 opacity-40" />
      {theme && (
        <div className="relative mx-4 mt-3 mb-1 overflow-hidden rounded-2xl border border-current/15 bg-white/[0.07] px-4 py-3 shadow-lg ">
          <div aria-hidden="true" className="pointer-events-none absolute -right-5 -top-7 h-24 w-24 rounded-full border border-current/20" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-1 top-0 h-16 w-16 rotate-45 rounded-xl border border-current/10" />
          <div className="relative flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-current/20 bg-white/10">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] opacity-65">Inventra • Occasion spéciale</p>
              <p className="truncate text-sm font-semibold">{theme.label}</p>
            </div>
          </div>
        </div>
      )}
      {username && (
        <div className="relative mx-4 mb-2 flex items-center gap-3 rounded-xl border border-current/10 bg-black/[0.04] px-3 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-current/20 bg-white/10 text-xs font-bold">
            {username.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-[9px] font-medium uppercase tracking-wider opacity-60">Espace de travail</p>
            <p className="truncate text-xs font-semibold">{username}</p>
          </div>
        </div>
      )}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">{children}</div>
      <div aria-hidden="true" className="pointer-events-none relative h-2 shrink-0 overflow-hidden">
        <div className="absolute inset-x-4 top-0 h-px bg-current opacity-20" />
      </div>
      <style jsx global>{`
        .seasonal-sidebar { --sidebar-ink: rgba(255,255,255,.88); color: var(--sidebar-ink); }
        .seasonal-sidebar-pattern {
          background-image: radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0), linear-gradient(135deg, transparent 48%, currentColor 49%, transparent 50%);
          background-size: 22px 22px, 54px 54px; opacity: .055;
        }
        .seasonal-sidebar nav a { color: var(--sidebar-ink) !important; }
        .seasonal-sidebar nav summary { color: rgba(255,255,255,.72) !important; }
        .seasonal-sidebar nav summary:hover { color: #fff !important; }
        .seasonal-sidebar nav details[open] > summary { background: rgba(255,255,255,.08); color: #fff !important; }
        .seasonal-default nav summary { color: hsl(var(--muted-foreground)) !important; }
        .seasonal-default nav details[open] > summary { background: hsl(var(--accent)); color: hsl(var(--accent-foreground)) !important; }
        .seasonal-default nav a { color: hsl(var(--foreground)) !important; }
        .seasonal-default nav a:hover { background: hsl(var(--accent)) !important; color: hsl(var(--accent-foreground)) !important; }
        .seasonal-default nav a.bg-primary\\/10 { background: hsl(var(--primary) / .12) !important; color: hsl(var(--primary)) !important; }
        .seasonal-sidebar nav a:hover { background: rgba(255,255,255,.12) !important; color: #fff !important; }
        .seasonal-sidebar nav a.bg-primary\\/10 { background: rgba(255,255,255,.2) !important; color: #fff !important; box-shadow: inset 3px 0 rgba(255,255,255,.8); }
        .seasonal-sidebar nav p { color: rgba(255,255,255,.58) !important; }
        .seasonal-sidebar .border-t, .seasonal-sidebar .border-b { border-color: rgba(255,255,255,.15) !important; }
        .seasonal-default { background: hsl(var(--background)); color: hsl(var(--foreground)); }
        .seasonal-default nav a { color: hsl(var(--muted-foreground)) !important; }
        .seasonal-default nav a.bg-primary\\/10 { background: hsl(var(--primary) / .1) !important; color: hsl(var(--primary)) !important; box-shadow: none; }
        .seasonal-ramadan { background: radial-gradient(ellipse at 90% 0%, #176b55 0%, transparent 48%), linear-gradient(160deg,#062e27,#06483d 52%,#032c29); }
        .seasonal-last-ten { background: radial-gradient(ellipse at 90% 0%,#51428d 0%,transparent 45%),linear-gradient(160deg,#101027,#211b49 58%,#11152d); }
        .seasonal-eid-fitr { --sidebar-ink:#fff9e9; background: radial-gradient(ellipse at 90% 0%,#98743b 0%,transparent 48%),linear-gradient(160deg,#302719,#6d542b 60%,#302719); }
        .seasonal-dhul-hijjah { background: radial-gradient(ellipse at 90% 0%,#247c78 0%,transparent 45%),linear-gradient(160deg,#082f36,#07534d 60%,#092d38); }
        .seasonal-arafah { background: radial-gradient(ellipse at 90% 0%,#367ca0 0%,transparent 48%),linear-gradient(160deg,#102c46,#164d70 58%,#102d4c); }
        .seasonal-eid-adha { background: radial-gradient(ellipse at 90% 0%,#a75a36 0%,transparent 48%),linear-gradient(160deg,#38251f,#70402d 58%,#3a2922); }
        .seasonal-hijri { background: radial-gradient(ellipse at 90% 0%,#8d496e 0%,transparent 48%),linear-gradient(160deg,#321b32,#542849 58%,#2b1c35); }
        .seasonal-ashura { background: radial-gradient(ellipse at 90% 0%,#863e4c 0%,transparent 48%),linear-gradient(160deg,#2d1825,#4e202f 58%,#281925); }
        .seasonal-mawlid { background: radial-gradient(ellipse at 90% 0%,#7651a1 0%,transparent 48%),linear-gradient(160deg,#241b40,#49306c 58%,#241c3e); }
        .seasonal-isra { background: radial-gradient(ellipse at 90% 0%,#34518f 0%,transparent 48%),linear-gradient(160deg,#111b3c,#202e61 58%,#111a38); }
        .seasonal-shaban { background: radial-gradient(ellipse at 90% 0%,#267c87 0%,transparent 48%),linear-gradient(160deg,#092f3a,#10515b 58%,#092e3b); }
        .seasonal-new-year { background: radial-gradient(ellipse at 90% 0%,#376a9a 0%,transparent 48%),linear-gradient(160deg,#12243e,#23466d 58%,#12233e); }
        .seasonal-yennayer { background: radial-gradient(ellipse at 90% 0%,#287b59 0%,transparent 48%),linear-gradient(160deg,#123629,#285b43 58%,#1d332c); }
        .seasonal-labour { background: radial-gradient(ellipse at 90% 0%,#3479a1 0%,transparent 48%),linear-gradient(160deg,#102b43,#205678 58%,#102b43); }
        .seasonal-victory { background: radial-gradient(ellipse at 90% 0%,#9b7542 0%,transparent 48%),linear-gradient(160deg,#352a20,#665039 58%,#30271f); }
        .seasonal-remembrance { background: radial-gradient(ellipse at 90% 0%,#8a4b55 0%,transparent 48%),linear-gradient(160deg,#301c28,#57323a 58%,#2a1b25); }
        .seasonal-independence { background: radial-gradient(ellipse at 90% 0%,#287b59 0%,transparent 48%),linear-gradient(160deg,#082f26,#155b40 58%,#092d28); }
        .seasonal-mujahid { background: radial-gradient(ellipse at 90% 0%,#a7653b 0%,transparent 48%),linear-gradient(160deg,#39251f,#70472e 58%,#30231f); }
        .seasonal-revolution { background: radial-gradient(ellipse at 90% 0%,#8a3f45 0%,transparent 48%),linear-gradient(160deg,#321c26,#542b32 58%,#251c24); }
        .seasonal-banner::after { content:""; position:absolute; pointer-events:none; right:1.5rem; top:50%; width:7rem; height:7rem; transform:translateY(-50%); border:1px solid currentColor; border-radius:50%; opacity:.12; box-shadow:0 0 0 14px rgba(255,255,255,.025),0 0 0 28px rgba(255,255,255,.02); }
        .seasonal-banner-ramadan::after { content:"☾"; display:grid; place-items:center; border:0; font:8rem/1 Georgia,serif; color:#d1fae5; opacity:.28; }
        .seasonal-banner-ramadan-last-ten::after { content:"✦"; display:grid; place-items:center; border:0; font:7rem/1 Georgia,serif; color:#e0e7ff; opacity:.28; }
        .seasonal-banner-eid-fitr::after { content:"✧"; display:grid; place-items:center; border:0; font:8rem/1 Georgia,serif; color:#fde68a; opacity:.35; }
        .seasonal-banner-dhul-hijjah::after { content:"◇"; display:grid; place-items:center; font:7rem/1 Georgia,serif; color:#99f6e4; opacity:.3; }
        .seasonal-banner-arafah::after { content:"△"; display:grid; place-items:center; font:7rem/1 Georgia,serif; color:#bae6fd; opacity:.3; }
        .seasonal-banner-eid-adha::after { content:"✺"; display:grid; place-items:center; border:0; font:7rem/1 Georgia,serif; color:#fed7aa; opacity:.3; }
        .seasonal-banner-hijri-new-year::after { content:"☾"; display:grid; place-items:center; border:0; font:8rem/1 Georgia,serif; color:#fbcfe8; opacity:.3; }
        .seasonal-banner-ashura::after { content:"✧"; display:grid; place-items:center; border:0; font:7rem/1 Georgia,serif; color:#fecdd3; opacity:.28; }
        .seasonal-banner-mawlid::after { content:"۞"; display:grid; place-items:center; border:0; font:7rem/1 Georgia,serif; color:#e9d5ff; opacity:.3; }
        .seasonal-banner-isra-miraj::after { content:"☾"; display:grid; place-items:center; border:0; font:8rem/1 Georgia,serif; color:#c7d2fe; opacity:.28; }
        .seasonal-banner-mid-shaban::after { content:"✦"; display:grid; place-items:center; border:0; font:7rem/1 Georgia,serif; color:#a5f3fc; opacity:.28; }
        .seasonal-banner-new-year::after { content:"✧"; display:grid; place-items:center; border:0; font:7rem/1 Georgia,serif; color:#bfdbfe; opacity:.3; }
        .seasonal-sidebar::after { position:absolute; z-index:0; right:-.35rem; top:8rem; pointer-events:none; font-size:8rem; line-height:1; opacity:.075; font-family:Georgia,serif; transform:rotate(-12deg); }
        .seasonal-ramadan::after { content:"☾"; color:#d9f99d; font-size:11rem; right:.4rem; top:5.5rem; }
        .seasonal-last-ten::after { content:"✦"; color:#ddd6fe; font-size:10rem; right:1rem; top:6rem; }
        .seasonal-eid-fitr::after { content:"✧"; color:#fde68a; font-size:10rem; right:.8rem; top:6rem; }
        .seasonal-dhul-hijjah::after { content:"◇"; color:#99f6e4; font-size:10rem; right:.8rem; top:6rem; }
        .seasonal-arafah::after { content:"△"; color:#bae6fd; font-size:10rem; right:.8rem; top:6rem; }
        .seasonal-eid-adha::after { content:"✺"; color:#fed7aa; font-size:9rem; right:.8rem; top:6rem; }
        .seasonal-hijri::after { content:"☾"; color:#fbcfe8; font-size:10rem; right:.8rem; top:6rem; }
        .seasonal-ashura::after { content:"✧"; color:#fecdd3; font-size:9rem; right:.8rem; top:6rem; }
        .seasonal-mawlid::after { content:"۞"; color:#e9d5ff; font-size:9rem; right:.8rem; top:6rem; }
        .seasonal-isra::after { content:"☾"; color:#c7d2fe; font-size:10rem; right:.8rem; top:6rem; }
        .seasonal-shaban::after { content:"✦"; color:#a5f3fc; font-size:10rem; right:.8rem; top:6rem; }
        .seasonal-new-year::after { content:"✧"; color:#bfdbfe; font-size:10rem; right:.8rem; top:6rem; }
      `}</style>
    </div>
  )
}
