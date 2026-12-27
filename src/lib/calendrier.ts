import type { Sale } from "./store"
import { dayKey } from "./jours"

export type BuiltinEvent = { key: string; title: string; date: string | null; approximate: boolean; checklist: string[] }

const CHECKLIST = [
  "Vérifier le stock disponible",
  "Identifier les produits à commander",
  "Contacter les fournisseurs",
  "Définir les prix et promotions",
  "Préparer les produits les plus demandés",
  "Prévoir les livraisons",
]

/** Dates religieuses : approximatives (observation lunaire). Elles sont modifiables manuellement dans l'application. */
const LUNAR: Record<number, { ramadan: string; eidFitr: string; eidAdha: string }> = {
  2026: { ramadan: "2026-02-18", eidFitr: "2026-03-20", eidAdha: "2026-05-27" },
  2027: { ramadan: "2027-02-08", eidFitr: "2027-03-10", eidAdha: "2027-05-17" },
  2028: { ramadan: "2028-01-28", eidFitr: "2028-02-27", eidAdha: "2028-05-05" },
}

export function builtinEvents(year: number): BuiltinEvent[] {
  const l = LUNAR[year]
  const y = String(year)
  return [
    { key: `ramadan-${y}`, title: "Ramadan", date: l?.ramadan ?? null, approximate: true, checklist: CHECKLIST },
    { key: `aid-fitr-${y}`, title: "Aïd el-Fitr", date: l?.eidFitr ?? null, approximate: true, checklist: CHECKLIST },
    { key: `aid-adha-${y}`, title: "Aïd el-Adha", date: l?.eidAdha ?? null, approximate: true, checklist: CHECKLIST },
    { key: `rentree-${y}`, title: "Rentrée scolaire", date: `${y}-09-15`, approximate: true, checklist: CHECKLIST },
    { key: `ete-${y}`, title: "Saison estivale", date: `${y}-06-21`, approximate: false, checklist: CHECKLIST },
    { key: `hiver-${y}`, title: "Saison d'hiver", date: `${y}-12-21`, approximate: false, checklist: CHECKLIST },
    { key: `soldes-${y}`, title: "Soldes et promotions", date: `${y}-07-01`, approximate: true, checklist: CHECKLIST },
    { key: `saint-valentin-${y}`, title: "Saint-Valentin", date: `${y}-02-14`, approximate: false, checklist: CHECKLIST },
    { key: `inventaire-${y}`, title: "Inventaire annuel", date: `${y}-12-31`, approximate: false, checklist: CHECKLIST },
    { key: `collections-${y}`, title: "Préparation des nouvelles collections", date: `${y}-08-15`, approximate: true, checklist: CHECKLIST },
  ]
}

/** Chiffre d'affaires réel d'une période de l'année précédente (uniquement à partir des ventes enregistrées). */
export function lastYearRevenue(sales: Sale[], start: string, end: string): { revenue: number; count: number } {
  const [sy, sm, sd] = start.split("-").map(Number)
  const [ey, em, ed] = end.split("-").map(Number)
  const from = dayKey(new Date(sy - 1, sm - 1, sd))
  const to = dayKey(new Date(ey - 1, em - 1, ed))
  let revenue = 0, count = 0
  for (const s of sales) {
    const k = dayKey(s.date)
    if (k >= from && k <= to) { revenue += s.total; count++ }
  }
  return { revenue, count }
}
