"use client"

import { Package } from "lucide-react"
import { useData } from "@/lib/store"

/** Logo et nom de la boutique (ceux des Paramètres) ; « Inventra » tant qu'aucun n'est défini. */
export function BrandLogo({ size = 32, showName = true, className = "" }: { size?: number; showName?: boolean; className?: string }) {
  const settings = useData((s) => s.settings)
  const name = settings.storeName && settings.storeName !== "Mon Magasin" ? settings.storeName : "Inventra"
  return (
    <div className={`flex items-center gap-3 min-w-0 ${className}`}>
      {settings.logo ? (
        // eslint-disable-next-line @next/next/no-img-element -- logo importé par le commerçant (data URL)
        <img src={settings.logo} alt={name} style={{ height: size, width: size }} className="rounded-lg object-contain shrink-0 bg-white" />
      ) : (
        <div style={{ height: size, width: size }} className="rounded-lg bg-primary flex items-center justify-center shrink-0">
          <Package className="text-primary-foreground" style={{ height: size * 0.6, width: size * 0.6 }} />
        </div>
      )}
      {showName && <span className="font-bold text-xl tracking-tight truncate">{name}</span>}
    </div>
  )
}
