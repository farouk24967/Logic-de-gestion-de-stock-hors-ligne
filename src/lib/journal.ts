"use client"

import { localdbGet, localdbSave } from "./localdb"

export type JournalCategory = "evenement" | "probleme" | "idee" | "remarque" | "fournisseur" | "vente" | "autre"
export type JournalPriority = "normal" | "important" | "urgent"

export type JournalEntry = {
  id: number
  date: string // ISO
  category: JournalCategory
  priority: JournalPriority
  title: string
  body: string
  pinned: boolean
  updatedAt: number
}

/** Le journal est stocké à part des autres données, sous une clé propre à chaque compte. */
const keyFor = (userId: string) => `${userId}::journal`

export async function loadJournal(userId: string): Promise<JournalEntry[]> {
  const d = await localdbGet(keyFor(userId))
  return Array.isArray(d?.entries) ? (d.entries as JournalEntry[]) : []
}

export async function saveJournal(userId: string, entries: JournalEntry[]): Promise<void> {
  await localdbSave(keyFor(userId), { entries })
}

export function dayKey(iso: string): string {
  const x = new Date(iso)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`
}
