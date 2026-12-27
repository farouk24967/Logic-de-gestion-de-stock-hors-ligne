"use client"

import { create } from "zustand"
import { DEFAULT_PREFS, type UserPrefs } from "./prefs"

/** Préférences de l'utilisateur connecté, partagées par le menu, le tableau de bord et les paramètres. */
export const usePrefs = create<{ prefs: UserPrefs; setPrefs: (p: UserPrefs) => void }>((set) => ({
  prefs: DEFAULT_PREFS,
  setPrefs: (p) => set({ prefs: p }),
}))
