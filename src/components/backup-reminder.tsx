"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { HardDrive } from "lucide-react"
import { useData } from "@/lib/store"
import { lastBackupAt, markFirstUse, FIRST_USE_KEY } from "@/lib/backup"

/** Rappel de sauvegarde : l'appareil est le seul endroit où se trouvent les données. */
export function BackupReminder() {
  const hasData = useData((s) => s.products.length + s.sales.length + s.pharmaStock.length > 0)
  const [days, setDays] = useState<number | null>(null)

  useEffect(() => {
    markFirstUse()
    const ref = lastBackupAt() ?? Number(localStorage.getItem(FIRST_USE_KEY) || Date.now())
    // Lecture de localStorage (système externe) : synchronisation volontaire au montage
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDays(Math.floor((Date.now() - ref) / 86400000))
  }, [])

  if (!hasData || days === null || days < 7) return null
  return (
    <Link href="/sauvegarde" className="flex items-center gap-2 px-4 sm:px-6 py-2 text-sm border-b bg-orange-500/10 text-orange-600">
      <HardDrive size={16} className="shrink-0" />
      <span className="truncate">Pensez à sauvegarder vos données (dernière sauvegarde il y a {days} jours).</span>
    </Link>
  )
}
